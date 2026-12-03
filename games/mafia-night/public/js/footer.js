// Site footer: Credits only. The games are listed on the hub, not repeated here.
export function siteFooter() {
  const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
  return `<footer class="site-foot">
    <details class="foot-credits"><summary>Credits</summary>
      <ul>
        <li>Role icons: ${ext('https://game-icons.net', 'game-icons.net')} by Lorc, Delapouite and contributors, ${ext('https://creativecommons.org/licenses/by/3.0/', 'CC BY 3.0')}.</li>
        <li>Interface icons: ${ext('https://phosphoricons.com', 'Phosphor')}, MIT.</li>
        <li>Fonts: Geist and Mafia Deco (a Limelight subset), SIL Open Font License.</li>
      </ul>
    </details>
  </footer>`;
}
