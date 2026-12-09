// Table Questions' Worker: the static game, plus rooms so the same question shows on everyone's phone.
// The room server is shared by every Game Night game (packages/rooms); room.js holds Table Questions' part.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass } from './rooms/worker.js';
import { room } from '../public/js/room.js';

export default roomWorker();
export const Room = roomClass(DurableObject, room);
