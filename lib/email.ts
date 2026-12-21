
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

type RechargeReceipt = {
  customerEmail: string;
  transactionType: string;
  operatorName: string;
  recipientPhone: string;
  amount: number;
  currency: string;
  transactionId: string;
};

export async function sendRechargeReceipt(
  receipt: RechargeReceipt
) {
  const from = process.env.RESEND_FROM_EMAIL;

  if (!process.env.RESEND_API_KEY || !from) {
    throw new Error("Email service is not configured.");
  }

  const { data, error } = await resend.emails.send({
    from,
    to: [receipt.customerEmail],
    subject: "Your Tap Aiwens recharge receipt",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#172033">
        <h1 style="color:#0f766e">Tap Aiwens</h1>
        <h2>Recharge successful!</h2>
        <p>Your recharge has been successfully processed.</p>
        <hr />
        <p><strong>Service:</strong> ${receipt.transactionType}</p>
        <p><strong>Operator:</strong> ${receipt.operatorName}</p>
        <p><strong>Recipient:</strong> ${receipt.recipientPhone}</p>
        <p><strong>Amount:</strong> ${receipt.amount} ${receipt.currency}</p>
        <p><strong>Transaction ID:</strong> ${receipt.transactionId}</p>
        <hr />
        <p>Thank you for choosing Tap Aiwens.</p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
