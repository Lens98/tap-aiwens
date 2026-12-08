
const PRODUCTION_URL = "https://giftcards.reloadly.com";
const SANDBOX_URL = "https://giftcards-sandbox.reloadly.com";
const AUTH_URL = "https://auth.reloadly.com/oauth/token";
const ACCEPT_HEADER = "application/com.reloadly.giftcards-v1+json";
const REDEEM_CODES_HEADER = "application/com.reloadly.giftcards-v2+json";

type ReloadlyTokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

export type GiftCardProductQuery = {
  page?: number;
  size?: number;
  productName?: string;
  countryCode?: string;
  productCategoryId?: number;
  includeRange?: boolean;
  includeFixed?: boolean;
  global?: boolean;
};

export type GiftCardOrderRequest = {
  productId: number;
  countryCode: string;
  quantity: number;
  unitPrice: number;
  customIdentifier: string;
  senderName: string;
  recipientEmail: string;
  recipientPhoneDetails?: {
    countryCode: string;
    phoneNumber: string;
  };
  productAdditionalRequirements?: Record<string, unknown>;
  preOrder?: boolean;
};

function getGiftCardsConfig() {
  const mode = process.env.RELOADLY_MODE || "sandbox";

  if (mode === "production") {
    const clientId = process.env.RELOADLY_PRODUCTION_CLIENT_ID;
    const clientSecret = process.env.RELOADLY_PRODUCTION_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error("Reloadly Gift Cards production credentials are missing.");
    }

    return {
      baseUrl: PRODUCTION_URL,
      clientId,
      clientSecret,
    };
  }

  if (mode === "sandbox") {
    const clientId = process.env.RELOADLY_CLIENT_ID;
    const clientSecret = process.env.RELOADLY_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error("Reloadly Gift Cards sandbox credentials are missing.");
    }

    return {
      baseUrl: SANDBOX_URL,
      clientId,
      clientSecret,
    };
  }

  throw new Error("Invalid RELOADLY_MODE configuration.");
}

async function getGiftCardsAccessToken(): Promise<string> {
  const config = getGiftCardsConfig();

  const response = await fetch(AUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "client_credentials",
      audience: config.baseUrl,
    }),
    cache: "no-store",
  });

  const data = (await response.json()) as ReloadlyTokenResponse;

  if (!response.ok || !data.access_token) {
    console.error("Reloadly Gift Cards authentication failed:", {
      status: response.status,
      error: data.error,
      description: data.error_description,
    });

    throw new Error("Could not authenticate with Reloadly Gift Cards.");
  }

  return data.access_token;
}

async function giftCardsRequest<T>(
  path: string,
  method: "GET" | "POST" = "GET",
  body?: unknown,
  acceptHeader = ACCEPT_HEADER
): Promise<T> {
  const config = getGiftCardsConfig();
  const token = await getGiftCardsAccessToken();

  const response = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: acceptHeader,
      "Content-Type": "application/json",
    },
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
    cache: "no-store",
  });

  const data = (await response.json().catch(() => null)) as
    | (T & { message?: string; errorCode?: string })
    | null;

  if (!response.ok || data === null) {
    console.error("Reloadly Gift Cards API request failed:", {
      status: response.status,
      path,
      method,
      message: data?.message,
      errorCode: data?.errorCode,
    });

    throw new Error(
      data?.message ||
        "Reloadly could not complete the gift card request."
    );
  }

  return data;
}

export async function getGiftCardProducts(
  query: GiftCardProductQuery = {}
): Promise<unknown> {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.size !== undefined) params.set("size", String(query.size));
  if (query.productName) params.set("productName", query.productName);
  if (query.countryCode) params.set("countryCode", query.countryCode);

  if (query.productCategoryId !== undefined) {
    params.set("productCategoryId", String(query.productCategoryId));
  }

  if (query.includeRange !== undefined) {
    params.set("includeRange", String(query.includeRange));
  }

  if (query.includeFixed !== undefined) {
    params.set("includeFixed", String(query.includeFixed));
  }

  if (query.global !== undefined) {
    params.set("global", String(query.global));
  }

  const search = params.toString();

  return giftCardsRequest<unknown>(
    `/products${search ? `?${search}` : ""}`
  );
}

export async function getGiftCardCountries(): Promise<unknown> {
  return giftCardsRequest<unknown>("/countries");
}

export async function getGiftCardProduct(
  productId: number
): Promise<unknown> {
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new Error("Invalid gift card product ID.");
  }

  return giftCardsRequest<unknown>(`/products/${productId}`);
}

export async function orderGiftCard(
  order: GiftCardOrderRequest
): Promise<unknown> {
  if (
    !Number.isInteger(order.productId) ||
    order.productId <= 0 ||
    !/^[A-Z]{2}$/.test(order.countryCode) ||
    !Number.isInteger(order.quantity) ||
    order.quantity < 1 ||
    !Number.isFinite(order.unitPrice) ||
    order.unitPrice <= 0 ||
    !order.customIdentifier ||
    !order.senderName ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.recipientEmail)
  ) {
    throw new Error("Invalid Reloadly gift card order information.");
  }

  return giftCardsRequest<unknown>(
    "/orders",
    "POST",
    {
      productId: order.productId,
      countryCode: order.countryCode,
      quantity: order.quantity,
      unitPrice: order.unitPrice,
      customIdentifier: order.customIdentifier,
      senderName: order.senderName,
      recipientEmail: order.recipientEmail,
      ...(order.recipientPhoneDetails
        ? { recipientPhoneDetails: order.recipientPhoneDetails }
        : {}),
      ...(order.productAdditionalRequirements
        ? {
            productAdditionalRequirements:
              order.productAdditionalRequirements,
          }
        : {}),
      preOrder: order.preOrder ?? false,
    }
  );
}

export async function getGiftCardRedeemCodes(
  transactionId: number
): Promise<unknown> {
  if (!Number.isInteger(transactionId) || transactionId <= 0) {
    throw new Error("Invalid gift card transaction ID.");
  }

  return giftCardsRequest<unknown>(
    `/orders/transactions/${transactionId}/cards`,
    "GET",
    undefined,
    REDEEM_CODES_HEADER
  );
}
