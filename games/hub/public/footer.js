// Hub footer: one row of game links (by name) and a small Credits expander. Only visible games reach the DOM.
window.gnFooter = (games) => {
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const links = games.map((g) => `<li><a href="${esc(g.href)}" title="Play ${esc(g.name)}: ${esc(g.players)}, ${esc(g.tag)}">${esc(g.name)}</a></li>`).join('');
  return `<footer class="f-footer">
    <nav aria-label="All games"><ul class="foot-games">${links}</ul></nav>
    <details class="foot-credits"><summary title="Font licence and credits">Credits</summary>
      <p>Fonts: <a href="/fonts/LICENSE-geist.txt" title="Geist font licence (SIL Open Font License)">Geist</a>, SIL Open Font License. Game art is original to Game Night.</p>
    </details>
  </footer>`;
};
