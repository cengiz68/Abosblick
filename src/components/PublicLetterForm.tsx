"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { computeDeadlines } from "@/lib/deadlines";
import { fmtDate, parseInputDate, toInputDate } from "@/lib/dates";
import type { ProviderInfo } from "@/lib/providers";

type P = Pick<ProviderInfo, "key" | "name" | "genericName" | "defaults" | "channel">;

export function PublicLetterForm({ provider }: { provider: P }) {
  const d = provider.defaults;
  const year = new Date().getFullYear();
  const [startDate, setStartDate] = useState(d.startJan1 ? `${year}-01-01` : "");
  const [minTerm, setMinTerm] = useState(String(d.minTermMonths));
  const [showLetter, setShowLetter] = useState(provider.channel !== "no-letter");
  const [f, setF] = useState({
    senderName: "", senderStreet: "", senderZip: "", senderCity: "",
    providerName: provider.genericName ? "" : provider.name, providerAddress: "",
    customerNumber: "", contractNumber: "", terminationDate: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const calc = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return null;
    return computeDeadlines({ ...d, minTermMonths: Number(minTerm) || 0, startDate: parseInputDate(startDate), status: "ACTIVE" });
  }, [startDate, minTerm, d]);
  const terminationDate = f.terminationDate || (calc ? toInputDate(calc.termEnd) : "");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/public/letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, terminationDate, providerKey: provider.key }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "PDF konnte nicht erstellt werden.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `Kuendigung_${(f.providerName || provider.name).replace(/[^\w-]+/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="card space-y-4" id="fristrechner">
        <h2 className="text-lg font-semibold">1. Frist berechnen</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="calcStart">Vertragsbeginn</label><input id="calcStart" type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
          <div><label className="label" htmlFor="calcTerm">Mindestlaufzeit (Monate, siehe Vertrag)</label><input id="calcTerm" type="number" min={0} className="input" value={minTerm} onChange={(e) => setMinTerm(e.target.value)} /></div>
        </div>
        {calc ? (
          <dl className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-3">
            <div><dt className="text-slate-500">Muss eintreffen bis</dt><dd className="text-lg font-semibold" data-testid="calc-deadline">{fmtDate(calc.lastCancellationDate)}</dd><dd className="text-slate-500">noch {calc.daysUntilDeadline} Tage</dd></div>
            <div><dt className="text-slate-500">Brief absenden bis</dt><dd className="text-lg font-semibold">{fmtDate(calc.sendByDate)}</dd></div>
            <div><dt className="text-slate-500">Vertrag endet am</dt><dd className="text-lg font-semibold">{fmtDate(calc.termEnd)}</dd></div>
          </dl>
        ) : <p className="text-sm text-slate-500">Vertragsbeginn eingeben – das Datum steht auf deiner Vertragsbestätigung.</p>}
      </section>

      <section className="card space-y-4" id="vorlage">
        <h2 className="text-lg font-semibold">2. Kündigungsbrief erstellen</h2>
        {!showLetter ? (
          <div className="space-y-2 text-sm">
            <p>Dieser Anbieter akzeptiert laut eigenen Angaben keine Kündigung per Brief. Nutze den oben genannten Weg und sichere dir eine Bestätigung.</p>
            <button type="button" className="btn-secondary" onClick={() => setShowLetter(true)}>PDF trotzdem erstellen (z. B. als zusätzlichen Nachweis)</button>
          </div>
        ) : done ? (
          <div className="space-y-3 rounded-lg bg-emerald-50 p-4" data-testid="letter-done">
            <p className="font-semibold text-emerald-900">✅ Dein Kündigungsbrief wurde heruntergeladen.</p>
            <p className="text-sm text-emerald-900">Ausdrucken, unterschreiben und am besten per Einschreiben senden{calc ? <> – spätestens am <strong>{fmtDate(calc.sendByDate)}</strong></> : null}.</p>
            <div className="rounded-lg bg-white p-4">
              <p className="font-semibold">Nächstes Mal rechtzeitig erinnert werden?</p>
              <p className="mb-3 text-sm text-slate-600">Mit einem Gratis-Konto behältst du alle Verträge und Fristen im Blick und bekommst vor jeder Frist eine E-Mail. Unbegrenzt viele Verträge, kostenlos.</p>
              <Link href={`/register?next=${encodeURIComponent(`/contracts/new?provider=${provider.key}`)}`} className="btn">Gratis-Konto erstellen</Link>
            </div>
            <button type="button" className="text-sm text-emerald-800 underline" onClick={() => setDone(false)}>Brief nochmals bearbeiten</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-slate-500">Kostenlos und ohne Anmeldung. Deine Angaben werden nur für das PDF verwendet und nicht gespeichert.</p>
            <fieldset className="space-y-3">
              <legend className="label">Deine Angaben (Absender)</legend>
              <input className="input" aria-label="Vor- und Nachname" placeholder="Vor- und Nachname" value={f.senderName} onChange={set("senderName")} required name="senderName" />
              <input className="input" aria-label="Strasse, Nr." placeholder="Strasse, Nr." value={f.senderStreet} onChange={set("senderStreet")} name="senderStreet" />
              <div className="grid grid-cols-3 gap-3">
                <input className="input" aria-label="PLZ" placeholder="PLZ" value={f.senderZip} onChange={set("senderZip")} name="senderZip" />
                <input className="input col-span-2" aria-label="Ort" placeholder="Ort" value={f.senderCity} onChange={set("senderCity")} name="senderCity" />
              </div>
            </fieldset>
            <fieldset className="space-y-3">
              <legend className="label">Empfänger</legend>
              <input className="input" aria-label={provider.genericName ? "Name deiner Krankenkasse" : "Anbieter"} placeholder={provider.genericName ? "Name deiner Krankenkasse, z. B. Helsana" : "Anbieter"} value={f.providerName} onChange={set("providerName")} required name="providerName" />
              <textarea className="input" rows={3} aria-label="Adresse des Anbieters" placeholder={"Adresse für Kündigungen (steht auf Rechnung oder Police)\nPostfach\nPLZ Ort"} value={f.providerAddress} onChange={set("providerAddress")} name="providerAddress" />
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label" htmlFor="pl-customer">Kundennummer</label><input id="pl-customer" className="input" value={f.customerNumber} onChange={set("customerNumber")} /></div>
              <div><label className="label" htmlFor="pl-contract">Vertrags-/Policennr.</label><input id="pl-contract" className="input" value={f.contractNumber} onChange={set("contractNumber")} /></div>
              <div><label className="label" htmlFor="pl-date">Kündigung per</label><input id="pl-date" type="date" className="input" value={terminationDate} onChange={set("terminationDate")} required /></div>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button className="btn" disabled={busy}>{busy ? "Wird erstellt …" : "Kündigungsbrief als PDF erstellen"}</button>
          </form>
        )}
      </section>
    </div>
  );
}
