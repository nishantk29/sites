-- The free database behind src/asked.js (phone-help-questions).
-- days: how many questions went to the model and how many were kept, for the daily stop.
CREATE TABLE IF NOT EXISTS days (day TEXT PRIMARY KEY, sent INTEGER NOT NULL DEFAULT 0, kept INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID;
-- asked: one row per question per week and language. times: how often. missed: how often the page had no answer for it.
CREATE TABLE IF NOT EXISTS asked (week TEXT NOT NULL, lang TEXT NOT NULL, words TEXT NOT NULL, got TEXT NOT NULL, times INTEGER NOT NULL DEFAULT 0, missed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (week, lang, words)) WITHOUT ROWID;
