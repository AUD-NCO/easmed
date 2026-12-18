// Status, one meaning everywhere in V1 and V2. Carbon's status pattern: a small filled Carbon icon
// in a support colour, next to the words (never colour alone). Everything else stays neutral.
//   error    red     stopped using CPAP, collect a machine, critical alerts, no data from a machine
//   warning  yellow  below the usage goal, AHI above 5, behind on trial, overdue, check study
//   info     blue    coming up: not booked yet, due soon, invited
//   success  green   good: goal met, valid study, active
// Chart colours: tokens from app/carbon.scss (the palette), never colour values. Carbon Charts sets
// them as inline styles, so they follow the palette the chart sits in (brand, or V1's black and white).
//   bars and lines: brand; goal lines: success; limits: error; set values: grey.
export const BRAND = "var(--at-chart-bar)";
export const LINE_GOAL = "var(--at-chart-goal)";
export const LINE_LIMIT = "var(--at-chart-limit)";
export const LINE_SET = "var(--at-chart-set)";

const ERROR = /stopped|collect|critical|no data/i;
const WARNING = /below|ahi above|behind|overdue|check study|warning/i;
const INFO = /not booked|due in|due soon|invited|information/i;
const SUCCESS = /met|valid|active|on track/i;

export function toneOf(text) {
  if (!text) return "neutral";
  if (ERROR.test(text)) return "error";
  if (WARNING.test(text)) return "warning";
  if (INFO.test(text)) return "info";
  if (SUCCESS.test(text)) return "success";
  return "neutral";
}
