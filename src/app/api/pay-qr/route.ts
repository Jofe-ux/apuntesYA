import { getSettings } from "@/lib/settings";
import { readStored } from "@/lib/storage";

const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

// QR de cobro de la plataforma (público: se muestra a quien va a comprar)
export async function GET() {
  const { paymentQr } = await getSettings();
  if (!paymentQr) return new Response("Sin QR configurado", { status: 404 });
  const ext = paymentQr.slice(paymentQr.lastIndexOf(".")).toLowerCase();
  try {
    return new Response(new Uint8Array(await readStored(paymentQr)), {
      headers: { "Content-Type": TYPES[ext] ?? "image/png", "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" },
    });
  } catch {
    return new Response("Sin QR", { status: 404 });
  }
}
