import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message:
        "Direct Reloadly submissions are disabled. Complete payment through Stripe Checkout.",
    },
    { status: 403 }
  );
}