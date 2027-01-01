import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "@/components/site/link";
import { Faq } from "@/components/site/faq";
import { ServiceProduct } from "@/components/product/service-product";
import { getContent, summarizePage } from "@/lib/content";
import { metadataFor, pageSchemaData } from "@/lib/seo";
import { ServiceIcon } from "@/components/site/service-icon";
import { WorkspaceCoverage } from "@/components/site/workspace-coverage";
import {
  Breadcrumbs,
  CTA,
  CapabilityGrid,
  SectionCopy,
  PolicyLinks,
  Related,
  OperatorImage,
  JsonLd,
} from "@/components/site/static";

const Timeline = dynamic(() =>
  import("@/components/site/timeline").then((module) => module.Timeline),
);
const ArticleGrid = dynamic(() =>
  import("@/components/site/article-grid").then((module) => module.ArticleGrid),
);
const ClarityCheck = dynamic(() =>
  import("@/components/site/clarity-check").then((module) => module.ClarityCheck),
);
const LeadForm = dynamic(() =>
  import("@/components/site/lead-form").then((module) => module.LeadForm),
);
const Pricing = dynamic(() =>
  import("@/components/site/pricing").then((module) => module.Pricing),
);
const CaseCarousel = dynamic(() =>
  import("@/components/site/case-carousel").then((module) => module.CaseCarousel),
);
type Props = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
  const c = await getContent();
  return c.pages.map((p) => ({ slug: p.path.slice(1).split("/") }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const c = await getContent();
  const p = c.pages.find((p) => p.path === "/" + slug.join("/"));
  return p
    ? metadataFor(p)
    : { title: "Page not found", robots: { index: false } };
}

export default async function ContentPage({ params }: Props) {
  const { slug } = await params;
  const c = await getContent();
  const p = c.pages.find((p) => p.path === "/" + slug.join("/"));
  if (!p) notFound();
  const bookkeepingPage = ["/restaurant-bookkeeping-services", "/new-york/restaurant-bookkeeping-services"].includes(p.path);
  const palette = /food|inventory|vendor|about/.test(p.path) ? "gold-soft" : /payroll|tip|scheduling|attendance/.test(p.path) ? "gold" : /accounting|bookkeeping|books/.test(p.path) ? "stone" : "paper";
  const list = [
    "articles",
    "guides",
    "checklists",
    "resources",
    "search",
  ].includes(p.kind);
  return (
    <main id="main" tabIndex={-1} className={"page page-" + p.kind} data-palette={palette}>
      <section className="container page-hero">
        <Breadcrumbs page={p} pages={c.pages} />
        <div className="page-hero-grid">
          <div>
            <h1>{p.heading}</h1>
          </div>
          <div className="page-intro">
            <p>{p.description}</p>
            {p.kind === "legal" && <p className="caption">Last updated {new Date(p.updated + "T12:00:00Z").toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}</p>}
            {p.awaitingApproval && (
              <p className="policy-draft"><strong>Draft.</strong> Not published and not in force. A lawyer still has to approve this page.</p>
            )}
            {!["form", "legal", "thanks", "search"].includes(p.kind) && (
              <Link className="text-link" href={bookkeepingPage ? "/bookkeeping-consultation" : "/book-a-review"} data-cta>
                {bookkeepingPage ? "Request a bookkeeping quote" : c.settings.cta}
              </Link>
            )}
            {p.kind === "article" && (
              <p className="caption">
                {p.author}
                <br />
                Published {p.publishedAt || p.updated}
                {p.publishedAt && p.publishedAt !== p.updated && (
                  <>
                    <br />
                    Updated {p.updated}
                  </>
                )}
              </p>
            )}
          </div>
        </div>
      </section>
      <div className="container page-body">
        {p.path === "/legal" && <PolicyLinks pages={c.pages} />}
        <ServiceProduct page={p} />
        {bookkeepingPage && <section className="fit-note" aria-labelledby="bookkeeping-quote-title">
          <p className="eyebrow">Restaurant bookkeeping · New York</p>
          <h2 id="bookkeeping-quote-title">Discuss the bookkeeping your restaurant needs handled.</h2>
          <p>Tell us about your accounts, POS settlements, invoices and number of locations. We will explain the scope and discuss responsibilities, reports and a written quote.</p>
          <Link className="button" href="/bookkeeping-consultation" data-cta>Request a bookkeeping quote</Link>
          <p className="caption">No obligation. No financial documents needed to enquire.</p>
        </section>}
        {["/what-we-handle", "/restaurant-finance-services", "/platform"].includes(p.path) && <WorkspaceCoverage />}
        {p.kind !== "article" && p.answer && p.answer.trim() !== p.description.trim() && (
          <section className="fit-note" aria-labelledby="answer-title">
            <h2 id="answer-title">{p.kind === "answer" ? "Short answer" : "Service overview"}</h2>
            <p>{p.answer}</p>
          </section>
        )}
        {p.disclosure && (
          <section className="fit-note" aria-labelledby="disclosure-title">
            <h2 id="disclosure-title">About this guide</h2>
            <p>{p.disclosure}</p>
          </section>
        )}
        {p.kind === "article" && p.takeaway && (
          <section className="fit-note" aria-labelledby="summary-title">
            <h2 id="summary-title">Summary</h2>
            <p>{p.takeaway}</p>
          </section>
        )}
        {["capability-index", "service-hub"].includes(p.kind) && (
          <section className="service-directory" aria-labelledby="service-directory-title">
            <div className="directory-heading">
              <h2 id="service-directory-title">Restaurant finance services</h2>
              <p>Compare the work covered by each service, from recurring books and payroll to a specific cost or cash review.</p>
            </div>
            <CapabilityGrid pages={c.pages} />
          </section>
        )}{" "}
        {p.kind === "audience-index" && (
          <div className="audience-grid">
            {c.pages
              .filter((q) => q.kind === "audience")
              .map((q) => (
                <Link href={q.path} key={q.path}>
                  <ServiceIcon path={q.path} />
                  <h2>{q.title}</h2>
                  <p>{q.description}</p>
                  <span className="audience-card-link">View support for your restaurant <span aria-hidden="true">↗</span></span>
                </Link>
              ))}
          </div>
        )}
        {p.kind === "rhythm" && <Timeline steps={p.sections} pinned />}
        {p.kind === "pricing" && <Pricing />}{" "}
        {p.kind === "about" && <OperatorImage />}
        {p.kind === "cases" && (
          <CaseCarousel
            pages={c.pages.filter((q) => q.kind === "case").map(summarizePage)}
          />
        )}{" "}
        {list && (
          <ArticleGrid
            pages={c.pages
              .filter(
                (q) =>
                  q.indexable && (p.kind === "search" || q.kind === "article"),
              )
              .map(summarizePage)}
            all={p.kind === "search"}
            kind={p.kind}
          />
        )}{" "}
        {p.kind === "diagnostic" && <ClarityCheck />}
        {p.kind === "form" ? (
          <div className="form-layout">
            <LeadForm settings={c.settings} demo={p.path === "/book-a-review"} bookkeeping={p.path === "/bookkeeping-consultation"} />
            <SectionCopy page={p} />
          </div>
        ) : (
          !["rhythm", "pricing"].includes(p.kind) && (
            <>
              {["capability-index", "service-hub"].includes(p.kind) && (
                <div className="directory-heading service-selection-heading">
                  <h2>Recurring support or a one-off review?</h2>
                  <p>Start with the work you need covered, then agree the collection schedule, review dates and approvals.</p>
                </div>
              )}
              <div
                className={
                  "body-grid " + (p.kind === "article" ? "article-layout" : "") +
                  (["capability-index", "service-hub"].includes(p.kind) ? " service-selection-grid" : "")
                }
              >
                <SectionCopy page={p} />
                <Related page={p} pages={c.pages} />
              </div>
            </>
          )
        )}
        {p.resources.length > 0 && (
          <section className="section" aria-labelledby="official-resources-title">
            <p className="eyebrow">Primary sources</p>
            <h2 id="official-resources-title">Official resources</h2>
            <div className="resource-links">
              {p.resources.map((resource) => (
                <a
                  key={resource.url}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {resource.label}
                </a>
              ))}
            </div>
          </section>
        )}
        {p.kind === "legal" && p.path !== "/legal" && <PolicyLinks pages={c.pages} current={p.path} />}
        {p.kind === "download" && (
          <a
            className="button"
            href="/downloads/restaurant-review-checklist.txt"
            download
          >
            Download the preparation checklist ↓
          </a>
        )}
        {p.kind === "thanks" && (
          <Link
            className="button"
            href="/resources/review-preparation-checklist"
          >
            Get the preparation checklist
          </Link>
        )}
        {(p.faqs.length > 0 || ["pricing", "process"].includes(p.kind)) && (
          <section className="section faq-section">
            <h2>Questions about {p.kind === "service" ? "this service" : "the work"}</h2>
            <Faq items={p.faqs.length ? p.faqs : c.faqs.slice(0, 3)} />
          </section>
        )}
        {p.kind === "resources" && (
          <div className="resource-links">
            {c.pages
              .filter(
                (q) =>
                  q.path.startsWith("/resources/") &&
                  q.path.split("/").length === 3,
              )
              .map((q) => (
                <Link href={q.path} key={q.path}>
                  {q.title}
                </Link>
              ))}
          </div>
        )}
      </div>
      {!["form", "legal", "thanks", "search", "diagnostic"].includes(
        p.kind,
      ) && (
        <CTA
          settings={c.settings}
          href={bookkeepingPage ? "/bookkeeping-consultation" : undefined}
          label={bookkeepingPage ? "Request a bookkeeping quote" : undefined}
          heading={
            p.kind === "capability"
              ? "Discuss the support your restaurant needs."
              : undefined
          }
        />
      )}
      <JsonLd data={pageSchemaData(p,c.pages)} />
    </main>
  );
}
