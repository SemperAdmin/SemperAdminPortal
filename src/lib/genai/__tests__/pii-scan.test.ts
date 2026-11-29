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

  it("warns, without blocking, on health terms", () => {
    for (const w of ["medical", "Diagnosis", "hospital", "prescription"]) {
      const r = scanForSensitiveData(`question about ${w} rules`);
      expect(r.blocked).toBe(false);
      expect(r.warn).toBe(true);
      expect(r.message).toContain("Press Ask again");
    }
  });

  it("blocks an ID even when a health term is present", () => {
    const r = scanForSensitiveData("medical record for 123-45-6789");
    expect(r.blocked).toBe(true);
    expect(r.warn).toBe(false);
  });

  it("allows ordinary admin questions", () => {
    const r = scanForSensitiveData(
      "How many days of leave do Reserve Marines earn on ADT orders?"
    );
    expect(r).toEqual({ blocked: false, warn: false, findings: [], message: "" });
  });

  it("says why it blocked and cites the MARADMIN", () => {
    const r = scanForSensitiveData("123-45-6789");
    expect(r.message).toContain("MARADMIN 018/26");
    expect(r.message).toContain("Not sent");
  });
});
