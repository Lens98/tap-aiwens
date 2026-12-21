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
      ? `
        <tr>
          <td style="padding:10px 0;color:#64748b;font-size:14px;">
            Service fee
          </td>
          <td style="padding:10px 0;text-align:right;color:#172033;font-size:14px;">
            ${receipt.serviceFee.toFixed(2)} ${currency}
          </td>
        </tr>
      `
      : "";

  const totalRow =
    receipt.customerTotal !== undefined
      ? `
        <tr>
          <td style="padding:14px 0;color:#172033;font-size:16px;font-weight:bold;border-top:1px solid #e2e8f0;">
            Total paid
          </td>
          <td style="padding:14px 0;text-align:right;color:#0f766e;font-size:18px;font-weight:bold;border-top:1px solid #e2e8f0;">
            ${receipt.customerTotal.toFixed(2)} ${currency}
          </td>
        </tr>
      `
      : "";

  const { data, error } = await resend.emails.send({
    from,
    to: [receipt.customerEmail],
    subject: "Your Tap Aiwens recharge is complete!",
    html: `
      <!DOCTYPE html>
      <html>
      <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172033;">

        <div style="display:none;font-size:1px;color:#f1f5f9;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">
          Your mobile recharge was successfully processed. Here is your receipt.
        </div>

        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:35px 12px;">
          <tr>
            <td align="center">

              <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background-color:#ffffff;border-radius:14px;overflow:hidden;">

                <!-- Brand Header -->
<tr>
  <td align="center" style="background-color:#0b1f3a;padding:30px 20px;">
    <img
      src="https://www.tapaiwens.com/tap-aiwens-final.png"
      alt="Tap Aiwens"
      width="190"
      style="display:block;width:190px;max-width:100%;height:auto;margin:auto;"
    />
    <p style="margin:12px 0 0;color:#cbd5e1;font-size:12px;letter-spacing:2px;">
      CONNECTING YOU EVERYWHERE
    </p>
  </td>
</tr>

                <!-- Success Message -->
                <tr>
                  <td align="center" style="padding:35px 25px 20px;">
                    <div style="width:58px;height:58px;line-height:58px;border-radius:50%;background-color:#dcfce7;color:#15803d;font-size:30px;font-weight:bold;margin:0 auto 18px;">
                      &#10003;
                    </div>

                    <h1 style="margin:0;color:#0f172a;font-size:25px;">
                      Recharge Successful!
                    </h1>

                    <p style="margin:12px 0 0;color:#64748b;font-size:15px;line-height:1.6;">
                      Great news! Your mobile recharge has been successfully processed.
                    </p>
                  </td>
                </tr>

                <!-- Receipt Details -->
                <tr>
                  <td style="padding:10px 28px 25px;">
                    <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:22px;">

                      <h2 style="margin:0 0 18px;color:#0f172a;font-size:17px;">
                        Recharge receipt
                      </h2>

                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="padding:10px 0;color:#64748b;font-size:14px;">Service</td>
                          <td style="padding:10px 0;text-align:right;color:#172033;font-size:14px;font-weight:600;">${transactionType}</td>
                        </tr>

                        <tr>
                          <td style="padding:10px 0;color:#64748b;font-size:14px;">Operator</td>
                          <td style="padding:10px 0;text-align:right;color:#172033;font-size:14px;font-weight:600;">${operatorName}</td>
                        </tr>

                        <tr>
                          <td style="padding:10px 0;color:#64748b;font-size:14px;">Recipient</td>
                          <td style="padding:10px 0;text-align:right;color:#172033;font-size:14px;font-weight:600;">${recipientPhone}</td>
                        </tr>

                        <tr>
                          <td style="padding:10px 0;color:#64748b;font-size:14px;">Recharge amount</td>
                          <td style="padding:10px 0;text-align:right;color:#172033;font-size:14px;font-weight:600;">
                            ${receipt.amount.toFixed(2)} ${currency}
                          </td>
                        </tr>

                        ${feeRow}
                        ${totalRow}
                      </table>
                    </div>
                  </td>
                </tr>

                <!-- Transaction Reference -->
                <tr>
                  <td style="padding:0 28px 28px;">
                    <p style="margin:0 0 7px;color:#64748b;font-size:12px;">
                      TRANSACTION REFERENCE
                    </p>
                    <p style="margin:0;padding:12px;background-color:#f1f5f9;border-radius:6px;color:#334155;font-size:13px;word-break:break-all;">
                      ${transactionId}
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td align="center" style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:25px 20px;">
                    <p style="margin:0 0 8px;color:#0f172a;font-size:15px;font-weight:bold;">
                      Thank you for choosing Tap Aiwens!
                    </p>

                    <p style="margin:0;color:#64748b;font-size:12px;line-height:1.6;">
                      We appreciate your trust in us.<br />
                      Your connection matters.
                    </p>

                    <p style="margin:18px 0 0;color:#94a3b8;font-size:11px;">
                      This is an automated receipt. Please do not reply to this email.
                    </p>
                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </body>
      </html>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}