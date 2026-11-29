import { describe, it, expect } from "vitest";
import { scanForSensitiveData, PHI_RULE } from "../pii-scan";

describe("scanForSensitiveData", () => {
  it("sends PII GenAI.mil is authorized for, such as an SSN or DoD ID number", () => {
    for (const q of ["Is 123-45-6789 the right SSN format?", "EDIPI 1234567890 needs a page 11 entry"]) {
      expect(scanForSensitiveData(q)).toEqual({ blocked: false, warn: false, findings: [], message: "" });
    }
  });

  it("asks once, without blocking, on health terms (PHI is not authorized)", () => {
    for (const w of ["medical", "Diagnosis", "hospital", "prescription"]) {
      const r = scanForSensitiveData(`question about ${w} rules`);
      expect(r.blocked).toBe(false);
      expect(r.warn).toBe(true);
      expect(r.message).toContain("Press Ask again");
      expect(r.message).toContain("not authorized for PHI");
    }
  });

  it("states the rule", () => {
    expect(PHI_RULE).toContain("CUI and PII");
    expect(PHI_RULE).toContain("not authorized for PHI");
  });

  it("allows ordinary admin questions", () => {
    const r = scanForSensitiveData("How many days of leave do Reserve Marines earn on ADT orders?");
    expect(r).toEqual({ blocked: false, warn: false, findings: [], message: "" });
  });
});
