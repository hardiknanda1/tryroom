export const money = (cents: number, currency = "GBP") =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);

export const initials = (name: string) =>
  name.split(/\s+/).map((p) => p[0]).slice(0, 2).join(".").toUpperCase() + ".";

export const pad2 = (n: number) => String(n).padStart(2, "0");
