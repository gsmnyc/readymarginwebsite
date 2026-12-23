import { leadSchema } from "@/lib/forms";
import type { Lead } from "@/lib/forms";
import { hasDurableCrmReceipt } from "@/lib/crm-receipt";
import { readEnquiryBody, EnquiryBodyTooLarge, EnquiryBodyTimeout } from "@/lib/enquiry-body";
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 16000)
    return Response.json(
      { message: "Please keep the enquiry concise." },
      { status: 413 },
    );
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return Response.json(
      { message: "Please submit from this website." },
      { status: 403 },
    );
  try {
    let raw: string;
    try { raw = await readEnquiryBody(request); }
    catch (error) {
      if (error instanceof EnquiryBodyTooLarge)
        return Response.json({ message: "Please keep the enquiry concise." }, { status: 413 });
      if (error instanceof EnquiryBodyTimeout)
        return Response.json({ message: "The enquiry took too long to arrive. Please retry." }, { status: 408 });
      throw error;
    }
    let input: unknown;
    try {
      input = JSON.parse(raw);
    } catch {
      return Response.json(
        { message: "Please submit a valid enquiry." },
        { status: 400 },
      );
    }
    const parsed = leadSchema.safeParse(input);
    if (!parsed.success)
      return Response.json(
        { message: "Check the required details and consent." },
        { status: 400 },
      );
    const legacy = !process.env.LEAD_WEBHOOK_URL && Boolean(process.env.GOOGLE_APPS_SCRIPT_URL);
    const mode = process.env.LEAD_WEBHOOK_MODE;
    if (!legacy && mode && !["crm", "apps-script"].includes(mode))
      return Response.json({ message: "Online delivery is temporarily unavailable. Please email contact@readymargin.com." }, { status: 503 });
    const url = process.env.LEAD_WEBHOOK_URL || process.env.GOOGLE_APPS_SCRIPT_URL;
    const token = process.env.LEAD_WEBHOOK_TOKEN;
    if (!url || (!legacy && !token))
      return Response.json(
        {
          message:
            "Online delivery is not connected yet. Please email contact@readymargin.com to arrange your review.",
        },
        { status: 503 },
      );
    if (!url.startsWith("https://"))
      return Response.json(
        {
          message:
            "Online delivery is temporarily unavailable. Please email contact@readymargin.com.",
        },
        { status: 503 },
      );
    const appsScript = legacy || process.env.LEAD_WEBHOOK_MODE === "apps-script";
    const crm = !legacy && process.env.LEAD_WEBHOOK_MODE === "crm";
    const target = new URL(url);
    if (target.username || target.password || target.hash)
      return Response.json({ message: "Online delivery is temporarily unavailable. Please email contact@readymargin.com." }, { status: 503 });
    const receivedAt = new Date().toISOString();
    const attemptId = request.headers.get("x-submission-id");
    if (attemptId && !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId))
      return Response.json({ message: "Please retry from the enquiry form." }, { status: 400 });
    // Updated forms retain an attempt across retries, including UTC midnight.
    // Preserve same-day content receipts for older clients without this header.
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        attemptId ? `attempt:${attemptId.toLowerCase()}` : receivedAt.slice(0, 10) + JSON.stringify(parsed.data),
      ),
    );
    const submissionId = Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    const enquiry: Enquiry = { data: parsed.data, receivedAt, submissionId };
    // While Ready Margin's app is the receiver, an earlier Google receiver can stay
    // on as a backup, so an enquiry still arrives if the app can't take it.
    const backup = crm ? process.env.GOOGLE_APPS_SCRIPT_URL : undefined;
    let delivered = await deliver(target, legacy ? "legacy" : appsScript ? "apps-script" : crm ? "crm" : "webhook", enquiry, backup ? 8000 : 10000);
    if (!delivered && backup?.startsWith("https://")) delivered = await deliver(new URL(backup), "legacy", enquiry, 6000);
    if (!delivered)
      return Response.json(
        {
          message:
            "Delivery could not be confirmed. Please retry or email contact@readymargin.com.",
        },
        { status: 502 },
      );
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      {
        message:
          "Delivery could not be confirmed. Your entries have been preserved; please retry or email contact@readymargin.com.",
      },
      { status: 502 },
    );
  }
}

type Receiver = "legacy" | "apps-script" | "crm" | "webhook";
type Enquiry = { data: Lead; receivedAt: string; submissionId: string };

/** Sends one enquiry and says whether the receiver confirmed it. A failure is logged without the visitor's details. */
async function deliver(target: URL, receiver: Receiver, { data, receivedAt, submissionId }: Enquiry, timeout: number): Promise<boolean> {
  const token = process.env.LEAD_WEBHOOK_TOKEN;
  const failed = (reason: string) => {
    console.error("enquiry delivery failed", { receiver, reason });
    return false;
  };
  const { page, landingPage, referrer, ...details } = data;
  try {
    const deadline = AbortSignal.timeout(timeout);
    const response = await fetch(target, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(receiver !== "legacy" ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        ...details,
        source: "ready-margin-website",
        receivedAt,
        submissionId,
        ...(receiver === "crm" ? { page, landingPage, referrer } : {}),
        // Apps Script exposes the JSON body to doPost, but not request headers.
        ...(receiver === "apps-script" ? { receiverToken: token } : {}),
        ...(receiver === "legacy" ? {
          company: data.business,
          phone: data.phone || "Not provided",
          locations: data.locations || "Not provided",
          revenue: "Not collected by this form",
          setup: data.systems || "Not provided",
          trigger: [data.concern, data.timing].filter(Boolean).join("\n") || "Restaurant finance enquiry",
          needs: [],
          marketingOptIn: false,
          meetingRequested: false,
        } : {}),
      }),
      signal: deadline,
      // A CRM redirect could disclose the enquiry or reach a different receiver.
      // Apps Script retains its documented redirect behaviour.
      redirect: receiver === "crm" ? "error" : "follow",
      cache: "no-store",
    });
    if (!response.ok || (receiver === "crm" && ![200, 201].includes(response.status))) {
      void response.body?.cancel().catch(() => {});
      return failed(`status ${response.status}`);
    }
    if (receiver === "webhook") {
      void response.body?.cancel().catch(() => {});
      return true;
    }
    const receipt = JSON.parse(await readEnquiryBody(response, 4096, timeout, deadline)) as { ok?: boolean } | null;
    const confirmed = receiver === "crm" ? hasDurableCrmReceipt(receipt, submissionId, response.status) : receipt?.ok === true;
    return confirmed || failed("no valid receipt");
  } catch {
    return failed("no answer");
  }
}
