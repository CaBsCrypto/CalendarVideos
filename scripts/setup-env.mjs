// Carga una o varias env vars en Vercel (Production) y redeploya.
// Uso: node scripts/setup-env.mjs CLAVE1=valor1 "CLAVE2=valor2"
// Ej:  node scripts/setup-env.mjs OPENROUTER_API_KEY=sk-or-v1-... PRIVY_APP_ID=cm-...
// Las VITE_* requieren redeploy (se incrustan en el bundle) -> se hace aquí mismo.
// Los valores nunca se guardan en disco.

import { spawnSync } from "child_process";

const IS_WIN = process.platform === "win32";

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Uso: node scripts/setup-env.mjs CLAVE1=valor1 CLAVE2=valor2");
  process.exit(1);
}

const pairs = args.map((a) => {
  const idx = a.indexOf("=");
  if (idx <= 0) throw new Error(`Formato inválido: ${a} (esperado CLAVE=valor)`);
  return { key: a.slice(0, idx), value: a.slice(idx + 1) };
});

function runVercel(cmdArgs, input) {
  return spawnSync("npx", ["--no-install", "vercel", ...cmdArgs], {
    encoding: "utf8",
    shell: IS_WIN,
    ...(input !== undefined ? { input } : {}),
  });
}

function vercel(cmdArgs) {
  const r = runVercel(cmdArgs);
  if (r.status !== 0) {
    console.error((r.stderr || r.stdout || "").trim().split("\n").slice(-3).join("\n"));
    process.exit(r.status ?? 1);
  }
  return r.stdout;
}

for (const { key, value } of pairs) {
  console.log(`→ Configurando ${key} (Production)...`);
  const r = runVercel(["env", "add", key, "production", "--force"], value + "\n");
  if (r.status !== 0) {
    console.error(`  FAIL ${key}: ${(r.stdout + r.stderr).trim()}`);
    process.exit(r.status ?? 1);
  } else {
    console.log(`  ${key}: ✓`);
  }
}

console.log("\n→ Redeployando producción para aplicar...");
vercel(["--prod", "--yes"]);
console.log("✓ Env vars cargadas y producción redeployada.");
console.log("\nSiguiente paso: node scripts/smoke.mjs para verificar.");