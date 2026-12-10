// Room connection: one WebSocket with a short backoff reconnect. `hello` is sent on every (re)connect, so a phone that
// slept rejoins with its saved token and gets the current state.
export function connect({ code, hello, onState, onJoined, onError, onFatal, onStatus }) {
  let ws = null, tries = 0, closed = false, timer = null;
  const open = () => {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}/ws/${code}`);
    ws.addEventListener('open', () => { tries = 0; onStatus?.('online'); ws.send(JSON.stringify(hello())); });
    ws.addEventListener('message', (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'state') onState(m); else if (m.type === 'joined') onJoined?.(m);
      else if (m.type === 'error') onError?.(m.error); else if (m.type === 'fatal') { closed = true; onFatal?.(m); }
    });
    ws.addEventListener('close', () => {
      if (closed) return;
      onStatus?.('offline');
      timer = setTimeout(open, Math.min(4000, 400 * 2 ** tries++));
    });
  };
  open();
  return {
    send: (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); },
    close: () => { closed = true; clearTimeout(timer); try { ws?.close(); } catch { /* already closed */ } },
  };
}
