import { isLoopback } from "./local-host";

/**
 * GenAI.mil chat adapter. OpenAI-compatible, Bearer auth, non-streaming.
 *
 * api.genai.mil refuses every browser client (no CORS), so the only base URL
 * this module uses is the local helper's own origin plus /api, and only when
 * the page itself is served from loopback. Anywhere else it refuses, because
 * a remote proxy would receive the key and the question. Nothing here
 * retries: a completion bills STARK credits.
 */

/** The model SemperScribe defaults to for GenAI.mil (standard lane). */
export const DEFAULT_MODEL = "gemini-3.8-flash-withtools";

/**
 * Free assist-lane models discard every system message, which would drop the
 * answer-only-from-excerpts rules. Refused here and hidden from the picker.
 */
export const ASSIST_LANE_MODEL_IDS: readonly string[] = [
  "gemini-3.8-flash",
  "gemini-4-argon",
  "gemini-4-carbon",
  "gemini-4-hydrogen",
  "gemini-4-neon",
];

export const STARK_USER_UI = "https://genai.mil/stark/user-ui";
const UNLOCK_PREFIX = "https://genai.mil/stark/";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type ChatResult =
  | { ok: true; text: string; requestId: string | null }
  | { ok: false; error: string };

export type ModelsResult =
  | { ok: true; models: string[] }
  | { ok: false; error: string };

/** `${origin}/api` when the page is on loopback, otherwise null. */
export function loopbackApiBase(): string | null {
  if (typeof window === "undefined") return null;
  let origin: URL;
  try {
    origin = new URL(window.location.origin);
  } catch {
    return null;
  }
  if (origin.protocol !== "http:" && origin.protocol !== "https:") return null;
  return isLoopback(origin.hostname) ? origin.origin + "/api" : null;
}

const NOT_LOCAL =
  "Blocked. This page is not running from the local helper, and the Portal never sends your key or question to a remote address. Open Ask GunnyBot from the helper's http://127.0.0.1 address.";

function redact(text: string, key: string): string {
  return key.length === 0 ? text : text.split(key).join("[redacted-key]");
}

/** Cut on characters, never inside a surrogate pair. */
function truncate(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length > max ? chars.slice(0, max).join("") + "..." : text;
}

/** An unlock link is shown only when it stays on genai.mil/stark with no fragment. */
export function trustedUnlockUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  if (!value.startsWith(UNLOCK_PREFIX) || value.includes("#")) return "";
  let u: URL;
  try {
    u = new URL(value);
  } catch {
    return "";
  }
  if (
    u.protocol !== "https:" ||
    u.hostname !== "genai.mil" ||
    u.port !== "" ||
    u.username !== "" ||
    u.password !== "" ||
    !u.pathname.startsWith("/stark/")
  ) {
    return "";
  }
  return value;
}

function describe401(error: unknown): string {
  const err =
    typeof error === "object" && error !== null
      ? (error as { message?: unknown; unlock_url?: unknown })
      : {};
  const msg = typeof err.message === "string" ? truncate(err.message, 200) : "";
  const unlock = trustedUnlockUrl(err.unlock_url);
  if (unlock) {
    return (
      "GenAI.mil locked this key" +
      (msg ? ` (${msg})` : "") +
      ". Open this link, sign in with your CAC to unlock the key, then try again: " +
      unlock
    );
  }
  return (
    "GenAI.mil refused the key with 401" +
    (msg ? `: ${msg}` : "") +
    `. STARK keys expire and can be locked. Check, unlock or reissue the key at ${STARK_USER_UI}, then enter it again.`
  );
}

/** Turn a non-2xx response into text for the user. Host text shows verbatim. */
export function describeHttpError(
  status: number,
  body: string,
  requestId: string | null,
  key: string
): string {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(redact(body, key));
  } catch {
    // Not JSON. The status label below carries the message.
  }
  const error =
    typeof parsed === "object" && parsed !== null
      ? (parsed as { error?: unknown }).error
      : undefined;
  let text: string;
  if (typeof error === "string" && error.length > 0) {
    // The host's own {"error": "<cause and fix>"}. Shown as written.
    text = truncate(error, 800);
  } else if (status === 401) {
    text = describe401(error);
  } else if (typeof error === "object" && error !== null) {
    const m = (error as { message?: unknown }).message;
    text =
      `GenAI.mil returned HTTP ${status}` +
      (typeof m === "string" && m ? `: ${truncate(m, 300)}` : ".");
  } else {
    text = `Request failed (HTTP ${status}).`;
  }
  if (requestId && !text.includes(requestId)) {
    text += ` Quote request ID ${requestId} on a STARK support ticket.`;
  }
  return text;
}

function authHeaders(key: string): Record<string, string> {
  return { authorization: "Bearer " + key };
}

function networkMessage(err: unknown, key: string): string {
  const raw =
    typeof err === "object" &&
    err !== null &&
    typeof (err as { message?: unknown }).message === "string"
      ? (err as { message: string }).message
      : String(err);
  return (
    "Could not reach the local helper. Check that its window is still open. (" +
    truncate(redact(raw, key), 200) +
    ")"
  );
}

export async function chat(params: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  maxTokens?: number;
  signal?: AbortSignal;
}): Promise<ChatResult> {
  const base = loopbackApiBase();
  if (base === null) return { ok: false, error: NOT_LOCAL };
  if (
    ASSIST_LANE_MODEL_IDS.includes(params.model.trim()) &&
    params.messages.some((m) => m.role === "system")
  ) {
    return {
      ok: false,
      error: `Blocked. ${params.model} is a free assist-lane model and it discards the instructions that keep answers inside the Portal. Pick a -withtools model, for example ${DEFAULT_MODEL}.`,
    };
  }
  let res: Response;
  try {
    // One attempt only. A completion bills credits, so there is no retry.
    res = await fetch(base + "/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeaders(params.apiKey) },
      body: JSON.stringify({
        model: params.model,
        messages: params.messages,
        stream: false,
        max_tokens: params.maxTokens ?? 1500,
      }),
      signal: params.signal,
    });
  } catch (err) {
    return { ok: false, error: networkMessage(err, params.apiKey) };
  }
  const requestId = res.headers.get("x-request-id");
  let raw = "";
  try {
    raw = await res.text();
  } catch {
    // Treated as an empty body below.
  }
  if (!res.ok) {
    return { ok: false, error: describeHttpError(res.status, raw, requestId, params.apiKey) };
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "GenAI.mil returned a response that is not JSON." };
  }
  const content = (json as { choices?: { message?: { content?: unknown } }[] }).choices?.[0]
    ?.message?.content;
  if (typeof content !== "string" || content.trim().length === 0) {
    return {
      ok: false,
      error:
        "GenAI.mil returned no answer text." +
        (requestId ? ` Request ID ${requestId}.` : ""),
    };
  }
  return { ok: true, text: toPlainText(content), requestId };
}

/** GET /v1/models. Assist-lane models are left out of the list. */
export async function listModels(
  apiKey: string,
  signal?: AbortSignal
): Promise<ModelsResult> {
  const base = loopbackApiBase();
  if (base === null) return { ok: false, error: NOT_LOCAL };
  let res: Response;
  try {
    res = await fetch(base + "/v1/models", {
      method: "GET",
      headers: authHeaders(apiKey),
      signal,
    });
  } catch (err) {
    return { ok: false, error: networkMessage(err, apiKey) };
  }
  const requestId = res.headers.get("x-request-id");
  let raw = "";
  try {
    raw = await res.text();
  } catch {
    // Empty body.
  }
  if (!res.ok) {
    return { ok: false, error: describeHttpError(res.status, raw, requestId, apiKey) };
  }
  try {
    const data = (JSON.parse(raw) as { data?: { id?: unknown }[] }).data;
    const ids = (Array.isArray(data) ? data : [])
      .map((m) => m.id)
      .filter((id): id is string => typeof id === "string" && id.length > 0)
      .filter((id) => !ASSIST_LANE_MODEL_IDS.includes(id));
    return { ok: true, models: ids };
  } catch {
    return { ok: false, error: "GenAI.mil returned a model list that is not JSON." };
  }
}

// Model answers are shown as plain text. Strip Markdown the model adds
// anyway: headings, rules, bullets, bold and italic markers, backticks and
// link syntax. [n] citations are kept.
export function toPlainText(text: string): string {
  let s = String(text ?? "").replace(/\r\n/g, '\n');
  s = s.replace(/^[ \t]*```[^\n]*$/gm, "");
  s = s.replace(/^[ \t]{0,3}([-*_])([ \t]*\1){2,}[ \t]*$/gm, "");
  s = s.replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "");
  s = s.replace(/^[ \t]{0,3}>[ \t]?/gm, "");
  s = s.replace(/^([ \t]*)[*+][ \t]+/gm, "$1- ");
  s = s.replace(/\*\*\*(\S(?:[\s\S]*?\S)?)\*\*\*/g, "$1");
  s = s.replace(/\*\*(\S(?:[\s\S]*?\S)?)\*\*/g, "$1");
  s = s.replace(/__(\S(?:[\s\S]*?\S)?)__/g, "$1");
  s = s.replace(/(^|[^\w*])\*(\S(?:[^*\n]*?\S)?)\*(?![\w*])/gm, "$1$2");
  s = s.replace(/`([^`\n]+)`/g, "$1");
  s = s.replace(/\[([^\]\n]+)\]\((https?:[^)\s]+)\)/g, "$1 ($2)");
  s = s.replace(/[ \t]+$/gm, "");
  s = s.replace(/\n{3,}/g, '\n\n');
  return s.trim();
}
