import type { DealStage } from "./types";

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function relativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export function initials(first: string, last: string): string {
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export const STAGE_LABELS: Record<DealStage, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export const STATUS_LABELS: Record<string, string> = {
  lead: "Lead",
  qualified: "Qualified",
  customer: "Customer",
};

export function stageColor(stage: string): string {
  switch (stage) {
    case "won":
      return "#2f9e5a";
    case "lost":
      return "#c2423a";
    case "new":
      return "#9aa3af";
    case "qualified":
      return "#209dd7";
    case "proposal":
      return "#ecad0a";
    case "negotiation":
      return "#753991";
    default:
      return "#9aa3af";
  }
}

export function stageTone(stage: string): "gray" | "blue" | "amber" | "purple" | "green" | "red" {
  switch (stage) {
    case "won":
      return "green";
    case "lost":
      return "red";
    case "new":
      return "gray";
    case "qualified":
      return "blue";
    case "proposal":
      return "amber";
    case "negotiation":
      return "purple";
    default:
      return "gray";
  }
}

export function statusTone(status: string): "gray" | "blue" | "amber" | "purple" | "green" | "red" {
  switch (status) {
    case "lead":
      return "gray";
    case "qualified":
      return "blue";
    case "customer":
      return "green";
    default:
      return "gray";
  }
}
