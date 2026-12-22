// Quality floors apply to every app; sameness rules only to the Game Night family (scripts/design-scope.json,
// Nishant 2026-12-21: "We dont need every site to have the same design language").
import { readFileSync } from 'node:fs';

export const SCOPE = JSON.parse(readFileSync(new URL('./design-scope.json', import.meta.url), 'utf8'));
// app: 'games/hub', 'sites/power', or a repo path inside one ('sites/power/public/a.css', 'packages/game-kit/x.css').
export const sameness = (app) => SCOPE.sameness.some((p) => app.startsWith(p));
