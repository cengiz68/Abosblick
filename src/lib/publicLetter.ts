import { z } from "zod";
import { addYears, subYears } from "date-fns";
import type { CancellationLetter } from "./pdf/cancellation";
import { findProvider } from "./providers";
import { parseInputDate } from "./dates";

const line = (max: number) => z.string().trim().max(max, `Höchstens ${max} Zeichen.`);

const Schema = z.object({
  senderName: line(100).min(2, "Bitte deinen Namen angeben."),
  senderStreet: line(100).default(""),
  senderZip: line(10).default(""),
  senderCity: line(60).default(""),
  providerName: line(100).min(1, "Bitte den Anbieter angeben."),
  providerAddress: line(300)
    .default("")
    .refine((s) => s.split(/\r?\n/).length <= 6, "Adresse: höchstens 6 Zeilen."),
  customerNumber: line(50).default(""),
  contractNumber: line(50).default(""),
  terminationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Bitte das Datum angeben, per wann gekündigt wird."),
  providerKey: z.string().max(40).optional(),
});

export type PublicLetterResult = { ok: true; letter: CancellationLetter } | { ok: false; error: string };

/** Prüft die Eingaben des öffentlichen Brief-Generators. Es wird nichts gespeichert. */
export function parsePublicLetter(input: unknown, today = new Date()): PublicLetterResult {
  const parsed = Schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const d = parsed.data;
  const terminationDate = parseInputDate(d.terminationDate);
  if (isNaN(terminationDate.getTime()) || terminationDate < subYears(today, 1) || terminationDate > addYears(today, 10))
    return { ok: false, error: "Das Kündigungsdatum ist nicht plausibel." };
  const key = findProvider(d.providerKey)?.key;
  return {
    ok: true,
    letter: {
      senderName: d.senderName,
      senderStreet: d.senderStreet,
      senderZipCity: [d.senderZip, d.senderCity].filter(Boolean).join(" "),
      providerName: d.providerName,
      providerAddress: d.providerAddress,
      customerNumber: d.customerNumber || null,
      contractNumber: d.contractNumber || null,
      terminationDate,
      place: d.senderCity,
      date: today,
      kind: key === "kvg" || key === "vvg" ? key : "default",
    },
  };
}
