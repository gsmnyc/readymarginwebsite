/**
 * Where an enquiry came from, read at the moment it is sent: this page, the
 * first page opened, and the website that linked here. Nothing is stored in the
 * browser, and query strings and full outside addresses are left out.
 */
export function enquirySource() {
  const path = (address: string | undefined) => {
    try { return address ? new URL(address).pathname.slice(0, 200) : ""; } catch { return ""; }
  };
  const host = (address: string) => {
    try { return new URL(address).host.slice(0, 200); } catch { return ""; }
  };
  const from = host(document.referrer);
  return {
    page: path(location.href),
    landingPage: path(performance.getEntriesByType("navigation")[0]?.name),
    referrer: from === location.host ? "" : from,
  };
}
