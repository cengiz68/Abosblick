import type { Contract } from "@prisma/client";
import type { ExtractedContract } from "./ai/extract";
import { toInputDate } from "./dates";
import { findProvider, type ProviderInfo } from "./providers";

export interface ContractFormValues {
  provider: string;
  providerAddress: string;
  category: string;
  customerNumber: string;
  contractNumber: string;
  monthlyPrice: string;
  startDate: string;
  minTermMonths: string;
  noticeValue: string;
  noticeUnit: "DAYS" | "MONTHS";
  autoRenew: boolean;
  renewalMonths: string;
  endOfMonth: boolean;
  providerKey: string;
  notes: string;
  sourceFileId?: string;
}

export const EMPTY_CONTRACT: ContractFormValues = {
  provider: "", providerAddress: "", category: "MOBILE", customerNumber: "", contractNumber: "",
  monthlyPrice: "", startDate: "", minTermMonths: "12", noticeValue: "3", noticeUnit: "MONTHS",
  autoRenew: true, renewalMonths: "12", endOfMonth: false, providerKey: "", notes: "",
};


export function valuesFromContract(c: Contract): ContractFormValues {
  return {
    provider: c.provider, providerAddress: c.providerAddress, category: c.category,
    customerNumber: c.customerNumber ?? "", contractNumber: c.contractNumber ?? "",
    monthlyPrice: (c.monthlyPrice / 100).toFixed(2), startDate: toInputDate(c.startDate),
    minTermMonths: String(c.minTermMonths), noticeValue: String(c.noticeValue),
    noticeUnit: c.noticeUnit === "DAYS" ? "DAYS" : "MONTHS", autoRenew: c.autoRenew,
    renewalMonths: String(c.renewalMonths), endOfMonth: c.endOfMonth, providerKey: c.providerKey ?? "",
    notes: c.notes ?? "",
  };
}

export function valuesFromExtraction(x: ExtractedContract, sourceFileId: string): ContractFormValues {
  const s = (v: unknown, fallback: string) => (v === null || v === undefined ? fallback : String(v));
  return {
    ...EMPTY_CONTRACT,
    provider: s(x.provider, ""),
    providerAddress: s(x.providerAddress, ""),
    category: x.category ?? "OTHER",
    customerNumber: s(x.customerNumber, ""),
    contractNumber: s(x.contractNumber, ""),
    monthlyPrice: x.monthlyPriceCHF != null ? x.monthlyPriceCHF.toFixed(2) : "",
    startDate: x.startDate && /^\d{4}-\d{2}-\d{2}$/.test(x.startDate) ? x.startDate : "",
    minTermMonths: s(x.minTermMonths, EMPTY_CONTRACT.minTermMonths),
    noticeValue: s(x.noticeValue, EMPTY_CONTRACT.noticeValue),
    noticeUnit: x.noticeUnit ?? "MONTHS",
    autoRenew: x.autoRenew ?? true,
    renewalMonths: s(x.renewalMonths, "12"),
    sourceFileId,
  };
}

/** Übernimmt die typischen Bedingungen eines Anbieters ins Formular (geteilt von Formular und ?provider=-Vorbelegung). */
export function applyProvider(v: ContractFormValues, p: ProviderInfo, today = new Date()): ContractFormValues {
  const d = p.defaults;
  const previousGeneric = findProvider(v.providerKey)?.genericName;
  return {
    ...v,
    providerKey: p.key,
    provider: p.genericName ? (previousGeneric ? v.provider : "") : p.name,
    category: p.category,
    minTermMonths: String(d.minTermMonths),
    noticeValue: String(d.noticeValue),
    noticeUnit: d.noticeUnit,
    endOfMonth: d.endOfMonth,
    autoRenew: d.autoRenew,
    renewalMonths: String(d.renewalMonths),
    startDate: d.startJan1 && !v.startDate ? `${today.getFullYear()}-01-01` : v.startDate,
  };
}

export function valuesFromProvider(key: string | null | undefined, today = new Date()): ContractFormValues {
  const p = findProvider(key);
  return p ? applyProvider(EMPTY_CONTRACT, p, today) : EMPTY_CONTRACT;
}
