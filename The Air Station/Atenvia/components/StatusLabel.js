// Status label: a small filled Carbon icon in a support colour, then the words.
// Carbon's status indicator pattern (see lib/status.js for what each colour means).
import { CheckmarkFilled, ErrorFilled, InformationFilled, WarningAltFilled } from "@carbon/icons-react";
import { toneOf } from "@/lib/status";

const ICONS = { error: ErrorFilled, warning: WarningAltFilled, info: InformationFilled, success: CheckmarkFilled };

export default function StatusLabel({ text, tone }) {
  if (!text) return null;
  const t = tone || toneOf(text);
  const Icon = ICONS[t];
  return (
    <span className="at-status">
      {Icon && <Icon size={16} className={`at-status-icon at-status-icon--${t}`} aria-hidden="true" />}
      <span>{text}</span>
    </span>
  );
}
