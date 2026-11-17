const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Layout = {
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
  footer?: string;
};

/** Correo HTML simple (estilos en línea, compatible con Gmail/Outlook) + versión de texto. */
export function renderMail({ heading, paragraphs, cta, footer }: Layout) {
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#f5f6fb;font-family:Arial,Helvetica,sans-serif;color:#0f1730">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e1e5f0;border-radius:12px">
<tr><td style="padding:20px 28px 0;font-size:18px;font-weight:700;color:#2c58e8">Apuntes<span style="color:#0f1730">YA</span></td></tr>
<tr><td style="padding:16px 28px 0;font-size:20px;font-weight:700">${esc(heading)}</td></tr>
<tr><td style="padding:8px 28px 0;font-size:15px;line-height:1.6;color:#48526f">${paragraphs.map((p) => `<p style="margin:0 0 12px">${esc(p)}</p>`).join("")}</td></tr>
${cta ? `<tr><td style="padding:8px 28px 4px"><a href="${esc(cta.url)}" style="display:inline-block;background:#2c58e8;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:8px">${esc(cta.label)}</a></td></tr>
<tr><td style="padding:8px 28px 0;font-size:12px;color:#626d8a;word-break:break-all">Si el botón no funciona, copia este enlace: ${esc(cta.url)}</td></tr>` : ""}
<tr><td style="padding:20px 28px 24px;font-size:12px;line-height:1.5;color:#626d8a">${footer ? esc(footer) + "<br>" : ""}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [heading, "", ...paragraphs, ...(cta ? ["", `${cta.label}: ${cta.url}`] : []), ...(footer ? ["", footer] : [])].join("\n");
  return { html, text };
}
