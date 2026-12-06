
import Navbar from "../components/Navbar";

const sections = [
  {
    title: "1. Information We Collect",
    content: (
      <>
        <p>When you use GlobalRecharge, we may collect the following information:</p>
        <ul>
          <li>Your name and email address when you create an account.</li>
          <li>Your mobile phone number and the destination country for a recharge.</li>
          <li>Recharge details, including the selected mobile operator, amount, currency, and transaction reference.</li>
          <li>Payment status and payment-related identifiers.</li>
          <li>Technical information such as your IP address, browser type, device information, and website usage data.</li>
        </ul>
        <p>We do not intentionally collect or store your full payment card number or card security code. Payments are processed by our payment provider.</p>
      </>
    ),
  },
  {
    title: "2. How We Use Your Information",
    content: (
      <>
        <p>We use collected information to:</p>
        <ul>
          <li>Create and manage customer accounts.</li>
          <li>Process airtime and data bundle orders.</li>
          <li>Send transaction confirmations and service updates.</li>
          <li>Verify payments and prevent fraud or unauthorized activity.</li>
          <li>Provide customer support and resolve transaction issues.</li>
          <li>Improve the security, performance, and reliability of our website.</li>
          <li>Comply with applicable legal requirements.</li>
        </ul>
      </>
    ),
  },
  {
    title: "3. Third-Party Service Providers",
    content: (
      <>
        <p>GlobalRecharge works with third-party providers to operate its services. These may include:</p>
        <ul>
          <li><strong>Reloadly:</strong> To process airtime and data bundle transactions and communicate with mobile operators.</li>
          <li><strong>Stripe:</strong> To securely process payments and provide payment-related information.</li>
          <li><strong>Supabase:</strong> To support customer accounts, authentication, and database storage.</li>
        </ul>
        <p>These providers may receive information necessary to perform their services. Their handling of information is governed by their own privacy policies and applicable agreements.</p>
      </>
    ),
  },
  {
    title: "4. Sharing of Information",
    content: (
      <>
        <p>We do not sell your personal information. We may share information when necessary:</p>
        <ul>
          <li>With service providers that help us operate GlobalRecharge.</li>
          <li>With mobile operators or their service partners to complete a requested recharge.</li>
          <li>To investigate suspected fraud, security incidents, or unauthorized transactions.</li>
          <li>When required by law or a valid legal request.</li>
        </ul>
      </>
    ),
  },
  {
    title: "5. Data Security",
    content: (
      <p>We use reasonable technical and organizational safeguards to protect information. However, no website, internet transmission, or electronic storage system can be guaranteed to be completely secure.</p>
    ),
  },
  {
    title: "6. Data Retention",
    content: (
      <p>We retain personal and transaction information for as long as reasonably necessary to provide our services, maintain transaction records, resolve disputes, prevent fraud, and meet legal or accounting obligations.</p>
    ),
  },
  {
    title: "7. Cookies and Website Technologies",
    content: (
      <p>Our website or its service providers may use cookies or similar technologies for essential website functionality, security, and performance. You can manage cookies through your browser settings, although disabling certain cookies may affect website functionality.</p>
    ),
  },
  {
    title: "8. Your Privacy Choices",
    content: (
      <p>You may contact us to request access to, correction of, or deletion of personal information, subject to applicable legal requirements and legitimate recordkeeping needs. We may need to verify your identity before responding.</p>
    ),
  },
  {
    title: "9. Children's Privacy",
    content: (
      <p>GlobalRecharge is not intended for children under 13, and we do not knowingly collect personal information from children under 13. If you believe a child has provided us with personal information, please contact us.</p>
    ),
  },
  {
    title: "10. Changes to This Policy",
    content: (
      <p>We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated revision date.</p>
    ),
  },
  {
    title: "11. Contact Us",
    content: (
      <p>If you have questions about this Privacy Policy or how your information is handled, please contact us through our <a className="font-semibold text-blue-600 hover:underline" href="/help">Help & Support page</a>.</p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <section className="bg-gradient-to-br from-[#071a3d] via-[#0b3474] to-[#1264c5] px-5 py-16 text-white md:py-20">
        <div className="mx-auto max-w-4xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
            GlobalRecharge
          </p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-5 max-w-2xl leading-7 text-blue-100">
            Your privacy matters to us. Learn how GlobalRecharge collects,
            uses, and protects your information when you use our services.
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
              This policy explains how information is handled when you visit
              GlobalRecharge, create an account, or purchase an airtime or
              data bundle service.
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
