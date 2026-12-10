// Imposter Night's Worker: the static game, plus rooms so everyone plays on their own phone.
// The room server is shared by every Game Night game (packages/rooms); public/js/room.js holds Imposter Night's part.
// Each socket gets only the view it may see, so the secret word never goes to the imposter's phone.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass } from './rooms/worker.js';
import { room } from '../public/js/room.js';
import { redirectOldHost } from '../../../packages/hosts/hosts.js';

// A page load on imposter.hatethespurs.com goes to imposternight.hatethespurs.com (packages/hosts); rooms work on both.
export default roomWorker({ routes: (request) => redirectOldHost(request) });
export const Room = roomClass(DurableObject, room);
