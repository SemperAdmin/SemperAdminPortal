"use client";

import * as React from "react";
import { Copy, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  HELPER_DOWNLOAD_ENABLED,
  HOST_DEFAULT_ORIGIN,
  HOST_LAUNCHER_NAME,
  HOST_LAUNCH_COMMAND,
  HOST_SCRIPT_NAME,
  HOST_SCRIPT_PUBLIC_URL,
  hostDownloadHref,
  hostScriptHref,
} from "@/lib/genai/local-host";

/**
 * Setup steps for the local helper, shown while the page is not served from
 * loopback. GenAI.mil refuses browser calls, so Ask GunnyBot runs from a
 * small helper on the user's own computer.
 */
export function AskPortalSetup({
  downloadEnabled = HELPER_DOWNLOAD_ENABLED,
}: {
  downloadEnabled?: boolean;
}) {
  if (!downloadEnabled) return <HelperUnavailable />;
  return <HelperSetup />;
}

/** Shown while the helper is not approved for download. No links, no run steps. */
function HelperUnavailable() {
  return (
    <section
      aria-labelledby="ask-setup-title"
      data-testid="ask-portal-unavailable"
      className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-1)] p-5 text-sm"
    >
      <h2 id="ask-setup-title" className="text-[22px] font-bold">
        Ask GunnyBot is not available yet
      </h2>
      <p className="text-[var(--color-muted-foreground)]">
        GunnyBot answers questions using GenAI.mil through a small helper that runs on your own
        computer. The helper is not available for download until this app is approved for official
        use.
      </p>
      <p className="text-[var(--color-muted-foreground)]">
        How it would work: the helper runs only on your computer and listens only on the local
        loopback address (127.0.0.1). It talks to GenAI.mil and nothing else. Your key is kept in
        memory, never saved, and you enter it again after a reload.
      </p>
    </section>
  );
}

function HelperSetup() {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(HOST_LAUNCH_COMMAND);
      setCopied(true);
    } catch {
      // Clipboard refused. The command sits in a selectable box instead.
    }
  };

  return (
    <section
      aria-labelledby="ask-setup-title"
      data-testid="ask-portal-setup"
      className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-1)] p-5 text-sm"
    >
      <h2 id="ask-setup-title" className="text-[22px] font-bold">
        Set up Ask GunnyBot on this computer
      </h2>
      <p className="text-[var(--color-muted-foreground)]">
        GenAI.mil only answers through a small helper running on your own computer. You set it up
        once. It needs Python 3.9 or later, and Anaconda counts. Check with your command before you
        run it.
      </p>
      <ol className="list-decimal space-y-5 pl-5 text-[var(--color-muted-foreground)]">
        <li className="space-y-2">
          <p>Download the helper and save it in your Downloads folder.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <a href={hostScriptHref()} download={HOST_SCRIPT_NAME}>
                <Download aria-hidden="true" /> Download {HOST_SCRIPT_NAME}
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={HOST_SCRIPT_PUBLIC_URL} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" /> Open {HOST_SCRIPT_NAME} in a new tab
              </a>
            </Button>
          </div>
          <p className="text-xs">
            If the browser says the file is not commonly downloaded, choose Keep. If the download
            does not start, use Open in a new tab, press Ctrl+S, and save it as{" "}
            <span className="font-mono">{HOST_SCRIPT_NAME}</span> in Downloads.
          </p>
        </li>
        <li className="space-y-2">
          <p>
            Download the starter, save it in the same folder, and double-click it. It finds Python,
            Anaconda included, and starts the helper.
          </p>
          <Button asChild variant="outline" size="sm">
            <a href={hostDownloadHref(HOST_LAUNCHER_NAME)} download={HOST_LAUNCHER_NAME}>
              <Download aria-hidden="true" /> Download {HOST_LAUNCHER_NAME}
            </a>
          </Button>
          <p className="text-xs">
            If Windows says it protected your PC, choose More info, then Run anyway.
          </p>
          <details className="pt-1">
            <summary className="cursor-pointer text-xs font-semibold">
              Advanced: start it from PowerShell instead
            </summary>
            <div className="space-y-2 pt-2">
              <p className="text-xs">
                Open PowerShell from the Start menu, paste this command, and press Enter.
              </p>
              <pre
                aria-label="PowerShell command"
                className="select-all whitespace-pre-wrap break-all rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-background)] p-2 font-mono text-[11px] text-[var(--color-foreground)]"
              >
                {HOST_LAUNCH_COMMAND}
              </pre>
              <Button variant="outline" size="sm" onClick={copy}>
                <Copy aria-hidden="true" /> {copied ? "Copied" : "Copy command"}
              </Button>
              <p className="text-xs">
                Saved the file somewhere else? Change the path at the end of the command.
              </p>
            </div>
          </details>
        </li>
        <li>
          A new tab opens at <span className="font-mono">{HOST_DEFAULT_ORIGIN}</span>. Use the
          Portal in that tab, and open Ask GunnyBot there.
        </li>
        <li>Keep the helper window open while you use it. Closing the window stops the helper.</li>
      </ol>
      <p className="text-xs text-[var(--color-muted-foreground)]">
        The browser keeps your role, terms and checklist progress separately for each address.
        What you saved in this tab does not appear in the {HOST_DEFAULT_ORIGIN} tab. If GenAI.mil
        says your key is locked, open the unlock link it gives and sign in with your CAC.
      </p>
    </section>
  );
}
