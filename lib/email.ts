
import { Resend } from "resend";

type RechargeReceipt = {
  customerEmail: string;
  transactionType: string;
  operatorName: string;
  recipientPhone: string;
  amount: number;
  currency: string;
  transactionId: string;
  serviceFee?: number;
  customerTotal?: number;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

export async function sendRechargeReceipt(
  receipt: RechargeReceipt
) {
  const from = process.env.RESEND_FROM_EMAIL;
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey || !from) {
    throw new Error("Email service is not configured.");
  }

  const resend = new Resend(apiKey);

  const transactionType = escapeHtml(receipt.transactionType);
  const operatorName = escapeHtml(receipt.operatorName);
  const recipientPhone = escapeHtml(receipt.recipientPhone);
  const transactionId = escapeHtml(receipt.transactionId);
  const currency = escapeHtml(receipt.currency);

  const feeRow =
    receipt.serviceFee !== undefined
      ? `<p><strong>Service fee:</strong> ${receipt.serviceFee.toFixed(2)} ${currency}</p>`
      : "";

  const totalRow =
    receipt.customerTotal !== undefined
      ? `<p><strong>Total paid:</strong> ${receipt.customerTotal.toFixed(2)} ${currency}</p>`
      : "";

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
        <p><strong>Service:</strong> ${transactionType}</p>
        <p><strong>Operator:</strong> ${operatorName}</p>
        <p><strong>Recipient:</strong> ${recipientPhone}</p>
        <p><strong>Recharge amount:</strong> ${receipt.amount.toFixed(2)} ${currency}</p>
        ${feeRow}
        ${totalRow}
        <p><strong>Transaction ID:</strong> ${transactionId}</p>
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
