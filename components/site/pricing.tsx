import Link from "@/components/site/link";

// Prices Abby chose on 2026-12-23. They must match packages/db/src/plan-prices.ts in gsmnyc/ready-margin-app.
const plans = [
  {
    name: "Self-serve",
    price: "$199",
    who: "Your team runs the week in Ready Margin, with our guides and support.",
    includes: ["The whole workspace: schedules, time clock, tips, payroll preparation, bills, cash and reports", "300 scanned pages a month and 5 bank accounts per location", "Help center and email support", "14-day free trial, no card needed"],
  },
  {
    name: "Assisted",
    price: "$499",
    who: "Your team runs the week, and a Ready Margin expert checks it before you approve.",
    includes: ["Everything in Self-serve", "Up to 1.5 hours of expert review a week per location", "Extra expert hours at $95 an hour, only up to what you agree to"],
  },
  {
    name: "Managed",
    price: "$1,500",
    who: "A Ready Margin expert runs payroll preparation, tips, bills and cash with you. You approve.",
    includes: ["Everything in Assisted", "Up to 5 expert hours a week per location, then $95 an hour", "Month-end close by your expert", "Up to 40 staff on payroll per location, then $20 each a month", "Setup $900 per location, once. Free when you pay yearly", "Runs for 3 months at least"],
  },
];

const services: [string, string, string, string, string][] = [
  ["Extra expert hours", "Not offered", "$95 an hour", "$95 an hour", "Above the hours in your plan, only up to what you agree to"],
  ["Staff on payroll above 40 per location", "No limit", "No limit", "$20 each a month", ""],
  ["Bank accounts above 5 per location", "$3 each a month", "$3 each a month", "$3 each a month", ""],
  ["Scanned pages above 300 a month per location", "$10 per 100 pages", "$10 per 100 pages", "$10 per 100 pages", ""],
  ["Text alerts above 500 a month per location", "$15 per 500 texts", "$15 per 500 texts", "$15 per 500 texts", ""],
  ["Another company (legal entity)", "$49 a month", "$179 a month", "$349 a month", "Each company after the first, with its own books, bank and payroll"],
  ["Month-end close by an expert", "$299 a month", "$299 a month", "Included", "Per company"],
  ["Catch-up bookkeeping", "$250", "$250", "$250", "Per past month, for each company"],
  ["CFO advice", "$195 an hour", "$195 an hour", "$195 an hour", "A session with a senior adviser"],
  ["Investor or lender report, prepared for you", "$495", "$495", "$495", "Making one yourself in the workspace is included"],
  ["State records outside New York", "$5 each", "$5 each", "$5 each", "After 12 lookups a year. New York records are included"],
];

export function Pricing() {
  return (
    <>
      <div className="pricing-grid pricing-plans">
        {plans.map((plan) => (
          <article key={plan.name} className={`price-card${plan.name === "Assisted" ? " featured" : ""}`}>
            <h3>{plan.name}</h3>
            <h2>
              {plan.price}
              <span className="price-unit"> per location a month</span>
            </h2>
            <p>{plan.who}</p>
            <ul className="price-includes">
              {plan.includes.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="price-terms">Pay yearly and get 10% off. Prices are per location and before sales tax. A location you add later counts from your next payment.</p>
      <section className="pricing-matrix" aria-labelledby="pricing-services-title">
        <h2 id="pricing-services-title">Other services and their prices</h2>
        <p>Everything we charge for beyond your plan, so you know the price before you ask for it.</p>
        <div className="price-table-wrap">
          <table className="price-table">
            <caption className="sr-only">Prices of other services on each plan</caption>
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Self-serve</th>
                <th scope="col">Assisted</th>
                <th scope="col">Managed</th>
              </tr>
            </thead>
            <tbody>
              {services.map(([name, self, assisted, managed, note]) => (
                <tr key={name}>
                  <th scope="row">
                    {name}
                    {note ? <span>{note}</span> : null}
                  </th>
                  <td>{self}</td>
                  <td>{assisted}</td>
                  <td>{managed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="pricing-demo" aria-labelledby="pricing-demo-title">
        <div>
          <p className="eyebrow">Not sure which plan fits?</p>
          <h2 id="pricing-demo-title">Book a free demo.</h2>
          <p>We look at one of your past weeks with you and tell you which plan fits, before you pay anything.</p>
        </div>
        <Link className="button" href="/book-a-review" data-cta>
          Book your free demo
        </Link>
      </section>
    </>
  );
}
