// Two Truths' Worker: the static game, plus rooms so each guesser votes on their own phone.
// The room server is shared by every Game Night game (packages/rooms); room.js holds Two Truths' part.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass } from './rooms/worker.js';
import { room } from '../public/js/room.js';
import { redirectOldHost } from '../../../packages/hosts/hosts.js';

// A page load on truths.hatethespurs.com goes to twotruths.hatethespurs.com (packages/hosts); rooms work on both.
export default roomWorker({ routes: (request) => redirectOldHost(request) });
export const Room = roomClass(DurableObject, room);
