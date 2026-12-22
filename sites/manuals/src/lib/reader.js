// What the reading page needs for one document. The Internet Archive has its own embeddable reader, so its files are
// read inside the site without being copied. A maker's PDF uses the site's view route. Everything else is a link.
const ARCHIVE = /^https:\/\/archive\.org\/details\/([^/?#]+)$/;

export function reading(doc, { viewUrl = null } = {}) {
  const id = ARCHIVE.exec(doc.url ?? '')?.[1];
  return {
    title: doc.title,
    sourceLabel: id ? 'Internet Archive scan' : "Maker's own file",
    sourceUrl: doc.url,
    // The archive's picture of page one, to show while its reader loads: about 2 s on a slow phone against 9 to 20.
    firstPageUrl: id ? `https://archive.org/download/${id}/page/n0_w800.jpg` : null,
    embedUrl: id ? `https://archive.org/embed/${id}` : null,
    viewUrl: id ? null : viewUrl,
  };
}
