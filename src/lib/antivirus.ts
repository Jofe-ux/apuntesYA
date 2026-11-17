import "server-only";
import net from "net";

/**
 * Antivirus opcional con ClamAV (clamd). Si CLAMAV_HOST no está definido, no hace nada.
 * Con ClamAV configurado, un archivo que no se pueda verificar se rechaza (falla cerrado).
 *   Docker: docker run -d -p 3310:3310 clamav/clamav     →  CLAMAV_HOST=127.0.0.1
 */
export const antivirusEnabled = () => !!process.env.CLAMAV_HOST;

/** null = limpio; texto = motivo de rechazo. */
export async function scanBuffer(data: Buffer): Promise<string | null> {
  if (!antivirusEnabled()) return null;
  const host = process.env.CLAMAV_HOST!;
  const port = Number(process.env.CLAMAV_PORT ?? 3310);
  return new Promise((resolve) => {
    const sock = net.connect({ host, port });
    let out = "";
    const done = (r: string | null) => { sock.destroy(); resolve(r); };
    sock.setTimeout(30_000, () => done("No se pudo verificar el archivo con el antivirus (tiempo agotado). Inténtalo de nuevo."));
    sock.on("error", () => done("El antivirus no está disponible ahora. Inténtalo más tarde."));
    sock.on("data", (d) => (out += d.toString()));
    sock.on("end", () => {
      if (/FOUND/.test(out)) done("El antivirus detectó un archivo peligroso. No se puede subir.");
      else if (/OK\s*$/.test(out.trim())) done(null);
      else done("No se pudo verificar el archivo con el antivirus. Inténtalo de nuevo.");
    });
    // Protocolo INSTREAM de clamd: zINSTREAM\0, bloques [longitud 4 bytes][datos], terminador de longitud 0
    sock.write("zINSTREAM\0");
    for (let i = 0; i < data.length; i += 64 * 1024) {
      const chunk = data.subarray(i, i + 64 * 1024);
      const len = Buffer.alloc(4);
      len.writeUInt32BE(chunk.length);
      sock.write(len);
      sock.write(chunk);
    }
    sock.write(Buffer.alloc(4));
  });
}
