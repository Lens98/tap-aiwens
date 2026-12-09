
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const countryCode = request.nextUrl.searchParams
      .get("countryCode")
      ?.trim()
      .toUpperCase();

    if (!countryCode || !/^[A-Z]{2}$/.test(countryCode)) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid two-letter country code is required.",
        },
        { status: 400 }
      );
    }

    const isProduction = process.env.RELOADLY_MODE === "production";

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
          message: "Reloadly credentials are not configured.",
        },
        { status: 500 }
      );
    }

    const isProduction =
      process.env.RELOADLY_MODE === "production";

    const baseUrl = isProduction
      ? "https://topups.reloadly.com"
      : "https://topups-sandbox.reloadly.com";

    const audience = baseUrl;

    // Get a secure Reloadly access token.
    const tokenResponse = await fetch(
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
          audience,
        }),
        cache: "no-store",
      }
    );

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      return NextResponse.json(
        {
          success: false,
          message: "Could not authenticate with Reloadly.",
        },
        { status: 502 }
      );
    }

    // Retrieve only operators that support data bundles.
    const operatorsUrl =
      `${baseUrl}/operators/countries/${countryCode}` +
      "?bundlesOnly=true" +
      "&includeBundles=true" +
      "&includeData=true";

    const operatorsResponse = await fetch(operatorsUrl, {
      method: "GET",
      headers: {
        Accept: "application/com.reloadly.topups-v1+json",
        Authorization: `Bearer ${tokenData.access_token}`,
      },
      cache: "no-store",
    });

    const operatorsData = await operatorsResponse.json();

    if (!operatorsResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          message:
            operatorsData.message ||
            "Could not retrieve data bundle operators.",
        },
        { status: operatorsResponse.status }
      );
    }

    const operators = Array.isArray(operatorsData)
      ? operatorsData
      : operatorsData.content || [];

    return NextResponse.json({
      success: true,
      countryCode,
      count: operators.length,
      operators,
    });
  } catch (error) {
    console.error("Reloadly data bundles error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "An error occurred while retrieving data bundles.",
      },
      { status: 500 }
    );
  }
}
