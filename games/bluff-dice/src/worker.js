// Bluff Dice's Worker: the static game, plus rooms so everyone can play on their own phone.
// The room server is shared by every Game Night game (packages/rooms); room.js holds Bluff Dice's part.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass } from './rooms/worker.js';
import { room } from '../public/js/room.js';

export default roomWorker();
export const Room = roomClass(DurableObject, room);
