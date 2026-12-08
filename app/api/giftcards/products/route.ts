
import { NextResponse, connection } from "next/server";
import { getGiftCardProducts } from "../../../../lib/reloadly-giftcards";

function parseBoolean(value: string | null): boolean | undefined {
  if (value === null) return undefined;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error("Invalid boolean query parameter.");
}

export async function GET(request: Request) {
  await connection();

  try {
    const { searchParams } = new URL(request.url);

    const page = Number(searchParams.get("page") ?? "1");
    const size = Number(searchParams.get("size") ?? "50");
    const countryCode = searchParams.get("countryCode")?.toUpperCase();
    const productName = searchParams.get("productName")?.trim();
    const categoryValue = searchParams.get("productCategoryId");

    if (!Number.isInteger(page) || page < 1) {
      return NextResponse.json(
        { success: false, error: "Invalid page number." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(size) || size < 1 || size > 100) {
      return NextResponse.json(
        { success: false, error: "Page size must be between 1 and 100." },
        { status: 400 }
      );
    }

    if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
      return NextResponse.json(
        { success: false, error: "Invalid country code." },
        { status: 400 }
      );
    }

    if (productName && productName.length > 80) {
      return NextResponse.json(
        { success: false, error: "Product search is too long." },
        { status: 400 }
      );
    }

    let productCategoryId: number | undefined;

    if (categoryValue !== null) {
      productCategoryId = Number(categoryValue);

      if (!Number.isInteger(productCategoryId) || productCategoryId <= 0) {
        return NextResponse.json(
          { success: false, error: "Invalid product category." },
          { status: 400 }
        );
      }
    }

    let includeRange: boolean | undefined;
    let includeFixed: boolean | undefined;
    let global: boolean | undefined;

    try {
      includeRange = parseBoolean(searchParams.get("includeRange"));
      includeFixed = parseBoolean(searchParams.get("includeFixed"));
      global = parseBoolean(searchParams.get("global"));
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid filter value." },
        { status: 400 }
      );
    }

    const products = await getGiftCardProducts({
      page,
      size,
      countryCode,
      productName,
      productCategoryId,
      includeRange,
      includeFixed,
      global,
    });

    return NextResponse.json(
      {
        success: true,
        products,
        page,
        size,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Gift Cards catalog error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to load gift card products.",
      },
      { status: 502 }
    );
  }
}
