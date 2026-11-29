import { describe, it, expect } from "vitest";
import { scanForSensitiveData } from "../pii-scan";

describe("scanForSensitiveData", () => {
  it("blocks SSN-like numbers with and without dashes", () => {
    expect(scanForSensitiveData("my ssn is 123-45-6789").blocked).toBe(true);
    expect(scanForSensitiveData("123456789 is the number").blocked).toBe(true);
  });

  it("blocks a 10-digit EDIPI-like number", () => {
    const r = scanForSensitiveData("EDIPI 1234567890 needs a page 11");
    expect(r.blocked).toBe(true);
    expect(r.findings.join(" ")).toContain("10-digit");
  });

  it("blocks PHI keywords", () => {
    for (const w of ["medical", "Diagnosis", "hospital", "prescription"]) {
      expect(scanForSensitiveData(`question about ${w} rules`).blocked).toBe(true);
    }
  });

  it("allows ordinary admin questions", () => {
    const r = scanForSensitiveData(
      "How many days of leave do Reserve Marines earn on ADT orders?"
    );
    expect(r).toEqual({ blocked: false, findings: [], message: "" });
  });

  it("says why it blocked and cites the MARADMIN", () => {
    const r = scanForSensitiveData("123-45-6789");
    expect(r.message).toContain("MARADMIN 018/26");
    expect(r.message).toContain("Not sent");
  });
});
