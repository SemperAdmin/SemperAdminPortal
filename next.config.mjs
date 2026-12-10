import fs from "node:fs";
import path from "node:path";

// Fail fast with a clear message when content:sync has not been run.
// Static imports of src/generated/*.json will crash with an opaque
// "Cannot find module" error if these files are absent.
const GENERATED_DIR = path.join(process.cwd(), "src", "generated");
const REQUIRED_GENERATED = ["citations.json"];
for (const file of REQUIRED_GENERATED) {
  if (!fs.existsSync(path.join(GENERATED_DIR, file))) {
    throw new Error(
      `[semper-admin] Missing src/generated/${file}.\n` +
      `Run "npm run content:sync" before starting the dev server or building.\n` +
      `(This file is gitignored and must be generated locally.)`
    );
  }
}

/** @type {import('next').NextConfig} */
// Deploy target switch.
// Default build targets GitHub Pages and serves under /SemperAdminPortal.
// Setting DEPLOY_TARGET=cloudgov serves at the host root for Cloud.gov.
const IS_CLOUD_GOV = process.env.DEPLOY_TARGET === "cloudgov";
const BASE_PATH = IS_CLOUD_GOV ? "" : "/SemperAdminPortal";

// GenAI build flag (POA&M 05). Off unless the build runs with the literal
// GENAI_ENABLED=true. Off, every import of the Ask GunnyBot client
// (src/components/domain/ask-portal.tsx) resolves to a notice-only stub at
// build time, so the export carries no GenAI client code, key handling,
// helper address or download link. Every deployed build runs with it off.
// scripts/check-genai-strings.mjs proves the output in CI.
const GENAI_ENABLED = process.env.GENAI_ENABLED === "true";
const ASK_PORTAL_STUB = path.join(
  process.cwd(),
  "src",
  "components",
  "domain",
  "ask-portal-disabled.tsx"
);

const nextConfig = {
  output: "export",
  ...(BASE_PATH ? { basePath: BASE_PATH, assetPrefix: BASE_PATH } : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: BASE_PATH,
  },
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  // gray-matter 2.x hard-depends on coffee-script 1.x, whose bin/coffee does a
  // dynamic require Turbopack cannot resolve. Keeping gray-matter external stops
  // the bundler from tracing into it. Remove this line once gray-matter moves to
  // 4.x, which dropped the coffee-script dependency.
  serverExternalPackages: ["gray-matter"],
  // `next dev` runs Turbopack, which ignores the webpack hook below. The same
  // swap there keeps dev matching the production build.
  ...(GENAI_ENABLED
    ? {}
    : {
        turbopack: {
          resolveAlias: {
            "@/components/domain/ask-portal":
              "./src/components/domain/ask-portal-disabled.tsx",
          },
        },
      }),
  webpack: (config, { webpack }) => {
    if (!GENAI_ENABLED) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /^@\/components\/domain\/ask-portal$/,
          ASK_PORTAL_STUB
        )
      );
    }
    return config;
  },
};

export default nextConfig;
