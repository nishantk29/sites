// One way for every check to report a failure, so a red CI run reads the same everywhere:
//   where (app / page / viewport) -> problem -> the exact command that reproduces it locally.
// Each finding prints a GitHub annotation (::error) and, in CI, a row in the job summary (GITHUB_STEP_SUMMARY), so the
// run's front page lists every failing app and page without opening a log. Locally it only prints.
import { appendFileSync } from 'node:fs';

const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
// Annotation titles end at "::", and their text must stay on one line.
const ann = (s) => String(s).replace(/::/g, ': ').replace(/\n/g, ' ');

export function reporter(check, { fix, docs } = {}) {
  const rows = [];
  return {
    // where: "games/hub help 390" or "games/hub webkit 390 dark /help"; fixCmd overrides the check-wide command.
    fail(where, problem, fixCmd = fix) {
      rows.push({ where, problem, fix: fixCmd });
      console.log(`::error title=${ann(`${check}: ${where}`)}::${ann(problem)}${fixCmd ? ` (reproduce: ${ann(fixCmd)})` : ''}`);
    },
    get count() { return rows.length; },
    // Writes the summary table; call once at the end. Returns the number of findings.
    done(note = '') {
      const file = process.env.GITHUB_STEP_SUMMARY;
      if (file) {
        const head = rows.length ? `### ${check}: ${rows.length} problem(s)` : `### ${check}: passed`;
        const table = rows.length
          ? ['', '| Where | Problem | Reproduce locally |', '| --- | --- | --- |',
            ...rows.slice(0, 200).map((r) => `| ${esc(r.where)} | ${esc(r.problem)} | ${r.fix ? '`' + esc(r.fix) + '`' : ''} |`),
            ...(rows.length > 200 ? [`| ... | ${rows.length - 200} more in the log | |`] : [])]
          : [];
        appendFileSync(file, [head, ...table, ...(docs ? ['', `Rule: ${docs}`] : []), ...(note ? ['', note] : []), '', ''].join('\n'));
      }
      return rows.length;
    },
  };
}
