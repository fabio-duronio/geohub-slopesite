// Esegue tutta la suite di SlopeSite in sequenza e si ferma al primo errore. Uso: node test/esegui.mjs
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const radice = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const NODE = ["forme-chiuse", "pubblicati", "norme", "verifica"], PYTHON = ["verifica_motore.py"];
for (const [cmd, f] of [...NODE.map((t) => ["node", `test/${t}.test.mjs`]), ["node", "test/validazione/esegui.mjs"], ...PYTHON.map((t) => ["python3", `test/${t}`])]) {
  const r = spawnSync(cmd, [f], { cwd: radice, stdio: "inherit" });
  if (r.status !== 0) { console.error(`FALLITO: ${cmd} ${f}`); process.exit(1); }
}
console.log(`ok suite: ${NODE.length} gruppi di test in Node.js, validazione dei calcoli, ${PYTHON.length} ricalcolo in Python`);
