import { describe, it, expect } from "vitest";
import { scanForSensitiveData, DATA_RULE } from "../pii-scan";

// Same rules as SemperScribe's GunnyBot screen (redaction.ts, security-utils.ts).
describe("scanForSensitiveData", () => {
  it("asks, never blocks, on an SSN with dashes or spaces", () => {
    for (const q of ["my ssn is 123-45-6789", "ssn 123 45 6789"]) {
      const r = scanForSensitiveData(q);
      expect(r.blocked).toBe(false);
      expect(r.warn).toBe(true);
      expect(r.findings).toContain("Possible SSN detected");
      expect(r.message).toContain("press Ask again to send anyway");
      expect(r.message).toContain("You are responsible for what you submit");
    }
  });

  it("flags nine bare digits as an unseparated SSN, but not a 10-digit EDIPI", () => {
    expect(scanForSensitiveData("ssn 123456789").findings).toEqual(["Possible SSN (nine digits, unseparated)"]);
    expect(scanForSensitiveData("EDIPI 1234567890 for a page 11").findings).toEqual(["Possible EDIPI detected"]);
  });

  it("does not check health keywords", () => {
    for (const q of ["Branch Health Clinic hours", "medical separation rules", "hospitality allowance"]) {
      expect(scanForSensitiveData(q)).toEqual({ blocked: false, warn: false, findings: [], message: "" });
    }
  });

  it("states the data rule", () => {
    expect(DATA_RULE).toContain("CUI and PII");
    expect(DATA_RULE).toContain("not authorized for PHI");
  });
});
