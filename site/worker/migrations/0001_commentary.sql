-- Shared Health Read commentary: the published text per product and month, and an append-only history of every save and reset.
CREATE TABLE IF NOT EXISTS commentary (
  sc TEXT NOT NULL,
  month TEXT NOT NULL,
  html TEXT NOT NULL,
  author TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (sc, month)
);
CREATE TABLE IF NOT EXISTS commentary_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sc TEXT NOT NULL,
  month TEXT NOT NULL,
  html TEXT,
  author TEXT NOT NULL,
  action TEXT NOT NULL,
  at INTEGER NOT NULL
);
