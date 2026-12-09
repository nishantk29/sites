import type { Env } from './api';
import { handle } from './app';
import { redirectOldHost } from '../../../../packages/hosts/hosts.js';

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // A page load on watch.hatethespurs.com goes to reelmap.hatethespurs.com (packages/hosts).
    const moved = redirectOldHost(request);
    if (moved) return Promise.resolve(moved);
    return handle(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
