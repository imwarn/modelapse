import { describe, expect, it } from "vitest";
import {
  compareCodePoint,
  evidenceRank,
  isEvidenceCompatible,
  isValidStrictIsoDate,
} from "../src/index.js";

describe("provenance rules", () => {
  it("keeps community claims below verified runner levels", () => {
    expect(isEvidenceCompatible("community_claimed", "E2")).toBe(true);
    expect(isEvidenceCompatible("community_claimed", "E3")).toBe(false);
  });

  it("reserves E4 for controlled first-party direct runs", () => {
    expect(isEvidenceCompatible("first_party_direct", "E4")).toBe(true);
    expect(isEvidenceCompatible("routed_provider", "E4")).toBe(false);
  });

  it("orders evidence monotonically", () => {
    expect(evidenceRank("E5")).toBeGreaterThan(evidenceRank("E0"));
  });
});

describe("strict ISO calendar validation & deterministic code-point sorting", () => {
  it("accepts real ISO dates/timestamps and rejects rollovers or non-ISO formats", () => {
    expect(isValidStrictIsoDate("2024-02-29")).toBe(true);
    expect(isValidStrictIsoDate("2026-12-07")).toBe(true);
    expect(isValidStrictIsoDate("2026-12-07T08:47:00.000Z")).toBe(true);
    expect(isValidStrictIsoDate("2026-12-07T08:47:00+08:00")).toBe(true);

    // Calendar rollovers & non-ISO formats that Date.parse wrongly accepts
    expect(isValidStrictIsoDate("2026-02-30")).toBe(false);
    expect(isValidStrictIsoDate("2025-02-29")).toBe(false);
    expect(isValidStrictIsoDate("2026-13-01")).toBe(false);
    expect(isValidStrictIsoDate("Dec 7 2026")).toBe(false);
    expect(isValidStrictIsoDate("2026/12/07")).toBe(false);
    expect(isValidStrictIsoDate("not-a-date")).toBe(false);
  });

  it("sorts strings deterministically by code unit independent of runtime locale", () => {
    expect(["b", "A", "a", "B"].sort(compareCodePoint)).toEqual(["A", "B", "a", "b"]);
  });
});
