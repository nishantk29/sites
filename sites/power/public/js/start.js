// Lays the five part names over the front picture and sets the picture moving. Without this they sit below it as a list.
import { POINTS, draw } from './filings.js';

const box = document.querySelector('.plate__box');
const names = [...box.querySelectorAll('.plate__names a')];
const wide = matchMedia('(min-width: 760px)');
let live = null;

function lay() {
  const points = box.clientWidth > box.clientHeight ? POINTS.wide : POINTS.tall;
  names.forEach((a, i) => { a.style.left = `${points[i].label.x}%`; a.style.top = `${points[i].label.y}%`; });
  live?.stop();
  live = draw(box);
}

box.classList.add('is-laid');
wide.addEventListener('change', lay);
lay();
