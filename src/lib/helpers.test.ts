import { describe, it, expect } from "vitest";
import {
  formatINR,
  formatFileSize,
  formatDuration,
  tierLabel,
  tierColor,
  stageLabel,
  stageColor,
  requestStatusColor,
  formatBadgeColor,
  engagementStatus,
  getInitials,
} from "./helpers";
import type { DealStage, RequestStatus, ContentFormat } from "../types";

// ─── formatINR ───

describe("formatINR", () => {
  it("formats crores (>= 1 Cr)", () => {
    expect(formatINR(10_000_000)).toBe("\u20B91.0 Cr");
    expect(formatINR(45_000_000)).toBe("\u20B94.5 Cr");
    expect(formatINR(72_000_000)).toBe("\u20B97.2 Cr");
    expect(formatINR(100_000_000)).toBe("\u20B910.0 Cr");
  });

  it("formats lakhs (>= 1 L and < 1 Cr)", () => {
    expect(formatINR(100_000)).toBe("\u20B91.0 L");
    expect(formatINR(500_000)).toBe("\u20B95.0 L");
    expect(formatINR(9_999_999)).toBe("\u20B9100.0 L");
  });

  it("formats plain INR for values < 1 L", () => {
    expect(formatINR(0)).toBe("\u20B90");
    expect(formatINR(50_000)).toBe("\u20B950,000");
    expect(formatINR(99_999)).toBe("\u20B999,999");
  });
});

// ─── formatFileSize ───

describe("formatFileSize", () => {
  it("formats megabytes", () => {
    expect(formatFileSize(1_000_000)).toBe("1.0 MB");
    expect(formatFileSize(4_200_000)).toBe("4.2 MB");
    expect(formatFileSize(85_000_000)).toBe("85.0 MB");
  });

  it("formats kilobytes", () => {
    expect(formatFileSize(1_000)).toBe("1 KB");
    expect(formatFileSize(500_000)).toBe("500 KB");
  });

  it("formats bytes", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(999)).toBe("999 B");
  });
});

// ─── formatDuration ───

describe("formatDuration", () => {
  it("formats minutes and seconds", () => {
    expect(formatDuration(60)).toBe("1m 0s");
    expect(formatDuration(184)).toBe("3m 4s");
    expect(formatDuration(245)).toBe("4m 5s");
  });

  it("formats seconds only when < 60", () => {
    expect(formatDuration(0)).toBe("0s");
    expect(formatDuration(42)).toBe("42s");
    expect(formatDuration(59)).toBe("59s");
  });
});

// ─── tierLabel ───

describe("tierLabel", () => {
  it("returns correct labels for all tiers", () => {
    expect(tierLabel("TIER_1")).toBe("Tier 1 \u00B7 Enterprise");
    expect(tierLabel("TIER_2")).toBe("Tier 2 \u00B7 Mid-Market");
    expect(tierLabel("TIER_3")).toBe("Tier 3 \u00B7 SMB");
  });
});

// ─── tierColor ───

describe("tierColor", () => {
  it("returns correct colors for all tiers", () => {
    expect(tierColor("TIER_1")).toBe("gold");
    expect(tierColor("TIER_2")).toBe("blue");
    expect(tierColor("TIER_3")).toBe("default");
  });
});

// ─── stageLabel ───

describe("stageLabel", () => {
  it("converts stage enum to title case label", () => {
    expect(stageLabel("PROSPECTING")).toBe("Prospecting");
    expect(stageLabel("QUALIFICATION")).toBe("Qualification");
    expect(stageLabel("CLOSED_WON")).toBe("Closed Won");
    expect(stageLabel("CLOSED_LOST")).toBe("Closed Lost");
    expect(stageLabel("IN_PROGRESS" as DealStage)).toBe("In Progress");
  });
});

// ─── stageColor ───

describe("stageColor", () => {
  it("returns correct colors for all stages", () => {
    const expected: Record<DealStage, string> = {
      PROSPECTING: "default",
      QUALIFICATION: "processing",
      DISCOVERY: "cyan",
      PROPOSAL: "blue",
      NEGOTIATION: "orange",
      CLOSED_WON: "success",
      CLOSED_LOST: "error",
    };
    for (const [stage, color] of Object.entries(expected)) {
      expect(stageColor(stage as DealStage)).toBe(color);
    }
  });
});

// ─── requestStatusColor ───

describe("requestStatusColor", () => {
  it("returns correct colors for all statuses", () => {
    const expected: Record<RequestStatus, string> = {
      SUBMITTED: "default",
      ACKNOWLEDGED: "processing",
      IN_PROGRESS: "blue",
      REVIEW: "orange",
      DELIVERED: "success",
      CLOSED: "default",
    };
    for (const [status, color] of Object.entries(expected)) {
      expect(requestStatusColor(status as RequestStatus)).toBe(color);
    }
  });
});

// ─── formatBadgeColor ───

describe("formatBadgeColor", () => {
  it("returns correct hex colors for known formats", () => {
    expect(formatBadgeColor("PDF")).toBe("#e53935");
    expect(formatBadgeColor("PPT")).toBe("#e67e22");
    expect(formatBadgeColor("PPTX")).toBe("#e67e22");
    expect(formatBadgeColor("DOC")).toBe("#1565c0");
    expect(formatBadgeColor("DOCX")).toBe("#1565c0");
    expect(formatBadgeColor("MP4")).toBe("#2e7d32");
    expect(formatBadgeColor("MOV")).toBe("#2e7d32");
    expect(formatBadgeColor("PNG")).toBe("#7b1fa2");
    expect(formatBadgeColor("JPG")).toBe("#7b1fa2");
    expect(formatBadgeColor("SVG")).toBe("#7b1fa2");
    expect(formatBadgeColor("ZIP")).toBe("#616161");
  });

  it("returns fallback gray for unknown formats", () => {
    expect(formatBadgeColor("UNKNOWN" as ContentFormat)).toBe("#616161");
  });
});

// ─── engagementStatus ───

describe("engagementStatus", () => {
  it("returns Downloaded when downloaded is true", () => {
    const result = engagementStatus(5, 184, true);
    expect(result.label).toBe("Downloaded");
    expect(result.color).toBe("purple");
  });

  it("returns Engaged when avgTimeSpent > 30 and not downloaded", () => {
    const result = engagementStatus(3, 42, false);
    expect(result.label).toBe("Engaged");
    expect(result.color).toBe("success");
  });

  it("returns Opened when views > 0 but time <= 30 and not downloaded", () => {
    const result = engagementStatus(1, 10, false);
    expect(result.label).toBe("Opened");
    expect(result.color).toBe("processing");
  });

  it("returns Not Opened when no views", () => {
    const result = engagementStatus(0, 0, false);
    expect(result.label).toBe("Not Opened");
    expect(result.color).toBe("default");
  });

  it("prioritizes downloaded over engaged", () => {
    const result = engagementStatus(10, 120, true);
    expect(result.label).toBe("Downloaded");
  });

  it("prioritizes engaged over opened", () => {
    const result = engagementStatus(5, 60, false);
    expect(result.label).toBe("Engaged");
  });
});

// ─── getInitials ───

describe("getInitials", () => {
  it("extracts initials from two-word names", () => {
    expect(getInitials("Priya Sharma")).toBe("PS");
    expect(getInitials("Vikram Singh")).toBe("VS");
  });

  it("handles single-word names", () => {
    expect(getInitials("Admin")).toBe("A");
  });

  it("limits to 2 characters for long names", () => {
    expect(getInitials("Mary Jane Watson Parker")).toBe("MJ");
  });

  it("uppercases initials", () => {
    expect(getInitials("john doe")).toBe("JD");
  });
});
