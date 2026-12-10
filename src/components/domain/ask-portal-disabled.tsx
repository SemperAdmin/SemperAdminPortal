/**
 * Build-time stand-in for `@/components/domain/ask-portal`.
 *
 * next.config.mjs swaps every import of ask-portal for this file unless the
 * build runs with GENAI_ENABLED=true. The default build (every deployed
 * build) therefore ships no GenAI client code, no key handling, no helper
 * address and no download link. This component renders a notice only: no
 * inputs, buttons, links or actions.
 *
 * Keep this file free of imports from src/lib/genai and of any loopback
 * address or port. scripts/check-genai-strings.mjs fails the build output
 * when one appears.
 */
export function AskPortal() {
  return <GunnyBotNotice />;
}

export function GunnyBotNotice() {
  return (
    <section
      aria-labelledby="gunnybot-notice-title"
      data-testid="gunnybot-notice"
      className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-1)] p-5 text-sm"
    >
      <h2 id="gunnybot-notice-title" className="text-[22px] font-bold">
        GunnyBot helper not yet available
      </h2>
      <p>
        GunnyBot explains your work using GenAI.mil through a small helper that
        runs on your own computer. The helper is not available for download
        until this app is approved for official use.
      </p>
      <p className="text-[var(--color-muted-foreground)]">
        How it would work: the helper runs only on your computer, talks only to
        GenAI.mil, and keeps your key in memory only.
      </p>
    </section>
  );
}
