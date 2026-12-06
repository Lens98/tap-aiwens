
import { NextResponse } from "next/server";

export async function POST(request: Request) {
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
    const body = await request.json();

    const phone = String(body.phone || "").replace(/\D/g, "");
    const countryCode = String(body.countryCode || "")
      .trim()
      .toUpperCase();

    if (!phone || !countryCode) {
      return NextResponse.json(
        {
          success: false,
          message: "Phone number and country code are required.",
        },
        { status: 400 }
      );
    }

    if (!/^[A-Z]{2}$/.test(countryCode)) {
      return NextResponse.json(
        { success: false, message: "Invalid country code." },
        { status: 400 }
      );
    }

    // Get a secure Reloadly access token.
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

    // Detect the mobile operator.
    const detectUrl =
      `https://topups-sandbox.reloadly.com/operators/auto-detect/phone/` +
      `${encodeURIComponent(phone)}/countries/${countryCode}`;

    const detectResponse = await fetch(detectUrl, {
      method: "GET",
      headers: {
        Accept: "application/com.reloadly.topups-v1+json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const operatorData = await detectResponse.json();

    if (!detectResponse.ok) {
      console.error("Reloadly operator detection failed:", operatorData);

      return NextResponse.json(
        {
          success: false,
          message:
            operatorData.message ||
            "Could not identify the mobile operator.",
        },
        { status: detectResponse.status }
      );
    }

    return NextResponse.json({
      success: true,
      operator: operatorData,
    });
  } catch (error) {
    console.error("Operator detection error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to detect the mobile operator." },
      { status: 500 }
    );
  }
}
