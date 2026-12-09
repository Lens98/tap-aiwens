
"use client";

import { useState } from "react";
import Navbar from "../components/Navbar";
import CustomerBottomNav from "../components/CustomerBottomNav";
const faqs = [
  {
    question: "How do I send a mobile recharge?",
    answer:
      "Choose the destination country, enter the recipient's phone number, select a recharge amount, and proceed to checkout.",
  },
  {
    question: "How long does a recharge take?",
    answer:
      "Most mobile top-ups are processed within seconds. Processing times may vary depending on the mobile operator.",
  },
  {
    question: "How can I check my transaction?",
    answer:
      "You will be able to review your recharge transactions from your Tap Aiwens account once transaction history is connected.",
  },
  {
    question: "What payment methods can I use?",
    answer:
      "Tap Aiwens payment options will be displayed at checkout once payment processing is integrated.",
  },
  {
    question: "What happens if I enter the wrong phone number?",
    answer:
      "Please carefully verify the recipient's phone number before confirming a recharge. Completed mobile top-ups may not be reversible.",
  },
  {
    question: "Can I purchase mobile data bundles?",
    answer:
      "Yes. Tap Aiwens is designed to offer both mobile airtime and data bundles for supported countries and operators.",
  },
];

export default function HelpPage() {
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  function submitSupport() {
    if (!name || !email || !subject || !message) {
      alert("Please complete all fields.");
      return;
    }

    alert("Thank you! The support form is currently in demo mode.");
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-24 md:pb-0">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#071936] via-[#102d60] to-[#1d4ed8] px-6 py-20 text-white">
        <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-4 font-semibold tracking-widest text-blue-300">
            Tap Aiwens SUPPORT
          </p>

          <h1 className="max-w-3xl text-4xl font-extrabold sm:text-6xl">
            We're here to help you stay connected.
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-300">
            Find answers to common questions, learn how Tap Aiwens works,
            or reach out to our support team.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href="#faq"
              className="rounded-xl bg-white px-6 py-3 font-semibold text-[#071936] transition hover:bg-gray-100"
            >
              Explore FAQs
            </a>

            <a
              href="#contact"
              className="rounded-xl border border-white/30 px-6 py-3 font-semibold text-white transition hover:bg-white/10"
            >
              Contact Support
            </a>
          </div>
        </div>
      </section>

      {/* SUPPORT FEATURES */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-4 text-3xl">🌎</div>
            <h3 className="text-lg font-bold text-gray-900">
              Global Connectivity
            </h3>
            <p className="mt-3 text-sm leading-6 text-gray-500">
              Help with sending airtime and data across supported countries.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-4 text-3xl">⚡</div>
            <h3 className="text-lg font-bold text-gray-900">
              Fast Recharge
            </h3>
            <p className="mt-3 text-sm leading-6 text-gray-500">
              Learn about recharge processing times and delivery status.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-4 text-3xl">🔒</div>
            <h3 className="text-lg font-bold text-gray-900">
              Secure Assistance
            </h3>
            <p className="mt-3 text-sm leading-6 text-gray-500">
              Get help with your account, payments, and recharge questions.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-6 py-12">
        <div className="mb-8">
          <p className="font-semibold text-blue-600">HELP CENTER</p>

          <h2 className="mt-2 text-3xl font-bold text-gray-900">
            Frequently Asked Questions
          </h2>

          <p className="mt-4 text-gray-500">
            Find quick answers to your Tap Aiwens questions.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition"
            >
              <button
                onClick={() =>
                  setOpenFAQ(openFAQ === index ? null : index)
                }
                className="flex w-full items-center justify-between gap-4 p-5 text-left"
              >
                <span className="font-semibold text-gray-900">
                  {faq.question}
                </span>

                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xl font-bold text-blue-600">
                  {openFAQ === index ? "−" : "+"}
                </span>
              </button>

              {openFAQ === index && (
                <div className="border-t border-gray-100 px-5 py-5 leading-7 text-gray-600">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT SUPPORT */}
      <section
        id="contact"
        className="mx-auto max-w-7xl px-6 pb-20 pt-8"
      >
        <div className="grid gap-8 lg:grid-cols-2">
          {/* LEFT PANEL */}
          <div className="rounded-3xl bg-gradient-to-br from-[#071936] to-[#153c82] p-8 text-white sm:p-10">
            <p className="font-semibold tracking-widest text-blue-300">
              CUSTOMER ASSISTANCE
            </p>

            <h2 className="mt-4 text-3xl font-bold">
              Need assistance?
            </h2>

            <p className="mt-5 leading-7 text-gray-300">
              Whether you have a question about a recharge, data bundle,
              account, or payment, we're here to help.
            </p>

            <div className="mt-10 space-y-7">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-white/10 p-4 text-2xl">
                  💬
                </div>

                <div>
                  <h3 className="font-semibold">Customer Support</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-300">
                    Send us a message about your questions or concerns.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-white/10 p-4 text-2xl">
                  🔐
                </div>

                <div>
                  <h3 className="font-semibold">Account Assistance</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-300">
                    Get assistance with account access and account-related issues.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-white/10 p-4 text-2xl">
                  📱
                </div>

                <div>
                  <h3 className="font-semibold">Recharge Assistance</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-300">
                    Get help with mobile airtime and data recharge questions.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-sm leading-6 text-gray-300">
                Tap Aiwens is currently under development. Some
                customer support and transaction features will become
                available as the platform evolves.
              </p>
            </div>
          </div>

          {/* SUPPORT FORM */}
          <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm sm:p-10">
            <h2 className="text-2xl font-bold text-gray-900">
              Send Us a Message
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Fill out the form below to contact our support team.
            </p>

            <div className="mt-8 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Full Name
                </label>

                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-gray-300 p-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Email Address
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-gray-300 p-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Subject
                </label>

                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="What do you need help with?"
                  className="w-full rounded-xl border border-gray-300 p-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Message
                </label>

                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your issue..."
                  rows={5}
                  className="w-full rounded-xl border border-gray-300 p-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                onClick={submitSupport}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 p-4 font-semibold text-white transition hover:opacity-90"
              >
                Send Message →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#071936] px-6 py-8 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <p className="text-lg font-bold">
            Global<span className="text-blue-400">Recharge</span>
          </p>

          <div className="flex flex-wrap gap-5 text-sm text-gray-400">
            <a href="/" className="hover:text-white">Home</a>
            <a href="/recharge" className="hover:text-white">Recharge</a>
            <a href="/countries" className="hover:text-white">Countries</a>
            <a href="/data-bundles" className="hover:text-white">Data Bundles</a>
          </div>

          <p className="text-sm text-gray-400">
            © 2026 Tap Aiwens. All rights reserved.
          </p>
        </div>
      </footer>
      <CustomerBottomNav />
    </main>
  );
}
