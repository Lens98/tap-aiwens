
import { NextResponse } from "next/server";

export async function GET() {
  const clientId = process.env.RELOADLY_CLIENT_ID;
  const clientSecret = process.env.RELOADLY_CLIENT_SECRET;
  const mode = process.env.RELOADLY_MODE;

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { success: false, message: "Reloadly credentials are missing." },
      { status: 500 }
    );
  }

  if (mode !== "sandbox") {
    return NextResponse.json(
      { success: false, message: "Only Sandbox mode is enabled." },
      { status: 400 }
    );
  }

  try {
    // Step 1: Request a Reloadly access token
    const authResponse = await fetch(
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
          audience: "https://topups-sandbox.reloadly.com",
        }),
        cache: "no-store",
      }
    );

    if (!authResponse.ok) {
      console.error("Reloadly authentication failed:", authResponse.status);

      return NextResponse.json(
        { success: false, message: "Reloadly authentication failed." },
        { status: 502 }
      );
    }

    const authData = await authResponse.json();
    const accessToken = authData.access_token;

    if (!accessToken) {
      return NextResponse.json(
        { success: false, message: "Reloadly did not provide an access token." },
        { status: 502 }
      );
    }

    // Step 2: Retrieve supported countries
    const countriesResponse = await fetch(
      "https://topups-sandbox.reloadly.com/countries",
      {
        method: "GET",
        headers: {
          Accept: "application/com.reloadly.topups-v1+json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    if (!countriesResponse.ok) {
      console.error(
        "Reloadly countries request failed:",
        countriesResponse.status
      );

      return NextResponse.json(
        { success: false, message: "Could not retrieve Reloadly countries." },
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
