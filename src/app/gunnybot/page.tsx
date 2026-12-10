import type { Metadata } from "next";
// Builds without GENAI_ENABLED=true swap this import for
// ask-portal-disabled.tsx (next.config.mjs), so the page shows a notice only.
import { AskPortal } from "@/components/domain/ask-portal";
import { PageHeader } from "@/components/domain/page-header";
import { StatusPill } from "@/components/ui/status-pill";

export const metadata: Metadata = {
  title: "Ask GunnyBot",
  description:
    "Planned capability. Ask GunnyBot is not available until this app is approved for official use.",
};

export default function AskPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Reference"
        tags={<StatusPill status="info" label="GenAI.mil" />}
        title="ASK THE PORTAL"
        summary="Planned capability. Ask GunnyBot stays off in this build until the app is approved for official use."
      />
      <AskPortal />
    </div>
  );
}
