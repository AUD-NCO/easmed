// Shared display helpers. Prototype "today" is fixed so mock data stays stable.
export const TODAY = new Date("2026-12-06T09:00:00");

export const STATUS = {
  non_compliant: { label: "Non-compliant", tone: "alert", order: 0 },
  dropped_off: { label: "Dropped off", tone: "alert", order: 1 },
  trial: { label: "On trial", tone: "active", order: 2 },
  awaiting_study: { label: "Awaiting sleep study", tone: "pending", order: 3 },
  compliant: { label: "Compliant", tone: "ok", order: 4 },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function timeAgo(value) {
  if (!value) return "—";
  const mins = Math.round((TODAY - new Date(value)) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function hrs(value) {
  if (value == null) return "—";
  const h = Math.floor(value);
  const m = Math.round((value - h) * 60);
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export function num(value, unit = "") {
  if (value == null) return "—";
  return `${Math.round(value * 10) / 10}${unit}`;
}

export function initials(name) {
  return name
    .replace(/^(Dr\.|Nurse)\s+/, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("");
}
