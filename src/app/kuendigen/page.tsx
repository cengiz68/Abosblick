import type { Metadata } from "next";
import Link from "next/link";
import { PROVIDERS, describeTerms, PROVIDER_SOURCE } from "@/lib/providers";
import { CATEGORIES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Verträge kündigen in der Schweiz – Fristen & kostenlose Vorlagen | Vertragsfrist",
  description: "Kündigungsfristen, richtiger Kündigungsweg und kostenlose Kündigungsvorlagen für Swisscom, Sunrise, Salt, Fitness, SBB und Krankenkasse.",
};

const CHANNEL_DOT = { letter: "bg-emerald-500", check: "bg-amber-500", "no-letter": "bg-red-500" } as const;

export default function KuendigenIndex() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Verträge kündigen – Fristen & Vorlagen</h1>
        <p className="max-w-2xl text-slate-600">Wähle deinen Anbieter: Du siehst die übliche Kündigungsfrist, den richtigen Kündigungsweg und kannst den Kündigungsbrief kostenlos und ohne Anmeldung als PDF erstellen.</p>
      </header>
      {Object.entries(CATEGORIES).map(([cat, label]) => {
        const items = PROVIDERS.filter((p) => p.category === cat);
        if (!items.length) return null;
        return (
          <section key={cat} className="space-y-3">
            <h2 className="text-lg font-semibold">{label}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => {
                const t = describeTerms(p);
                return (
                  <Link key={p.key} href={`/kuendigen/${p.key}`} className="card block transition hover:border-emerald-400 hover:shadow">
                    <p className="font-semibold">{p.name} kündigen →</p>
                    <p className="text-sm text-slate-600">Frist: {t.notice}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><span className={`h-2 w-2 rounded-full ${CHANNEL_DOT[p.channel]}`} />{p.channel === "letter" ? "Brief möglich" : p.channel === "check" ? "Kündigungsweg prüfen" : "Kein Brief – anderer Weg"}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="text-xs text-slate-400">Quelle der Fristen: <a className="underline" href={PROVIDER_SOURCE.url} target="_blank" rel="noreferrer">{PROVIDER_SOURCE.label}</a>. Keine Rechtsberatung – massgebend sind dein Vertrag und die AGB.</p>
    </div>
  );
}
