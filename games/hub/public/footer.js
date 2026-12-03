// Hub footer: only the Credits expander. The game boxes in the shelf already link every visible game (and are
// pre-rendered for no-JavaScript), so repeating the games as text links here added nothing for the reader.
window.gnFooter = () => `<footer class="f-footer">
    <details class="foot-credits"><summary title="Font licence and credits">Credits</summary>
      <p>Fonts: <a href="/fonts/LICENSE-geist.txt" title="Geist font licence (SIL Open Font License)">Geist</a>, SIL Open Font License. Game art is original to Game Night.</p>
    </details>
  </footer>`;
