// Genera los íconos de la app instalable (PWA). Uso: node scripts/make-icons.mjs
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";

for (const n of [192, 512]) {
  const c = createCanvas(n, n);
  const x = c.getContext("2d");
  x.fillStyle = "#2c58e8";
  x.fillRect(0, 0, n, n);
  x.fillStyle = "#ffffff";
  x.font = `bold ${Math.round(n * 0.58)}px sans-serif`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("A", n / 2, n * 0.54);
  writeFileSync(`public/icon-${n}.png`, c.toBuffer("image/png"));
}
