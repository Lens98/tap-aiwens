
import { NextResponse } from "next/server";

export async function GET() {
  const mode = process.env.RELOADLY_MODE || "sandbox";

  if (mode !== "sandbox" && mode !== "production") {
    return NextResponse.json(
      { success: false, message: "Invalid Reloadly mode." },
      { status: 400 }
    );
  }

  const isProduction = mode === "production";

  const clientId = isProduction
    ? process.env.RELOADLY_PRODUCTION_CLIENT_ID
    : process.env.RELOADLY_CLIENT_ID;

  const clientSecret = isProduction
    ? process.env.RELOADLY_PRODUCTION_CLIENT_SECRET
    : process.env.RELOADLY_CLIENT_SECRET;

  const apiUrl = isProduction
    ? "https://topups.reloadly.com"
    : "https://topups-sandbox.reloadly.com";

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      {
        success: false,
        message: `Reloadly ${mode} credentials are missing.`,
      },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      "https://auth.reloadly.com/oauth/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: "client_credentials",
          audience: apiUrl,
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      const details = await response.text();

      console.error("Reloadly authentication error:", {
        status: response.status,
        details,
      });

      return NextResponse.json(
        {
          success: false,
          message: "Reloadly authentication failed.",
          status: response.status,
        },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (!data.access_token) {
      return NextResponse.json(
        {
          success: false,
          message: "Reloadly did not return an access token.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Successfully connected to Reloadly ${mode}!`,
      mode,
      tokenReceived: true,
      expiresIn: data.expires_in,
    });
  } catch (error) {
    console.error("Reloadly connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not connect to Reloadly.",
      },
      { status: 500 }
    );
  }
}
