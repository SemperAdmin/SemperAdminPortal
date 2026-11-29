import type { Metadata } from "next";
import Link from "next/link";

// Ask GunnyBot moved to /gunnybot/. A static export emits no HTTP redirects,
// so GitHub Pages gets this stub with a meta refresh. Cloud.gov redirects at
// nginx (deploy/legacy-redirects.json) and drops this page from its export.
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "Ask GunnyBot has moved",
  robots: { index: false, follow: true },
};

export default function AskMovedPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <meta httpEquiv="refresh" content={`0;url=${BASE_PATH}/gunnybot/`} />
      <h1 className="text-[28px] font-bold">Ask GunnyBot has moved</h1>
      <p>
        You are being sent to the new page. If nothing happens, open{" "}
        <Link href="/gunnybot/" className="underline">
          Ask GunnyBot
        </Link>
        .
      </p>
    </div>
  );
}
