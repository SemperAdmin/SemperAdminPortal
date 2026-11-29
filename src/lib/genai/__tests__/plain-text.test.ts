import { describe, it, expect } from "vitest";
import { toPlainText } from "../client";

describe("toPlainText", () => {
  it("strips Markdown markers and keeps [n] citations", () => {
    expect(toPlainText('### **MCO 1610.7B Verification Flags**\n1. **Sentence Fragment (Grammar/Clarity):**\n   * *Draft:* *"In mission accomplishment, MRO results achieved."*\n   * *Issue:* Lacks an active verb.\n\n---\n\n* The phrase *"during the reporting period"* appears twice. See [the order](https://example.mil/x) and cite [2].\nUse `snake_case_name` as is.')).toBe('MCO 1610.7B Verification Flags\n1. Sentence Fragment (Grammar/Clarity):\n   - Draft: "In mission accomplishment, MRO results achieved."\n   - Issue: Lacks an active verb.\n\n- The phrase "during the reporting period" appears twice. See the order (https://example.mil/x) and cite [2].\nUse snake_case_name as is.');
  });
  it("leaves plain text alone", () => {
    expect(toPlainText("Leave accrues at 2.5 days a month [1].")).toBe("Leave accrues at 2.5 days a month [1].");
  });
});
