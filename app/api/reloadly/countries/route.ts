
import { NextResponse } from "next/server";

export async function GET() {
  const mode = process.env.RELOADLY_MODE || "sandbox";
  const isProduction = mode === "production";

  const clientId = isProduction
    ? process.env.RELOADLY_PRODUCTION_CLIENT_ID
    : process.env.RELOADLY_CLIENT_ID;

  const clientSecret = isProduction
    ? process.env.RELOADLY_PRODUCTION_CLIENT_SECRET
    : process.env.RELOADLY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      {
        success: false,
        message: `Reloadly ${mode} credentials are missing.`,
      },
      { status: 500 }
    );
  }

  if (mode !== "production" && mode !== "sandbox") {
    return NextResponse.json(
      { success: false, message: "Invalid RELOADLY_MODE." },
      { status: 400 }
    );
  }

  const baseUrl = isProduction
    ? "https://topups.reloadly.com"
    : "https://topups-sandbox.reloadly.com";

  try {
    const authResponse = await fetch("https://auth.reloadly.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "client_credentials",
        audience: baseUrl,
      }),
      cache: "no-store",
    });

    if (!authResponse.ok) {
      console.error("Reloadly authentication failed:", await authResponse.text());
      return NextResponse.json(
        { success: false, message: "Reloadly authentication failed." },
        { status: 502 }
      );
    }

    const authData = await authResponse.json();

    if (!authData.access_token) {
      return NextResponse.json(
        { success: false, message: "Reloadly did not return an access token." },
        { status: 502 }
      );
    }

    const countriesResponse = await fetch(`${baseUrl}/countries`, {
      method: "GET",
      headers: {
        Accept: "application/com.reloadly.topups-v1+json",
        Authorization: `Bearer ${authData.access_token}`,
      },
      cache: "no-store",
    });

    if (!countriesResponse.ok) {
      console.error("Reloadly countries request failed:", await countriesResponse.text());
      return NextResponse.json(
        { success: false, message: "Could not retrieve countries from Reloadly." },
        { status: 502 }
      );
    }

    const countries = await countriesResponse.json();

    return NextResponse.json({
      success: true,
      count: countries.length,
      countries,
    });
  } catch (error) {
    console.error("Reloadly countries error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to connect to Reloadly." },
      { status: 500 }
    );
  }
}
