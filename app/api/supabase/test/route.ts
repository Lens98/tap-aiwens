
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !publishableKey) {
      return NextResponse.json(
        {
          success: false,
          message: "Supabase environment variables are missing.",
        },
        { status: 500 }
      );
    }

    const response = await fetch(
      `${supabaseUrl}/auth/v1/health`,
      {
        method: "GET",
        headers: {
          apikey: publishableKey,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      const details = await response.text();

      return NextResponse.json(
        {
          success: false,
          message: "Supabase connection test failed.",
          status: response.status,
          details,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "GlobalRecharge successfully connected to Supabase!",
    });
  } catch (error) {
    console.error("Supabase connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not reach Supabase.",
      },
      { status: 500 }
    );
  }
}
