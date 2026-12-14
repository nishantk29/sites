// Turn state machine with an undo/redo log. A game gives a pure reducer (state, action) -> state. A reducer that breaks a
// rule throws InvalidMove, and dispatch reports it without changing anything. A new move after an undo clears redo.
export class InvalidMove extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidMove';
  }
}

// Throws InvalidMove unless the state is in one of the allowed phases. Reducers call this first.
export function expectPhase(state, allowed, message = 'not your move now') {
  const phases = Array.isArray(allowed) ? allowed : [allowed];
  if (!phases.includes(state.phase)) throw new InvalidMove(message);
  return state;
}

export function createGame({ state, reducer, limit = 500 }) {
  if (typeof reducer !== 'function') throw new TypeError('reducer must be a function');
  let present = state;
  const history = []; // { action, before }
  const future = []; // { action, after }

  return {
    get state() {
      return present;
    },
    get log() {
      return history.map((h) => h.action);
    },
    get canUndo() {
      return history.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    dispatch(action) {
      let next;
      try {
        next = reducer(present, action);
      } catch (err) {
        if (err instanceof InvalidMove) return { ok: false, error: err.message };
        throw err;
      }
      history.push({ action, before: present });
      if (history.length > limit) history.shift();
      future.length = 0;
      present = next;
      return { ok: true };
    },
    undo() {
      if (!history.length) return false;
      const entry = history.pop();
      future.push({ action: entry.action, after: present });
      present = entry.before;
      return true;
    },
    redo() {
      if (!future.length) return false;
      const entry = future.pop();
      history.push({ action: entry.action, before: present });
      present = entry.after;
      return true;
    },
  };
}
