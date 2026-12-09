
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";

const SANDBOX_URL = "https://topups-sandbox.reloadly.com";
const PRODUCTION_URL = "https://topups.reloadly.com";
const AUTH_URL = "https://auth.reloadly.com/oauth/token";

export async function GET(request: NextRequest) {
  try {
    const mode = process.env.RELOADLY_MODE || "sandbox";
const isProduction = mode === "production";

if (mode !== "sandbox" && mode !== "production") {
  return NextResponse.json(
    { success: false, message: "Invalid Reloadly mode." },
    { status: 400 }
  );
}

const reloadlyUrl = isProduction ? PRODUCTION_URL : SANDBOX_URL;
        // Verify the signed-in customer.
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          message: "Please sign in to refresh your transaction.",
        },
        { status: 401 }
      );
    }

    const customerToken = authorization.substring(7);

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(customerToken);

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          message: "Your session is invalid or expired.",
        },
        { status: 401 }
      );
    }

    const transactionId = Number(
      request.nextUrl.searchParams.get("transactionId")
    );

    if (!Number.isSafeInteger(transactionId) || transactionId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction ID." },
        { status: 400 }
      );
    }

    // Confirm this transaction belongs to our local records.
    const { data: existingTransaction, error: lookupError } =
      await supabaseAdmin
        .from("transactions")
        .select("id, reloadly_transaction_id, user_id")
        .eq("reloadly_transaction_id", transactionId)
        .maybeSingle();

    if (lookupError) {
      console.error("Database lookup failed:", lookupError);

      return NextResponse.json(
        { success: false, message: "Could not find the local transaction." },
        { status: 500 }
      );
    }

        if (
      !existingTransaction ||
      existingTransaction.user_id !== user.id
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Transaction not found in your account.",
        },
        { status: 404 }
      );
    }

    const clientId = isProduction
  ? process.env.RELOADLY_PRODUCTION_CLIENT_ID
  : process.env.RELOADLY_CLIENT_ID;

const clientSecret = isProduction
  ? process.env.RELOADLY_PRODUCTION_CLIENT_SECRET
  : process.env.RELOADLY_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return NextResponse.json(
        { success: false, message: "Reloadly credentials are missing." },
        { status: 500 }
      );
    }

    // Authenticate with Reloadly Sandbox.
    const authResponse = await fetch(AUTH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "client_credentials",
        audience: SANDBOX_URL,
      }),
      cache: "no-store",
    });

    const authData = await authResponse.json();

    if (!authResponse.ok || !authData.access_token) {
      return NextResponse.json(
        { success: false, message: "Reloadly authentication failed." },
        { status: 502 }
      );
    }

    // Retrieve the latest transaction status from Reloadly.
    const statusResponse = await fetch(
      `${SANDBOX_URL}/topups/${transactionId}/status`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${authData.access_token}`,
          Accept: "application/com.reloadly.topups-v1+json",
        },
        cache: "no-store",
      }
    );

    const statusData = await statusResponse.json();

    if (!statusResponse.ok) {
      console.error("Reloadly status lookup failed:", statusData);

      return NextResponse.json(
        {
          success: false,
          message: "Could not retrieve Reloadly transaction status.",
        },
        { status: 502 }
      );
    }

    const transaction = statusData.transaction || statusData;
    const latestStatus = transaction.status || statusData.status;

    if (!latestStatus) {
      return NextResponse.json(
        { success: false, message: "Reloadly returned no transaction status." },
        { status: 502 }
      );
    }

    // Update the existing Supabase record.
    const { error: updateError } = await supabaseAdmin
      .from("transactions")
      .update({
        status: latestStatus,
        raw_response: statusData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingTransaction.id);

    if (updateError) {
      console.error("Transaction update failed:", updateError);

      return NextResponse.json(
        {
          success: false,
          message: "Reloadly status retrieved, but database update failed.",
          status: latestStatus,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Transaction status synchronized successfully.",
      transactionId,
      status: latestStatus,
    });
  } catch (error) {
    console.error("Transaction status API error:", error);

    return NextResponse.json(
      { success: false, message: "Unexpected transaction status error." },
      { status: 500 }
    );
  }
}
