-- Notes sent from the Feedback link on every site and game (src/feedback.js). D1 database "site-feedback".
-- No name, email, address or device is kept: only the words typed, the page it came from and the day.
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  site TEXT NOT NULL,
  page TEXT NOT NULL,
  lang TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' -- the weekly review marks each one: fixed, ask, ignored
);
