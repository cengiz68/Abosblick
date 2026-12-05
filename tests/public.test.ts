import { describe, it, expect } from "vitest";
import { parsePublicLetter } from "@/lib/publicLetter";
import { createRateLimiter } from "@/lib/rateLimit";
import { valuesFromProvider, EMPTY_CONTRACT } from "@/lib/contractForm";
import { safeNext } from "@/lib/safeNext";
import sitemap from "@/app/sitemap";
import { PROVIDERS } from "@/lib/providers";

const valid = {
  senderName: "Anna Muster", senderStreet: "Bahnhofstrasse 1", senderZip: "8001", senderCity: "Zürich",
  providerName: "Swisscom", providerAddress: "Postfach\n3050 Bern", customerNumber: "", contractNumber: "V-1",
  terminationDate: "2027-03-31", providerKey: "swisscom",
};
const today = new Date("2026-12-05T00:00:00");

describe("parsePublicLetter", () => {
  it("akzeptiert gültige Eingaben und setzt Briefart", () => {
    const r = parsePublicLetter(valid, today);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.letter.senderZipCity).toBe("8001 Zürich");
      expect(r.letter.place).toBe("Zürich");
      expect(r.letter.kind).toBe("default");
      expect(r.letter.customerNumber).toBeNull();
    }
    const kvg = parsePublicLetter({ ...valid, providerKey: "kvg", providerName: "Helsana" }, today);
    expect(kvg.ok && kvg.letter.kind).toBe("kvg");
  });
  it("lehnt fehlende/zu lange Felder und unsinnige Daten ab", () => {
    expect(parsePublicLetter({ ...valid, senderName: "" }, today).ok).toBe(false);
    expect(parsePublicLetter({ ...valid, providerAddress: "x".repeat(400) }, today).ok).toBe(false);
    expect(parsePublicLetter({ ...valid, providerAddress: "a\nb\nc\nd\ne\nf\ng" }, today).ok).toBe(false);
    expect(parsePublicLetter({ ...valid, terminationDate: "2040-01-01" }, today).ok).toBe(false);
    expect(parsePublicLetter({ ...valid, terminationDate: "31.03.2027" }, today).ok).toBe(false);
    expect(parsePublicLetter({ ...valid, providerKey: "gibtsnicht" }, today).ok).toBe(true); // unbekannt → Standardbrief
  });
});

describe("Rate-Limit", () => {
  it("blockt nach Limit, gibt nach Ablauf frei", () => {
    const rl = createRateLimiter(2, 1000);
    expect(rl("ip", 0)).toBe(true);
    expect(rl("ip", 10)).toBe(true);
    expect(rl("ip", 20)).toBe(false);
    expect(rl("other", 20)).toBe(true);
    expect(rl("ip", 1500)).toBe(true);
  });
});

describe("valuesFromProvider", () => {
  it("Grundversicherung: Start 1.1., Monatsende, Name leer", () => {
    const v = valuesFromProvider("kvg", new Date("2026-12-05T00:00:00"));
    expect(v.startDate).toBe("2026-01-01");
    expect(v.endOfMonth).toBe(true);
    expect(v.provider).toBe("");
    expect(v.providerKey).toBe("kvg");
  });
  it("Swisscom: Name gesetzt; unbekannt → leeres Formular", () => {
    expect(valuesFromProvider("swisscom").provider).toBe("Swisscom");
    expect(valuesFromProvider("nix")).toEqual(EMPTY_CONTRACT);
  });
});

describe("safeNext", () => {
  it("erlaubt nur interne Pfade", () => {
    expect(safeNext("/contracts/new?provider=kvg")).toBe("/contracts/new?provider=kvg");
    expect(safeNext("https://evil.example")).toBe("/dashboard");
    expect(safeNext("//evil.example")).toBe("/dashboard");
    expect(safeNext("/\\evil.example")).toBe("/dashboard");
    expect(safeNext(null)).toBe("/dashboard");
  });
});

describe("sitemap", () => {
  it("enthält alle Anbieterseiten", () => {
    const urls = sitemap().map((e) => e.url);
    for (const p of PROVIDERS) expect(urls.some((u) => u.endsWith(`/kuendigen/${p.key}`))).toBe(true);
  });
});
