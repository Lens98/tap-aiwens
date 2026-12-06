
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
      { success: false, message: "Only Sandbox mode is allowed for this test." },
      { status: 400 }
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
          audience: "https://topups-sandbox.reloadly.com",
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
  const errorDetails = await response.text();

  console.error("Reloadly authentication error:", {
    status: response.status,
    details: errorDetails,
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
        { success: false, message: "Reloadly did not return an access token." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Successfully connected to Reloadly Sandbox!",
      tokenReceived: true,
      expiresIn: data.expires_in,
    });
  } catch (error) {
    console.error("Reloadly connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not connect to Reloadly. Please try again.",
      },
      { status: 500 }
    );
  }
}
