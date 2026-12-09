import type { Metadata } from "next";
import { AskPortal } from "@/components/domain/ask-portal";
import { PageHeader } from "@/components/domain/page-header";
import { StatusPill } from "@/components/ui/status-pill";

export const metadata: Metadata = {
  title: "Ask GunnyBot",
  description:
    "Ask a question and get an answer built only from Portal pages, with citations. Uses GenAI.mil through a local helper that is not yet available.",
};

export default function AskPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Reference"
        tags={<StatusPill status="info" label="GenAI.mil" />}
        title="ASK THE PORTAL"
        summary="Get an answer drawn only from Portal pages, with each claim cited. If the Portal does not cover your question, you get that answer instead."
      />
      <AskPortal />
    </div>
  );
}
