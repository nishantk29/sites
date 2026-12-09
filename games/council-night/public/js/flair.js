// The Gilded Chamber: the saved-table check on the home screen. (The card tilt that lived here went with the flat paper look.)
// A saved "Back to table" chip goes away by itself once the host has closed that room.
export async function pruneClosedRooms(root, forget) {
  for (const row of root.querySelectorAll('.resume-row[data-room]')) {
    const code = row.dataset.room;
    try {
      const r = await fetch(`/api/room/${code}`);
      if (r.ok && (await r.json()).exists === false) { forget(code); row.remove(); }
    } catch { /* offline or error: keep the chip */ }
  }
}
