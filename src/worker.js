export default {
  fetch(r, e) {
    const url = new URL(r.url);
    if (url.hostname === 'games.hatethespurs.com') {
      return Response.redirect('https://gamenight.hatethespurs.com' + url.pathname + url.search, 301);
    }
    return e.ASSETS.fetch(r);
  }
}
