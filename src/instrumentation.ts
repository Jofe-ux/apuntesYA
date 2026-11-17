// Se ejecuta una vez cuando el servidor arranca (también en cada arranque en frío de un hosting serverless).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureAdmin } = await import("./lib/bootstrap");
    await ensureAdmin();
  }
}
