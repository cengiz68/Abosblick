import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROVIDERS, findProvider, describeTerms, PROVIDER_SOURCE } from "@/lib/providers";
import { ChannelNotice } from "@/components/ChannelNotice";
import { PublicLetterForm } from "@/components/PublicLetterForm";

export const dynamicParams = false;
export function generateStaticParams() {
  return PROVIDERS.map((p) => ({ key: p.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const p = findProvider((await params).key);
  if (!p) return {};
  const t = describeTerms(p);
  return {
    title: `${p.name} kündigen – Frist, Kündigungsweg & kostenlose Vorlage | Vertragsfrist`,
    description: `${p.name} kündigen: Frist ${t.notice}. Fristrechner und kostenloser Kündigungsbrief als PDF – ohne Anmeldung.`,
    alternates: { canonical: `/kuendigen/${p.key}` },
  };
}

export default async function ProviderPage({ params }: { params: Promise<{ key: string }> }) {
  const p = findProvider((await params).key);
  if (!p) notFound();
  const t = describeTerms(p);
  const faq = [
    { q: `Bis wann muss ich ${p.name} kündigen?`, a: `Üblich ist eine Frist von ${t.notice}. Die Kündigung muss innerhalb der Frist beim Anbieter eintreffen – der Poststempel zählt nicht. Mit dem Fristrechner oben siehst du dein genaues Datum.` },
    { q: `Kann ich ${p.name} per Brief kündigen?`, a: p.channelNote },
    { q: "Ist die Kündigungsvorlage kostenlos?", a: "Ja. Du kannst den Kündigungsbrief ohne Anmeldung kostenlos als PDF erstellen. Deine Angaben werden nur dafür verwendet und nicht gespeichert." },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <div className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="text-sm text-slate-500"><Link href="/kuendigen" className="underline">Kündigen</Link> › {p.name}</nav>
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">{p.name} kündigen</h1>
        <p className="text-slate-600">Frist berechnen, richtigen Kündigungsweg kennen und den Kündigungsbrief kostenlos als PDF erstellen – ohne Anmeldung.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <PublicLetterForm provider={{ key: p.key, name: p.name, genericName: p.genericName, defaults: p.defaults, channel: p.channel }} />
        <aside className="space-y-4 lg:order-none">
          <div className="card space-y-2 text-sm">
            <h2 className="font-semibold">Das Wichtigste</h2>
            <dl className="space-y-2">
              <div><dt className="text-slate-500">Kündigungsfrist</dt><dd className="font-medium">{t.notice}</dd></div>
              <div><dt className="text-slate-500">Mindestlaufzeit</dt><dd className="font-medium">{t.minTerm}</dd></div>
              <div><dt className="text-slate-500">Danach</dt><dd className="font-medium">{t.renewal}</dd></div>
            </dl>
          </div>
          <ChannelNotice provider={p} />
          <ul className="card list-disc space-y-1 pl-8 text-sm text-slate-700">{p.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
        </aside>
      </div>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Häufige Fragen</h2>
        {faq.map((f) => (
          <details key={f.q} className="rounded-lg border border-slate-200 p-3">
            <summary className="cursor-pointer font-medium">{f.q}</summary>
            <p className="mt-2 text-sm text-slate-600">{f.a}</p>
          </details>
        ))}
      </section>

      <p className="text-xs text-slate-400">Quelle: <a className="underline" href={PROVIDER_SOURCE.url} target="_blank" rel="noreferrer">{PROVIDER_SOURCE.label}</a>. Angaben ohne Gewähr, keine Rechtsberatung – massgebend sind dein Vertrag, die AGB und allfällige Änderungsmitteilungen.</p>
    </div>
  );
}
