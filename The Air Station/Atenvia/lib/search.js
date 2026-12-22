// Fuzzy patient search (Dec 2026 call): a doctor types whatever they remember, such as part of a
// name, the referring doctor, "blocked nose" or "ramp", and sees which patient it was and why
// they matched.
//
// Searching starts at 2 characters (MIN_QUERY). Every word typed must match somewhere on the
// patient. A word matches the start of a word in a field, or with one typo for words of 5 letters or
// more (two for 8 or more). A query of only short words (under 3 letters, e.g. "ng") matches just
// the name, ID and referring doctor: in the notes it would match nearly everyone. In a longer
// phrase ("no answer") short words count everywhere.
// Device make and model are left out on purpose: hundreds of patients share one model, so they
// would flood the results (Dr Riane).

export const MIN_QUERY = 2;
const SHORT = 3; // a query of only words shorter than this matches name, ID and doctor only

const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const words = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

// Edit distance, stopping early once it passes max.
function within(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

function wordMatches(token, word) {
  if (word.startsWith(token)) return true;
  const tol = token.length >= 8 ? 2 : token.length >= 5 ? 1 : 0;
  if (!tol) return false;
  // Compare with the whole word, and with its start (the doctor may still be typing).
  return within(token, word, tol) || within(token, word.slice(0, token.length), tol);
}

// The fields searched, most telling first. weight orders the results.
function fieldsOf(p) {
  const f = [
    { label: "Name", text: p.name, weight: 5, short: true },
    { label: "ID", text: p.id, weight: 5, short: true },
    { label: "Referred by", text: p.referringDoctor, weight: 2, short: true },
  ];
  if (p.diagnosis) f.push({ label: "Sleep test", text: `${p.diagnosis.severity} sleep apnoea, AHI ${p.diagnosis.ahi}`, weight: 1 });
  if (p.followUp) f.push({ label: "Follow-up", text: `${p.followUp.cause}. ${p.followUp.action}.`, weight: 2 });
  if (p.mask) f.push({ label: "Mask", text: `${p.mask.type} mask`, weight: 1 });
  for (const n of [...(p.notes || [])].sort((a, b) => b.date.localeCompare(a.date))) {
    f.push({ label: `Note from ${n.author}`, text: n.body, weight: 1 });
  }
  return f;
}

// A short piece of the text around the first matching word.
function snippet(text, tokens) {
  const parts = text.split(/(\s+)/);
  let at = parts.findIndex((w) => tokens.some((t) => wordMatches(t, norm(w).replace(/[^a-z0-9]/g, ""))));
  if (at < 0) at = 0;
  const from = Math.max(0, at - 8);
  const to = Math.min(parts.length, at + 14);
  return `${from > 0 ? "…" : ""}${parts.slice(from, to).join("").trim()}${to < parts.length ? "…" : ""}`;
}

// Returns null when the patient doesn't match, else { score, where, snippet }.
// where/snippet are null when the match is on the name, ID or referring doctor (already in the row).
export function matchPatient(p, query) {
  const tokens = words(query);
  if (!tokens.length || norm(query).trim().length < MIN_QUERY) return { score: 0, where: null, snippet: null };
  const onlyShort = tokens.every((t) => t.length < SHORT);
  const fields = fieldsOf(p).filter((f) => !onlyShort || f.short).map((f) => ({ ...f, words: words(f.text) }));
  let score = 0;
  for (const t of tokens) {
    const hits = fields.filter((f) => f.words.some((w) => wordMatches(t, w)));
    if (!hits.length) return null;
    score += Math.max(...hits.map((f) => f.weight + (f.words.some((w) => w.startsWith(t)) ? 1 : 0)));
  }
  // Explain the match with the field that holds the most of the words typed.
  const best = fields
    .map((f) => ({ f, n: tokens.filter((t) => f.words.some((w) => wordMatches(t, w))).length }))
    .sort((a, b) => b.n - a.n || b.f.weight - a.f.weight)[0].f;
  if (best.short) return { score, where: null, snippet: null };
  return { score, where: best.label, snippet: snippet(best.text, tokens) };
}
