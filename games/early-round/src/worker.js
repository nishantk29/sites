// Early Round's Worker: the static pages, the shared room server (packages/rooms), and one thing this game adds. Each
// phone drives its own cart, so during a race the room only passes on where the carts are, and saves none of it.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass } from './rooms/worker.js';
import { withRelay } from './relay.js';
import { room } from '../public/js/room.js';

export default roomWorker();
export const Room = withRelay(roomClass(DurableObject, room));
