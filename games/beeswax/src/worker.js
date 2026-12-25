// Beeswax's Worker: the static pages, the shared room server (packages/rooms), and one thing this game adds. The Host's
// screen runs the night, so while a floor is being played the room only passes messages on: the Host's picture of the
// night to everyone else, and everyone's steering to the Host. Neither is saved; the lobby and results are, as usual.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass } from './rooms/worker.js';
import { withRelay } from './relay.js';
import { room } from '../public/js/room.js';

export default roomWorker();
export const Room = withRelay(roomClass(DurableObject, room));
