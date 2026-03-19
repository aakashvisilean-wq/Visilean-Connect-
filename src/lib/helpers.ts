import type { ClientTier, DealStage, RequestStatus, ContentFormat } from "../types";

export function formatINR(value: number): string {
  if (value >= 10_000_000) return `₹${(value / 10_000_000).toFixed(1)} Cr`;
  if (value >= 100_000) return `₹${(value / 100_000).toFixed(1)} L`;
  return `₹${value.toLocaleString("en-IN")}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(0)} KB`;
  return `${bytes} B`;
}

export function formatDuration(seconds: number): string {
  if (seconds >= 60) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${seconds}s`;
}

export function tierLabel(tier: ClientTier): string {
  const map: Record<ClientTier, string> = {
    TIER_1: "Tier 1 · Enterprise",
    TIER_2: "Tier 2 · Mid-Market",
    TIER_3: "Tier 3 · SMB",
  };
  return map[tier];
}

export function tierColor(tier: ClientTier): string {
  const map: Record<ClientTier, string> = {
    TIER_1: "gold",
    TIER_2: "blue",
    TIER_3: "default",
  };
  return map[tier];
}

export function stageLabel(stage: DealStage): string {
  return stage
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function stageColor(stage: DealStage): string {
  const map: Record<DealStage, string> = {
    PROSPECTING: "default",
    QUALIFICATION: "processing",
    DISCOVERY: "cyan",
    PROPOSAL: "blue",
    NEGOTIATION: "orange",
    CLOSED_WON: "success",
    CLOSED_LOST: "error",
  };
  return map[stage];
}

export function requestStatusColor(status: RequestStatus): string {
  const map: Record<RequestStatus, string> = {
    SUBMITTED: "default",
    ACKNOWLEDGED: "processing",
    IN_PROGRESS: "blue",
    REVIEW: "orange",
    DELIVERED: "success",
    CLOSED: "default",
  };
  return map[status];
}

export function formatBadgeColor(format: ContentFormat): string {
  const map: Record<string, string> = {
    PDF: "#e53935",
    PPT: "#e67e22",
    PPTX: "#e67e22",
    DOC: "#1565c0",
    DOCX: "#1565c0",
    MP4: "#2e7d32",
    MOV: "#2e7d32",
    PNG: "#7b1fa2",
    JPG: "#7b1fa2",
    SVG: "#7b1fa2",
    ZIP: "#616161",
  };
  return map[format] || "#616161";
}

export function engagementStatus(totalViews: number, avgTimeSpent: number, downloaded: boolean) {
  if (downloaded) return { label: "Downloaded", color: "purple" as const };
  if (avgTimeSpent > 30) return { label: "Engaged", color: "success" as const };
  if (totalViews > 0) return { label: "Opened", color: "processing" as const };
  return { label: "Not Opened", color: "default" as const };
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// ─── CSV Export ───

export function downloadCSV(
  rows: Record<string, string | number>[],
  filename: string
): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? "");
          // Escape values with commas/quotes
          return val.includes(",") || val.includes('"')
            ? `"${val.replace(/"/g, '""')}"`
            : val;
        })
        .join(",")
    ),
  ];
  const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
