
const SANDBOX_URL = "https://topups-sandbox.reloadly.com";
const PRODUCTION_URL = "https://topups.reloadly.com";
const AUTH_URL = "https://auth.reloadly.com/oauth/token";

export type ReloadlyOrder = {
  type: "airtime" | "bundle";
  countryCode: string;
  phone: string;
  amount: number;
  operatorId: number;
  customIdentifier: string;
};

export type ReloadlyResult = {
  customIdentifier: string;
  bundleDescription: string | null;
  bundleDuration: string | null;
  operatorName: string;
  transaction: any;
};

function getBundleDescription(
  operator: any,
  amount: number
): string | null {
  const amounts: number[] = operator.fixedAmounts || [];
  const descriptions = operator.fixedAmountsDescriptions;

  if (Array.isArray(descriptions)) {
    const index = amounts.findIndex(
      (value) => Number(value) === amount
    );

    if (index !== -1) {
      const entry = descriptions[index];

      if (typeof entry === "string") return entry;

      if (entry && typeof entry === "object") {
        return entry.description || entry.name || entry.label || null;
      }
    }
  }

  if (
    descriptions &&
    typeof descriptions === "object" &&
    !Array.isArray(descriptions)
  ) {
    const matchingKey = Object.keys(descriptions).find(
      (key) => Number(key) === amount
    );

    if (matchingKey) {
      const entry = descriptions[matchingKey];

      if (typeof entry === "string") return entry;

      if (entry && typeof entry === "object") {
        return entry.description || entry.name || null;
      }
    }
  }

  return null;
}

function getBundleDuration(
  description: string | null
): string | null {
  if (!description) return null;

  const match =
    description.match(
      /valid(?:ity)?\s*(?:for)?\s*([0-9]+\s*(?:hours?|days?|weeks?|months?))/i
    ) ||
    description.match(
      /([0-9]+\s*(?:days?|weeks?|months?))\b/i
    );

  return match ? match[1] : null;
}

export async function submitReloadlyOrder(
  order: ReloadlyOrder
): Promise<ReloadlyResult> {
  const reloadlyMode = process.env.RELOADLY_MODE || "sandbox";

  if (reloadlyMode !== "sandbox" && reloadlyMode !== "production") {
    throw new Error("Invalid Reloadly mode.");
  }

  const apiUrl =
    reloadlyMode === "production"
      ? PRODUCTION_URL
      : SANDBOX_URL;

  const clientId =
    reloadlyMode === "production"
      ? process.env.RELOADLY_PRODUCTION_CLIENT_ID
      : process.env.RELOADLY_CLIENT_ID;

  const clientSecret =
    reloadlyMode === "production"
      ? process.env.RELOADLY_PRODUCTION_CLIENT_SECRET
      : process.env.RELOADLY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Reloadly credentials are not configured.");
  }

  const {
    type,
    countryCode,
    phone,
    amount,
    operatorId,
    customIdentifier,
  } = order;

  if (type !== "airtime" && type !== "bundle") {
    throw new Error("Invalid transaction type.");
  }

  if (!/^[A-Z]{2}$/.test(countryCode)) {
    throw new Error("Invalid country code.");
  }

  if (!/^\+?\d{7,15}$/.test(phone)) {
    throw new Error("Invalid recipient phone number.");
  }

  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000) {
    throw new Error("Invalid transaction amount.");
  }

  if (!Number.isInteger(operatorId) || operatorId <= 0) {
    throw new Error("Invalid operator ID.");
  }

  if (
    typeof customIdentifier !== "string" ||
    !/^GR-[a-f0-9-]{36}$/i.test(customIdentifier)
  ) {
    throw new Error("Invalid Reloadly custom identifier.");
  }

  // Authenticate with the selected Reloadly environment.
  const authResponse = await fetch(AUTH_URL, {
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
  });

  const authData = await authResponse.json();

  if (!authResponse.ok || !authData.access_token) {
    throw new Error(
      `Could not authenticate with Reloadly ${reloadlyMode}.`
    );
  }

  const reloadlyAccessToken = authData.access_token;

  // Retrieve authoritative operator information.
  const operatorResponse = await fetch(
    `${apiUrl}/operators/${operatorId}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${reloadlyAccessToken}`,
        Accept: "application/com.reloadly.topups-v1+json",
      },
      cache: "no-store",
    }
  );

  const operatorData = await operatorResponse.json();

  if (!operatorResponse.ok) {
    throw new Error(
      "Could not verify the selected mobile operator."
    );
  }

  if (
    operatorData.country?.isoName &&
    operatorData.country.isoName !== countryCode
  ) {
    throw new Error(
      "The operator does not belong to the selected country."
    );
  }

  let bundleDescription: string | null = null;
  let bundleDuration: string | null = null;

  if (type === "bundle") {
    if (operatorData.bundle !== true) {
      throw new Error(
        "This operator does not support data bundles."
      );
    }

    const fixedAmounts: number[] =
      operatorData.fixedAmounts || [];

    const packageExists = fixedAmounts.some(
      (value) => Number(value) === amount
    );

    if (!packageExists) {
      throw new Error(
        "This price is not an available data package."
      );
    }

    bundleDescription = getBundleDescription(
      operatorData,
      amount
    );

    bundleDuration = getBundleDuration(bundleDescription);
  }

  // Submit using the identifier assigned to this payment order.
  const topupResponse = await fetch(`${apiUrl}/topups`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${reloadlyAccessToken}`,
      "Content-Type": "application/json",
      Accept: "application/com.reloadly.topups-v1+json",
    },
    body: JSON.stringify({
      operatorId,
      amount,
      useLocalAmount: false,
      customIdentifier,
      recipientPhone: {
        countryCode,
        number: phone.replace(/\D/g, ""),
      },
    }),
    cache: "no-store",
  });

  const transactionData = await topupResponse.json();

  if (!topupResponse.ok) {
    console.error("Reloadly top-up failed:", transactionData);

    throw new Error(
      transactionData.message ||
      transactionData.errorCode ||
      "Reloadly could not process this transaction."
    );
  }

  return {
    customIdentifier,
    bundleDescription,
    bundleDuration,
    operatorName:
      transactionData.operatorName ||
      operatorData.name ||
      "Unknown operator",
    transaction: transactionData,
  };
}
