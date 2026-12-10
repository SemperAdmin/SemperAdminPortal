import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { GENAI_GUARD_STRINGS, scanDir } from "../check-genai-strings.mjs";

const SCRIPT = path.join(process.cwd(), "scripts", "check-genai-strings.mjs");
const temps: string[] = [];

function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "genai-guard-"));
  temps.push(dir);
  fs.mkdirSync(path.join(dir, "_next", "static"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "index.html"),
    "<html><body>clean page</body></html>"
  );
  fs.writeFileSync(
    path.join(dir, "_next", "static", "app.js"),
    "console.log('clean');"
  );
  return dir;
}

function run(dir: string) {
  return spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });
}

afterEach(() => {
  while (temps.length)
    fs.rmSync(temps.pop()!, { recursive: true, force: true });
});

describe("check-genai-strings", () => {
  it("passes on a clean directory", () => {
    const res = run(tempDir());
    expect(res.status).toBe(0);
    expect(res.stdout).toContain("clean");
  });

  it("fails with file and string when a planted file carries a guard string", () => {
    const dir = tempDir();
    fs.writeFileSync(
      path.join(dir, "_next", "static", "chunk.js"),
      'fetch("https://api.genai.mil/v1/chat")'
    );
    const res = run(dir);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("chunk.js");
    expect(res.stderr).toContain("api.genai.mil");
  });

  it("catches every guard string, in binary files too", () => {
    for (const s of GENAI_GUARD_STRINGS) {
      const dir = tempDir();
      const bytes = Buffer.concat([
        Buffer.from([0x00, 0xff, 0x10]),
        Buffer.from(`http://host${s}/x`, "latin1"),
        Buffer.from([0x00]),
      ]);
      fs.writeFileSync(path.join(dir, "blob.wasm"), bytes);
      const hits = scanDir(dir);
      expect(
        hits.map((h) => h.string),
        s
      ).toContain(s);
      expect(run(dir).status, s).toBe(1);
    }
  });
});
