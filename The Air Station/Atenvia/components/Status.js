import { STATUS } from "@/lib/format";

export default function Status({ patient }) {
  const s = STATUS[patient.status];
  const label = patient.status === "trial" ? `On trial · day ${patient.trialDay} of 30` : s.label;
  return <span className="status" data-tone={s.tone}>{label}</span>;
}

export function ComplianceBar({ pct }) {
  if (pct == null) return <span className="muted">—</span>;
  return (
    <span className="num" style={{ whiteSpace: "nowrap" }}>
      <span className="bar"><i style={{ width: `${pct}%` }} /></span>
      {pct}%
    </span>
  );
}
