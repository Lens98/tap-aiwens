
export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-6 py-16">
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="mb-4 text-3xl font-bold text-gray-900">
          Tap Aiwens Account Deletion
        </h1>

        <p className="mb-6 text-gray-600">
          You can request the deletion of your Tap Aiwens account
          and associated personal data at any time.
        </p>

        <h2 className="mb-2 text-xl font-semibold text-gray-900">
          How to request account deletion
        </h2>

        <p className="mb-4 text-gray-700">
          Send an email to our support team using the email address
          associated with your Tap Aiwens account.
        </p>

        <a
          href="mailto:support@tapaiwens.com?subject=Tap%20Aiwens%20Account%20Deletion%20Request"
          className="mb-8 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
        >
          Request Account Deletion
        </a>

        <h2 className="mb-2 text-xl font-semibold text-gray-900">
          What information will be deleted?
        </h2>

        <p className="mb-4 text-gray-700">
          After verifying your request, we will delete or anonymize
          your account information, including your profile details,
          login information, and personal data associated with your
          account, where legally permitted.
        </p>

        <h2 className="mb-2 text-xl font-semibold text-gray-900">
          Information that may be retained
        </h2>

        <p className="mb-4 text-gray-700">
          Certain transaction, payment, tax, accounting, and fraud
          prevention records may be retained for up to 7 years when
          required for legal, regulatory, or legitimate business
          purposes. Payment card details are handled by our payment
          processor and are not stored directly by Tap Aiwens.
        </p>

        <h2 className="mb-2 text-xl font-semibold text-gray-900">
          Processing time
        </h2>

        <p className="mb-4 text-gray-700">
          We aim to process verified account deletion requests
          within 30 days. We may contact you to verify your identity
          before processing your request.
        </p>

        <h2 className="mb-2 text-xl font-semibold text-gray-900">
          Contact Support
        </h2>

        <p className="text-gray-700">
          If you have questions, contact us at{" "}
          <a
            href="mailto:support@tapaiwens.com"
            className="text-blue-600 underline"
          >
            support@tapaiwens.com
          </a>.
        </p>
      </div>
    </main>
  );
}
