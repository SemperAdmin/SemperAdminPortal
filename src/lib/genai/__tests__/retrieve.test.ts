import { describe, it, expect, vi, afterEach } from "vitest";
import type { IndexEntry } from "@/lib/search/score";
import {
  rankPages,
  trimToBudget,
  extractPageText,
  extractLastVerified,
  buildMessages,
  splitCitations,
  retrieveSources,
  SYSTEM_PROMPT,
  type Source,
} from "../retrieve";

function entry(over: Partial<IndexEntry> & { title: string; url: string }): IndexEntry {
  return {
    summary: "",
    category: "Admin",
    badges: [],
    roles: ["admin"],
    slug: over.url.split("/").pop() ?? "",
    topic: "",
    tr: "",
    policy: "",
    refs: "",
    mos: "",
    alias: "",
    ...over,
  };
}

const INDEX: IndexEntry[] = [
  entry({
    title: "Active Duty Training (ADT) and Annual Training (AT)",
    url: "/admin/i-and-i/drill-and-at/active-duty-training",
    summary: "ADT and AT are reservist active duty performed for training purposes.",
    policy: "MCRAMM",
    alias: "two week summer camp annual training orders",
  }),
  entry({
    title: "Court-Martial for Reservists",
    url: "/admin/i-and-i/ucmj/court-martial-for-reservists",
    summary: "Serious offenses lead to a Summary, Special or General court-martial.",
    policy: "MCRAMM Ch 11",
  }),
  entry({
    title: "Leave Accrual",
    url: "/marines/pay/leave-accrual",
    summary: "Marines earn 2.5 days of leave per month of active service.",
    policy: "MCO 1050.3",
  }),
  entry({
    title: "Dental Readiness",
    url: "/marines/readiness/dental",
    summary: "Class 1 and 2 are deployable.",
  }),
];

describe("rankPages", () => {
  it("puts the relevant page first", () => {
    expect(rankPages("How many days of leave do I earn?", INDEX)[0]!.entry.title).toBe(
      "Leave Accrual"
    );
    expect(rankPages("what is a general court martial", INDEX)[0]!.entry.title).toBe(
      "Court-Martial for Reservists"
    );
    expect(rankPages("annual training orders", INDEX)[0]!.entry.url).toContain(
      "active-duty-training"
    );
  });

  it("matches simple plurals", () => {
    expect(rankPages("reservist offenses", INDEX)[0]!.entry.title).toBe(
      "Court-Martial for Reservists"
    );
  });

  it("drops pages with no matching term and respects the limit", () => {
    expect(rankPages("leave", INDEX).map((x) => x.entry.title)).toEqual(["Leave Accrual"]);
    expect(rankPages("training leave court", INDEX, 2)).toHaveLength(2);
    expect(rankPages("xyzzy", INDEX)).toEqual([]);
    expect(rankPages("the of and", INDEX)).toEqual([]);
  });
});

describe("trimToBudget", () => {
  it("leaves short text alone and collapses whitespace", () => {
    expect(trimToBudget("a  b\n c", 100)).toBe("a b c");
  });
  it("cuts long text to the budget on a word edge", () => {
    const out = trimToBudget("word ".repeat(2000), 3000);
    expect(out.length).toBeLessThanOrEqual(3004);
    expect(out.endsWith(" ...")).toBe(true);
  });
});

describe("extractPageText", () => {
  it("reads the streamed content block and drops scripts and nav", () => {
    const html =
      '<html><body><main><nav>Home Admin</nav><template id="B:0"></template></main>' +
      '<div hidden id="S:0"><script>x()</script><h1>Leave</h1><p>Marines earn 2.5 days.</p>' +
      "<p>Verified Nov 15, 2026</p></div></body></html>";
    const text = extractPageText(html);
    expect(text).toContain("Marines earn 2.5 days.");
    expect(text).not.toContain("x()");
    expect(text).not.toContain("Home Admin");
    expect(extractLastVerified(text)).toBe("Nov 15, 2026");
  });
  it("falls back to main", () => {
    expect(extractPageText("<main><p>Plain page</p></main>")).toBe("Plain page");
    expect(extractLastVerified("nothing here")).toBeNull();
  });
});

const sources: Source[] = [
  {
    n: 1,
    title: "Leave Accrual",
    url: "/marines/pay/leave-accrual",
    policy: "MCO 1050.3",
    lastVerified: "Nov 15, 2026",
    text: "2.5 days per month",
  },
  {
    n: 2,
    title: "Dental",
    url: "/marines/readiness/dental",
    policy: "",
    lastVerified: null,
    text: "class 1",
  },
];

describe("buildMessages", () => {
  it("puts the rules in system and numbered excerpts with metadata in user", () => {
    const msgs = buildMessages("How much leave?", sources);
    const sys = msgs[0]!;
    const user = msgs[1]!;
    expect(sys.role).toBe("system");
    expect(sys.content).toBe(SYSTEM_PROMPT);
    expect(sys.content).toContain("ONLY");
    expect(sys.content).toContain("That isn't covered in the Portal");
    expect(sys.content).toContain("legal advice");
    expect(sys.content).toContain("not authoritative");
    expect(user.content).toContain("[1] Title: Leave Accrual");
    expect(user.content).toContain("Source policy: MCO 1050.3");
    expect(user.content).toContain("Last verified: Nov 15, 2026");
    expect(user.content).toContain("[2] Title: Dental");
    expect(user.content).toContain("Last verified: not shown");
    expect(user.content).toContain("Question: How much leave?");
  });
});

describe("splitCitations", () => {
  it("links known numbers and leaves unknown ones as text", () => {
    const parts = splitCitations("Earn 2.5 days [1]. Unknown [7].", sources);
    expect(parts.filter((p) => p.kind === "cite")).toHaveLength(1);
    expect(parts.map((p) => (p.kind === "text" ? p.text : `<${p.n}>`)).join("")).toBe(
      "Earn 2.5 days <1>. Unknown [7]."
    );
  });
});

describe("retrieveSources", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("fetches under the base path, trims each page, and falls back to the summary", async () => {
    const fetchMock = vi.fn(async (href: string) => {
      if (href.includes("leave-accrual")) {
        return new Response(
          '<main></main><div hidden id="S:0"><p>' +
            "leave ".repeat(1000) +
            "Verified Nov 15, 2026</p></div>",
          { status: 200 }
        );
      }
      return new Response("nope", { status: 500 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const out = await retrieveSources("leave and training", INDEX, {
      basePath: "/SemperAdminPortal",
      budget: 200,
    });
    expect(fetchMock.mock.calls.map((c) => c[0])).toContain(
      "/SemperAdminPortal/marines/pay/leave-accrual/"
    );
    const leave = out.find((s) => s.title === "Leave Accrual");
    expect(leave && leave.text.length).toBeLessThanOrEqual(204);
    const adt = out.find((s) => s.title.startsWith("Active Duty"));
    expect(adt?.text).toContain("reservist active duty");
    expect(out.map((s) => s.n)).toEqual(out.map((_, i) => i + 1));
  });
});
