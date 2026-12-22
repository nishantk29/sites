// Room connection for the phone: one WebSocket, a short backoff reconnect, and a quick reconnect when the page comes
// back after the phone slept. `hello()` is sent on every (re)connect, so a phone that slept rejoins with its saved
// token and gets the current state. A plain "ping" every 20 seconds (answered by the room without waking it)
// spots a socket that died while the phone was asleep. Copied from packages/rooms; edit it there.
export function connect({ code, hello, onState, onJoined, onError, onFatal, onStatus, onOther }) {
  let ws = null, tries = 0, closed = false, timer = null, beat = null, lastPong = 0;
  const url = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}`;

  const retry = (delay) => { clearTimeout(timer); timer = setTimeout(open, delay); };
  function open() {
    if (closed) return;
    clearTimeout(timer);
    try { ws?.close(); } catch { /* already closed */ }
    const sock = new WebSocket(url());
    ws = sock;
    sock.addEventListener('open', () => {
      if (sock !== ws) return;
      tries = 0; lastPong = Date.now(); onStatus?.('online');
      sock.send(JSON.stringify(hello()));
    });
    sock.addEventListener('message', (e) => {
      if (sock !== ws) return;
      if (e.data === 'pong') { lastPong = Date.now(); return; }
      let m; try { m = JSON.parse(e.data); } catch { return; }
      lastPong = Date.now();
      if (m.type === 'state') onState(m);
      else if (m.type === 'joined') onJoined?.(m);
      else if (m.type === 'error') onError?.(m.error);
      else if (m.type === 'fatal') { closed = true; onFatal?.(m); try { sock.close(); } catch { /* closed */ } }
      else onOther?.(m);
    });
    sock.addEventListener('close', () => {
      if (sock !== ws || closed) return;
      onStatus?.('offline');
      retry(Math.min(4000, 400 * 2 ** tries++));
    });
  }

  // After sleep a socket can look open but be dead. Ping it, and reconnect at once if it does not answer.
  const wake = () => {
    if (closed || document.visibilityState !== 'visible') return;
    if (!ws || ws.readyState > 1) { tries = 0; open(); return; }
    if (ws.readyState === 1) { try { ws.send('ping'); } catch { /* closed */ } setTimeout(() => { if (!closed && Date.now() - lastPong > 4000) { tries = 0; open(); } }, 3000); }
  };
  document.addEventListener('visibilitychange', wake);
  addEventListener('online', wake);
  addEventListener('pageshow', wake);
  beat = setInterval(() => {
    if (closed || ws?.readyState !== 1 || document.visibilityState !== 'visible') return;
    if (Date.now() - lastPong > 45000) { open(); return; }
    try { ws.send('ping'); } catch { /* closed */ }
  }, 20000);
  open();

  return {
    send: (m) => { if (ws?.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; },
    close: () => {
      closed = true; clearTimeout(timer); clearInterval(beat);
      document.removeEventListener('visibilitychange', wake);
      removeEventListener('online', wake); removeEventListener('pageshow', wake);
      try { ws?.close(); } catch { /* already closed */ }
    },
  };
}
