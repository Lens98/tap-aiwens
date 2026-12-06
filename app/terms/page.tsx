
import Navbar from "../components/Navbar";

const sections = [
  {
    title: "1. Acceptance of Terms",
    content: (
      <p>
        By accessing or using GlobalRecharge, you agree to these Terms &
        Conditions. If you do not agree, please do not use our services.
      </p>
    ),
  },
  {
    title: "2. Our Services",
    content: (
      <>
        <p>
          GlobalRecharge provides a platform for customers to purchase mobile
          airtime and data bundles for supported countries and mobile operators.
        </p>
        <p>
          Available countries, operators, products, currencies, and recharge
          amounts may change depending on provider availability and service
          coverage.
        </p>
      </>
    ),
  },
  {
    title: "3. Customer Responsibilities",
    content: (
      <>
        <p>When placing an order, you agree to:</p>
        <ul>
          <li>Provide an accurate destination phone number.</li>
          <li>Select the correct country and mobile operator.</li>
          <li>Review the recharge amount and order details before payment.</li>
          <li>Use GlobalRecharge only for lawful purposes.</li>
          <li>Keep your account login information secure.</li>
        </ul>
        <p>
          You are responsible for checking the information you submit before
          completing a purchase.
        </p>
      </>
    ),
  },
  {
    title: "4. Pricing and Payments",
    content: (
      <>
        <p>
          Prices are displayed before you complete your order. The amount
          charged may include applicable service fees or currency conversion
          where shown during checkout.
        </p>
        <p>
          Payments are processed through our third-party payment provider.
          Orders are subject to payment authorization and confirmation.
        </p>
        <p>
          A payment confirmation does not, by itself, guarantee that a mobile
          operator has successfully delivered the recharge.
        </p>
      </>
    ),
  },
  {
    title: "5. Order Processing and Delivery",
    content: (
      <p>
        We submit eligible paid orders to our recharge service providers for
        processing. Delivery times may vary depending on the destination
        country, mobile operator, provider systems, and network conditions.
        Some orders may take longer than expected or require additional review.
      </p>
    ),
  },
  {
    title: "6. Failed, Delayed, or Pending Transactions",
    content: (
      <>
        <p>
          An order may be delayed, rejected, or remain pending because of
          incorrect customer information, provider downtime, mobile operator
          restrictions, payment issues, or other technical problems.
        </p>
        <p>
          If your transaction does not appear to have completed, contact our
          support team and provide your order reference. We will review the
          transaction status before taking further action.
        </p>
        <p>
          Please do not repeatedly purchase the same recharge while an earlier
          transaction is still pending. This can result in duplicate orders.
        </p>
      </>
    ),
  },
  {
    title: "7. Refunds and Cancellations",
    content: (
      <>
        <p>
          Once a recharge has been successfully delivered to the destination
          phone number, it may not be possible to cancel or reverse it.
        </p>
        <p>
          If a paid order fails or cannot be completed, contact support so we
          can investigate the provider and payment status. Any refund or
          reversal will be handled according to the transaction result,
          applicable law, and the payment provider's procedures.
        </p>
        <p>
          Do not assume that a pending transaction has failed until its status
          has been checked.
        </p>
      </>
    ),
  },
  {
    title: "8. Third-Party Providers",
    content: (
      <p>
        GlobalRecharge relies on third-party providers, including payment
        processors and mobile recharge service providers, to deliver parts of
        the service. Their systems, availability, and terms may affect order
        processing. We are not responsible for interruptions originating
        entirely within third-party systems, subject to applicable law.
      </p>
    ),
  },
  {
    title: "9. Prohibited Activities",
    content: (
      <>
        <p>You may not:</p>
        <ul>
          <li>Use the platform for fraud or unlawful activity.</li>
          <li>Submit false, misleading, or unauthorized payment information.</li>
          <li>Attempt to access another customer's account.</li>
          <li>Interfere with the security or operation of the website.</li>
          <li>Abuse, exploit, or disrupt our services or providers.</li>
        </ul>
        <p>
          We may restrict or suspend access when we reasonably believe an
          account or transaction involves misuse, fraud, or a security risk.
        </p>
      </>
    ),
  },
  {
    title: "10. Service Availability",
    content: (
      <p>
        We aim to keep GlobalRecharge available and reliable, but we do not
        guarantee uninterrupted or error-free service. We may modify,
        temporarily suspend, or discontinue features when necessary for
        maintenance, security, or operational reasons.
      </p>
    ),
  },
  {
    title: "11. Limitation of Liability",
    content: (
      <p>
        To the extent permitted by applicable law, GlobalRecharge is not liable
        for indirect, incidental, or consequential losses arising from the use
        of the platform. Nothing in these terms excludes liability that cannot
        legally be excluded or limits any consumer rights that apply to you.
      </p>
    ),
  },
  {
    title: "12. Changes to These Terms",
    content: (
      <p>
        We may update these Terms & Conditions from time to time. Updated terms
        will be posted on this page with a revised date. Continued use of the
        service after changes take effect means you accept the updated terms,
        to the extent permitted by law.
      </p>
    ),
  },
  {
    title: "13. Governing Law",
    content: (
      <p>
        These terms are subject to applicable laws. Any mandatory consumer
        protections or legal rights that apply in your location remain
        unaffected.
      </p>
    ),
  },
  {
    title: "14. Contact and Support",
    content: (
      <p>
        If you have questions about these Terms & Conditions, an order, or a
        payment, please visit our{" "}
        <a
          href="/help"
          className="font-semibold text-blue-600 hover:underline"
        >
          Help & Support page
        </a>
        .
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <section className="bg-gradient-to-br from-[#071a3d] via-[#0b3474] to-[#1264c5] px-5 py-16 text-white md:py-20">
        <div className="mx-auto max-w-4xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
            GlobalRecharge
          </p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Terms & Conditions
          </h1>
          <p className="mt-5 max-w-2xl leading-7 text-blue-100">
            Please read these terms carefully before using GlobalRecharge to
            purchase airtime or data bundles.
          </p>
          <p className="mt-5 text-sm text-blue-200">
            Last updated: December 4, 2026
          </p>
        </div>
      </section>

      <section className="px-5 py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 rounded-2xl border border-blue-100 bg-blue-50 p-5">
            <p className="text-sm leading-6 text-slate-700">
              These terms explain the conditions for using our website,
              placing recharge orders, making payments, and requesting support.
            </p>
          </div>

          <div className="space-y-5">
            {sections.map((section) => (
              <article
                key={section.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
              >
                <h2 className="mb-4 text-xl font-bold text-slate-900">
                  {section.title}
                </h2>
                <div className="space-y-3 text-sm leading-7 text-slate-600 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
                  {section.content}
                </div>
              </article>
            ))}
          </div>

          <div className="mt-10 text-center">
            <a
              href="/"
              className="inline-flex rounded-xl bg-blue-700 px-6 py-3 font-semibold text-white transition hover:bg-blue-800"
            >
              Back to GlobalRecharge
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
