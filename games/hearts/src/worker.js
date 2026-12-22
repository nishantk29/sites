// Hearts' Worker: the static game, plus rooms so people can play together on their own phones.
// The room server is shared (packages/rooms); public/js/room.js holds Hearts' part.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker } from './rooms/worker.js';
import { seatsClass } from './rooms/seats-worker.js';
import { room } from '../public/js/room.js';

export default roomWorker();
export const Room = seatsClass(DurableObject, room);
