import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  chat,
  listModels,
  loopbackApiBase,
  trustedUnlockUrl,
  describeHttpError,
  DEFAULT_MODEL,
} from "../client";

const KEY = "STARK_" + "k".repeat(40);
const messages = [
  { role: "system" as const, content: "rules" },
  { role: "user" as const, content: "q" },
];

function setOrigin(origin: string) {
  const u = new URL(origin);
  Object.defineProperty(window, "location", {
    value: { origin: u.origin, hostname: u.hostname, protocol: u.protocol },
    configurable: true,
  });
}

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers,
  });
}

describe("genai client", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses origin + /api on loopback only", () => {
    setOrigin("http://127.0.0.1:8766");
    expect(loopbackApiBase()).toBe("http://127.0.0.1:8766/api");
    setOrigin("http://localhost:8766");
    expect(loopbackApiBase()).toBe("http://localhost:8766/api");
    setOrigin("https://semper-admin-portal.app.cloud.gov");
    expect(loopbackApiBase()).toBeNull();
  });

  it("refuses off loopback without calling fetch", async () => {
    setOrigin("https://semper-admin-portal.app.cloud.gov");
    const r = await chat({ apiKey: KEY, model: DEFAULT_MODEL, messages });
    expect(r.ok).toBe(false);
    expect((await listModels(KEY)).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts once to /api/v1/chat/completions with a Bearer key", async () => {
    setOrigin("http://127.0.0.1:8766");
    fetchMock.mockResolvedValue(
      json(200, { choices: [{ message: { content: "Answer [1]" } }] }, { "x-request-id": "rid-1" })
    );
    const r = await chat({ apiKey: KEY, model: DEFAULT_MODEL, messages });
    expect(r).toEqual({ ok: true, text: "Answer [1]", requestId: "rid-1" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://127.0.0.1:8766/api/v1/chat/completions");
    expect(init.method).toBe("POST");
    expect(init.headers.authorization).toBe("Bearer " + KEY);
    expect(JSON.parse(init.body).stream).toBe(false);
  });

  it("never retries: one fetch call per failure", async () => {
    setOrigin("http://127.0.0.1:8766");
    fetchMock.mockResolvedValue(json(502, { error: "boom" }));
    await chat({ apiKey: KEY, model: DEFAULT_MODEL, messages });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const r = await chat({ apiKey: KEY, model: DEFAULT_MODEL, messages });
    expect(r.ok).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows the host's error text verbatim and appends the request id", async () => {
    setOrigin("http://127.0.0.1:8766");
    fetchMock.mockResolvedValue(
      json(
        503,
        { error: "GenAI.mil returned a block page. Connect to the government network." },
        { "x-request-id": "rid-9" }
      )
    );
    const r = await chat({ apiKey: KEY, model: DEFAULT_MODEL, messages });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toContain(
        "GenAI.mil returned a block page. Connect to the government network."
      );
      expect(r.error).toContain("rid-9");
    }
  });

  it("does not repeat a request id the host already named", () => {
    const text = describeHttpError(
      502,
      JSON.stringify({ error: "failed (request rid-2)" }),
      "rid-2",
      KEY
    );
    expect(text.match(/rid-2/g)).toHaveLength(1);
  });

  it("shows the unlock link only for https://genai.mil/stark/ with no fragment", () => {
    const good = "https://genai.mil/stark/user-ui/unlock/abc";
    const body = (url: string) =>
      JSON.stringify({
        error: { type: "unauthorized", message: "API key locked", unlock_url: url },
      });
    expect(describeHttpError(401, body(good), "r", KEY)).toContain(good);
    for (const bad of [
      good + "#evil",
      "https://evil.example/stark/unlock",
      "https://genai.mil.evil.example/stark/x",
      "https://genai.mil@evil.example/stark/x",
      "http://genai.mil/stark/x",
      "https://genai.mil/other/x",
      "https://genai.mil:8443/stark/x",
    ]) {
      const t = describeHttpError(401, body(bad), "r", KEY);
      expect(t, bad).not.toContain(bad);
      expect(t).toContain("https://genai.mil/stark/user-ui");
    }
    expect(trustedUnlockUrl(good)).toBe(good);
    expect(trustedUnlockUrl(undefined)).toBe("");
  });

  it("points a plain 401 at the STARK user UI", () => {
    expect(describeHttpError(401, "{}", null, KEY)).toContain(
      "https://genai.mil/stark/user-ui"
    );
  });

  it("redacts the key from error text", () => {
    const t = describeHttpError(
      400,
      JSON.stringify({ error: { message: `bad ${KEY}` } }),
      null,
      KEY
    );
    expect(t).not.toContain(KEY);
  });

  it("refuses a known assist-lane model because it drops system messages", async () => {
    setOrigin("http://127.0.0.1:8766");
    const r = await chat({ apiKey: KEY, model: "gemini-4-neon", messages });
    expect(r.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lists models and hides assist-lane ones", async () => {
    setOrigin("http://127.0.0.1:8766");
    fetchMock.mockResolvedValue(
      json(200, { data: [{ id: "gemini-3.8-flash-withtools" }, { id: "gemini-3.8-flash" }] })
    );
    const r = await listModels(KEY);
    expect(r).toEqual({ ok: true, models: ["gemini-3.8-flash-withtools"] });
    expect(fetchMock.mock.calls[0]![0]).toBe("http://127.0.0.1:8766/api/v1/models");
  });
});
