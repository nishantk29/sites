// The entry tools/stage/stills.mjs loads: the same stage, drawing one object at a time on a clear background.
import { mount } from './stage.js';
window.studio = mount(document.getElementById('stage'), [...document.querySelectorAll('[data-site]')], { still: true });
