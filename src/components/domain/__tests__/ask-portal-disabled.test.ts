/**
 * The default build swaps ask-portal for ask-portal-disabled (next.config.mjs,
 * GENAI_ENABLED off). The stand-in renders the POA&M 05 notice and nothing
 * else: no inputs, buttons, links, or helper addresses.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { AskPortal } from "@/components/domain/ask-portal-disabled";
import { GENAI_GUARD_STRINGS } from "../../../../scripts/check-genai-strings.mjs";

const html = renderToStaticMarkup(createElement(AskPortal));

describe("GunnyBot notice (GENAI_ENABLED off)", () => {
  it("shows the approved notice text verbatim", () => {
    expect(html).toContain("GunnyBot helper not yet available");
    expect(html).toContain(
      "GunnyBot explains your work using GenAI.mil through a small helper that runs on your own computer. The helper is not available for download until this app is approved for official use."
    );
    expect(html).toContain(
      "How it would work: the helper runs only on your computer, talks only to GenAI.mil, and keeps your key in memory only."
    );
  });

  it("renders no inputs, buttons, links, or forms", () => {
    expect(html).not.toMatch(/<(a|button|input|textarea|select|form)[\s>]/);
    expect(html).not.toContain("href=");
  });

  it("carries no guard string and imports nothing from the GenAI client", () => {
    for (const s of GENAI_GUARD_STRINGS) expect(html).not.toContain(s);
    const src = readFileSync(
      path.join(
        process.cwd(),
        "src",
        "components",
        "domain",
        "ask-portal-disabled.tsx"
      ),
      "utf8"
    );
    expect(src).not.toMatch(/from\s+["'][^"']*genai/);
    expect(src).not.toMatch(/^\s*import\s/m);
  });
});

describe("next.config.mjs GENAI_ENABLED gate", () => {
  const config = readFileSync(
    path.join(process.cwd(), "next.config.mjs"),
    "utf8"
  );

  it("turns on only for the literal value true", () => {
    expect(config).toContain('process.env.GENAI_ENABLED === "true"');
  });

  it("swaps ask-portal for the notice stub at build time", () => {
    expect(config).toContain("NormalModuleReplacementPlugin");
    expect(config).toContain("ask-portal-disabled.tsx");
  });
});
