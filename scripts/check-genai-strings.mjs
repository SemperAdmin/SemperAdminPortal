#!/usr/bin/env node
// GenAI build-output guard (POA&M 05).
//
// Scans every file under a build output directory, text and binary alike
// (read as latin1, so any byte sequence matches as written), for strings that
// mark GenAI client code or a loopback helper address. Exits 1 and prints
// file + string for each hit. Exits 0 on a clean tree. Plain Node, no deps.
//
// Usage: node scripts/check-genai-strings.mjs [dir]   (default: out)
//
// A deployed build runs with GENAI_ENABLED unset, so none of these strings
// belongs in it. No allow-list: fix the source of a hit instead.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const GENAI_GUARD_STRINGS = [
  "api.genai.mil",
  "127.0.0.1",
  "localhost:87",
  ":8443",
  ":8765",
  ":8766",
  ":8767",
  ":8768",
];

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile()) yield full;
  }
}

/** Every { file, string } hit under dir. */
export function scanDir(dir, strings = GENAI_GUARD_STRINGS) {
  const hits = [];
  for (const file of walk(dir)) {
    const text = fs.readFileSync(file).toString("latin1");
    for (const s of strings) {
      if (text.includes(s)) hits.push({ file, string: s });
    }
  }
  return hits;
}

function main() {
  const dir = path.resolve(process.argv[2] ?? "out");
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    console.error(
      `check-genai-strings: ${dir} is not a directory. Build first.`
    );
    process.exit(2);
  }
  const hits = scanDir(dir);
  if (hits.length > 0) {
    for (const h of hits) {
      console.error(
        `GENAI GUARD: ${path.relative(process.cwd(), h.file)}: ${h.string}`
      );
    }
    console.error(
      `check-genai-strings: ${hits.length} hit(s) in ${dir}. Build with GENAI_ENABLED unset and remove the source.`
    );
    process.exit(1);
  }
  console.log(`check-genai-strings: clean (${dir})`);
}

const invoked =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) main();
