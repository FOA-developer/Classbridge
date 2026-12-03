const SYMBOL: Record<string, string> = { NGN: "₦", USD: "US$", TZS: "TZS ", RWF: "RWF ", SZL: "E" };

export const CURRENCIES = ["NGN", "USD", "TZS", "RWF", "SZL"] as const;

export function formatPrice(amount: number, currency: string): string {
  const decimals = currency === "USD" ? 2 : 0;
  const n = amount.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${SYMBOL[currency] ?? currency + " "}${n}`;
}

/** Somalia subscribers pay in US dollars (PRD §4.3). */
export function currencyForCountry(countryCode: string | null | undefined): string {
  switch (countryCode) {
    case "TZ": return "TZS";
    case "RW": return "RWF";
    case "SZ": return "SZL";
    case "SO": return "USD";
    default: return "NGN";
  }
}
