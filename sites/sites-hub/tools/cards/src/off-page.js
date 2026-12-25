// The marquee watches its own size and whether it is on screen. On the homepage its canvas is not on the page, so the two
// watchers it asks for are these: its size never changes, and `sight` says when it can be seen. build.mjs puts them in.
let seen = null;
export const sight = (on) => seen?.([{ isIntersecting: on }]);
class Still { observe() {} disconnect() {} }
export { Still as ResizeObserver };
export class IntersectionObserver extends Still { constructor(tell) { super(); seen = tell; } }
