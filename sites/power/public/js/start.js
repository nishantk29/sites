// The front page's line of current. Without this, each section keeps its still picture.
import { drawLine } from './line.js';

const box = document.querySelector('.line');
document.fonts.ready.then(() => drawLine(box));
