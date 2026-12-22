// One cell of a pathway table (dashboard tables and the Patients list), from a column in
// lib/pathway.js. A value that needs attention gets Carbon's status icon beside the words; on the
// All tab the stage has a small tag for its group (Screening grey, Sleep study blue, Therapy teal,
// colours from the palette in app/carbon.scss). Everything else is plain text.
import { Tag } from "@carbon/react";
import StatusLabel from "@/components/StatusLabel";
import { GROUPS, groupOf } from "@/lib/pathway";

const TAG = { screening: "gray", sleep_study: "blue", therapy: "teal" };

export default function PathwayCell({ column, p }) {
  const text = column.text(p);
  if (column.groupTag) {
    const g = GROUPS.find((x) => x.id === groupOf(p));
    return (
      <span className="at-cluster">
        <Tag size="sm" type={TAG[g.id]}>{g.label}</Tag>
        <span>{text}</span>
      </span>
    );
  }
  const tone = column.tone?.(p);
  return tone ? <StatusLabel text={text} tone={tone} /> : text;
}
