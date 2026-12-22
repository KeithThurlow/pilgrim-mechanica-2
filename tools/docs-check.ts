// The shared record stays small enough to read (rule 10 in CLAUDE.md): by December 2026 state.md had grown to 800 KB, with
// 14 systems entered twice, and CLAUDE.md to 41 KB, read by every session. Checks:
//  - CLAUDE.md and state.md under their size limits, no change entries in state.md;
//  - docs/systems/: one entry per system, each named in state.md's index and the other way round;
//  - docs/changes/: one dated file per change, each short;
//  - every docs/ file these name exists.
import { existsSync, readFileSync, readdirSync } from "node:fs";

const LIMITS = { "CLAUDE.md": 18_000, "state.md": 10_000, note: 6_000 };
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const read = (f: string) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");

const state = read("state.md"), claude = read("CLAUDE.md");
for (const [f, text] of [["CLAUDE.md", claude], ["state.md", state]] as const) {
  const size = Buffer.byteLength(text), max = LIMITS[f];
  check(size <= max, `${f} is ${size} bytes, over ${max}: move detail into docs/ (rule 10)`);
  for (const m of text.matchAll(/`?(docs\/[\w./-]+\.md)\b/g)) check(existsSync(m[1]), `${f} names ${m[1]}, which doesn't exist`);
}
check(!/^#+ 20\d\d-\d\d-\d\d/m.test(state), "state.md has a dated change entry: it goes in its own file in docs/changes/ (rule 10)");

// The index line of each area: **[Title](docs/systems/x.md)**: A · B · C
const index = new Map([...state.matchAll(/^\*\*\[[^\]]+\]\((docs\/systems\/[\w-]+\.md)\)\*\*: (.+)$/gm)].map((m) => [m[1], m[2].split(" · ").map((s) => s.trim())]));
const seen = new Map<string, string>();
let systems = 0;
for (const f of readdirSync("docs/systems").filter((n) => n.endsWith(".md")).map((n) => `docs/systems/${n}`)) {
  const names = [...read(f).matchAll(/^## (.+)$/gm)].map((m) => m[1].trim()), listed = index.get(f);
  check(!!listed, `${f} isn't in state.md's index`);
  for (const n of names) {
    systems++;
    check(!seen.has(n), `"${n}" is entered twice: ${seen.get(n)} and ${f}`);
    seen.set(n, f);
    check(!listed || listed.includes(n), `"${n}" (${f}) isn't in state.md's index`);
  }
  for (const n of listed ?? []) check(names.includes(n), `state.md's index lists "${n}" under ${f}, which has no such entry`);
}

const notes = readdirSync("docs/changes").filter((n) => n.endsWith(".md"));
for (const n of notes) {
  check(/^20\d\d-\d\d-\d\d-[a-z0-9-]+\.md$/.test(n), `docs/changes/${n}: name it <date>-<topic>.md`);
  const size = Buffer.byteLength(read(`docs/changes/${n}`));
  check(size <= LIMITS.note, `docs/changes/${n} is ${size} bytes, over ${LIMITS.note}: keep a note short`);
}

for (const p of problems) console.log(`fail ${p}`);
console.log(`${problems.length ? "FAIL" : "ok"}: ${systems} systems, ${notes.length} change notes, CLAUDE.md ${Buffer.byteLength(claude)} bytes, state.md ${Buffer.byteLength(state)} bytes`);
process.exit(problems.length ? 1 : 0);
