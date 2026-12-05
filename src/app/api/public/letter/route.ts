import { NextResponse } from "next/server";
import { parsePublicLetter } from "@/lib/publicLetter";
import { buildCancellationPdf } from "@/lib/pdf/cancellation";
import { createRateLimiter } from "@/lib/rateLimit";

const allow = createRateLimiter(30, 60 * 60 * 1000); // 30 PDFs pro Stunde und IP

/** Öffentlicher Brief-Generator: erzeugt das PDF direkt, speichert nichts. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  if (!allow(ip)) return NextResponse.json({ error: "Zu viele Anfragen. Bitte später nochmals versuchen." }, { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
  const r = parsePublicLetter(body);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });

  const pdf = await buildCancellationPdf(r.letter);
  const filename = `Kuendigung_${r.letter.providerName.replace(/[^\w-]+/g, "_")}.pdf`;
  return new NextResponse(Buffer.from(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" },
  });
}
