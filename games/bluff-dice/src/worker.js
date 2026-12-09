// The game itself is static files. This Worker only sends page loads on the game's old address to its new
// name-matching address (packages/hosts); every other request is served from public/ as before.
import { redirectOldHost } from '../../../packages/hosts/hosts.js';

export default {
  fetch(request, env) {
    return redirectOldHost(request) ?? env.ASSETS.fetch(request);
  },
};
