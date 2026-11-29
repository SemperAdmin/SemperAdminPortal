"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import searchIndexData from "@/generated/search-index.json";
import type { IndexEntry } from "@/lib/search/score";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Callout } from "@/components/domain/callout";
import { AskPortalSetup } from "@/components/domain/ask-portal-setup";
import { useMounted } from "@/hooks/use-mounted";
import { chat, listModels, loopbackApiBase, DEFAULT_MODEL } from "@/lib/genai/client";
import { clearKey, getKey, setKey } from "@/lib/genai/keyring";
import { scanForSensitiveData } from "@/lib/genai/pii-scan";
import {
  buildMessages,
  retrieveSources,
  splitCitations,
  type Source,
} from "@/lib/genai/retrieve";

const INDEX = searchIndexData as IndexEntry[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface Answer {
  question: string;
  text: string;
  sources: Source[];
  requestId: string | null;
}

export function AskPortal() {
  const mounted = useMounted();
  if (!mounted) return null;
  if (loopbackApiBase() === null) return <AskPortalSetup />;
  return <AskForm />;
}

function AskForm() {
  const [keyInput, setKeyInput] = React.useState("");
  const [keySaved, setKeySaved] = React.useState(() => getKey() !== null);
  const [question, setQuestion] = React.useState("");
  const [model, setModel] = React.useState(DEFAULT_MODEL);
  const [models, setModels] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [answer, setAnswer] = React.useState<Answer | null>(null);
  const [confirmedQuestion, setConfirmedQuestion] = React.useState<string | null>(null);

  const saveKey = async () => {
    const k = keyInput.trim();
    if (!k) return;
    setKey(k);
    setKeyInput("");
    setKeySaved(true);
    setError("");
    const res = await listModels(k);
    if (res.ok) {
      setModels(res.models);
      const first = res.models[0];
      if (first && !res.models.includes(model)) setModel(first);
    } else {
      setError(res.error);
    }
  };

  const forgetKey = () => {
    clearKey();
    setKeySaved(false);
    setModels([]);
  };

  const ask = async () => {
    if (busy) return;
    const q = question.trim();
    const key = getKey();
    if (!q || !key) return;
    const scan = scanForSensitiveData(q);
    if (scan.blocked) {
      setConfirmedQuestion(null);
      setError(scan.message);
      return;
    }
    // A health term asks once. A second press on the same text sends it.
    if (scan.warn && confirmedQuestion !== q) {
      setConfirmedQuestion(q);
      setError(scan.message);
      return;
    }
    setConfirmedQuestion(null);
    setBusy(true);
    setError("");
    setAnswer(null);
    try {
      const sources = await retrieveSources(q, INDEX, { basePath: BASE_PATH });
      if (sources.length === 0) {
        setAnswer({ question: q, text: "That isn't covered in the Portal.", sources, requestId: null });
        return;
      }
      // One request, no retry: a completion bills STARK credits.
      const res = await chat({ apiKey: key, model, messages: buildMessages(q, sources) });
      if (res.ok) {
        setAnswer({ question: q, text: res.text, sources, requestId: res.requestId });
      } else {
        setError(res.error);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="ask-portal-form">
      <Callout variant="danger" title="Handling rule">
        GenAI.mil is authorized for CUI and PII, including names, SSNs and DoD ID numbers. Do not enter PHI (protected health information).
      </Callout>

      <section className="space-y-2" aria-labelledby="ask-key-title">
        <h2 id="ask-key-title" className="text-[17px] font-semibold">
          GenAI.mil key
        </h2>
        {keySaved ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-[var(--color-muted-foreground)]">
              Key held in this tab only. Re-enter it after a reload.
            </span>
            <Button variant="outline" size="sm" onClick={forgetKey}>
              Forget key
            </Button>
          </div>
        ) : (
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void saveKey();
            }}
          >
            <Input
              type="password"
              autoComplete="off"
              spellCheck={false}
              aria-label="GenAI.mil STARK key"
              placeholder="Paste your STARK key"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              className="max-w-md"
            />
            <Button type="submit" variant="outline" disabled={keyInput.trim().length === 0}>
              Use key
            </Button>
            <p className="w-full text-xs text-[var(--color-muted-foreground)]">
              The key stays in memory. It is never saved to the browser, so you re-enter it after a
              reload.
            </p>
          </form>
        )}
        {keySaved && (
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[var(--color-muted-foreground)]">Model</span>
            {models.length > 0 ? (
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="h-9 rounded-[var(--radius-button)] border border-[var(--color-border)] bg-[var(--color-background)] px-2 text-sm"
              >
                {models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            ) : (
              <Input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                aria-label="Model"
                className="h-9 max-w-xs font-mono text-xs"
              />
            )}
          </label>
        )}
      </section>

      <section className="space-y-2" aria-labelledby="ask-question-title">
        <h2 id="ask-question-title" className="text-[17px] font-semibold">
          Your question
        </h2>
        <Textarea
          aria-label="Your question"
          rows={4}
          value={question}
          maxLength={1000}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Example: How many days of leave do Reserve Marines earn on active duty orders?"
        />
        <Button onClick={() => void ask()} disabled={busy || !keySaved || question.trim().length === 0}>
          {busy ? "Asking..." : "Ask"}
        </Button>
        {!keySaved && (
          <p className="text-xs text-[var(--color-muted-foreground)]">Enter your key to ask.</p>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="flex gap-2 rounded-[var(--radius-md)] border border-[var(--color-status-stale)] p-3 text-sm"
        >
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p className="break-words">{error}</p>
        </div>
      )}

      {answer && (
        <section
          aria-labelledby="ask-answer-title"
          aria-live="polite"
          className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] p-5"
        >
          <h2 id="ask-answer-title" className="text-[17px] font-semibold">
            Answer
          </h2>
          <p className="whitespace-pre-wrap text-[15px] leading-[1.6]">
            {splitCitations(answer.text, answer.sources).map((part, i) =>
              part.kind === "text" ? (
                <React.Fragment key={i}>{part.text}</React.Fragment>
              ) : (
                <Link
                  key={i}
                  href={part.source.url + "/"}
                  className="font-mono text-[var(--color-primary)] underline underline-offset-2"
                  title={part.source.title}
                >
                  [{part.n}]
                </Link>
              )
            )}
          </p>
          <p className="text-xs text-[var(--color-muted-foreground)]">
            Generated from Portal pages. The Portal is not authoritative. Confirm against the cited
            policy before you act.
          </p>
          {answer.sources.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Sources used</h3>
              <ol className="space-y-1 text-sm">
                {answer.sources.map((s) => (
                  <li key={s.n}>
                    <span className="font-mono">[{s.n}]</span>{" "}
                    <Link href={s.url + "/"} className="underline underline-offset-2">
                      {s.title}
                    </Link>
                    <span className="text-[var(--color-muted-foreground)]">
                      {s.policy ? ` · ${s.policy}` : ""}
                      {s.lastVerified ? ` · verified ${s.lastVerified}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {answer.requestId && (
            <p className="font-mono text-[11px] text-[var(--color-muted-foreground)]">
              Request ID {answer.requestId}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
