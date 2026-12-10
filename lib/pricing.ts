import Decimal from "decimal.js";
import type { ModelRecord } from "./types";

export function estimateTextCost(model: ModelRecord, inputTokens: number, outputTokens: number, requests = 1): number | null {
  if (model.inputUsdPerM === null || model.outputUsdPerM === null) return null;
  const input = new Decimal(inputTokens).mul(requests).mul(model.inputUsdPerM).div(1_000_000);
  const output = new Decimal(outputTokens).mul(requests).mul(model.outputUsdPerM).div(1_000_000);
  return input.add(output).toDecimalPlaces(8).toNumber();
}

export function formatMoney(value: number | null, currency: "USD" | "INR" = "USD", rate = 90): string {
  if (value === null) return "Unknown";
  const amount = currency === "INR" ? new Decimal(value).mul(rate).toNumber() : value;
  return new Intl.NumberFormat("en-IN", { style:"currency", currency, maximumFractionDigits: amount < 1 ? 4 : 2 }).format(amount);
}
