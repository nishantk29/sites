// Getting a close-up ready in small pieces, so that the battle never stops for it. The maker of one is written as a generator:
// it says `yield` wherever it can be left for a moment, and moment.js carries on with it for a few thousandths of a second in
// each picture of the battle, from some seconds before it is due.

/** What a maker yields when there is nothing to do but wait: go no further in this picture. */
export const REST = 'rest';

/** Does the work in one go, for a test or for somebody who needs it now. */
export function whole(work) { for (;;) { const step = work.next(); if (step.done) return step.value; } }

/** Draws a sheet of cut-outs one job at a time. Reading one dot back makes the browser draw each as it comes: left alone it
 * saves them all up for the instant the sheet is used. (Get the sheet's context with `READ`.) */
export function* inTurn(g, jobs) { for (const job of jobs) { job(); g.getImageData(0, 0, 1, 1); yield; } return g.canvas; }
export const READ = { willReadFrequently: true };

/** Waits until the graphics chip has taken in these programs; true if it could use them all. Asking about one any sooner makes the page stand still until it has. */
export function* settled(gl, programs) {
  const quiet = gl.getExtension('KHR_parallel_shader_compile');
  for (let i = 0; quiet && i < 300 && programs.some((p) => !gl.getProgramParameter(p, quiet.COMPLETION_STATUS_KHR)); i++) yield REST;
  const bad = programs.filter((p) => !gl.getProgramParameter(p, gl.LINK_STATUS)); bad.forEach((p) => console.error(gl.getProgramInfoLog(p) || 'a program could not be linked', ...gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s))));
  return !bad.length;
}
