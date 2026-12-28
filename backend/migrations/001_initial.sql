CREATE TABLE media (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('book', 'film', 'game')),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 300),
  creator text NOT NULL DEFAULT '',
  year integer CHECK (year BETWEEN 1 AND 9999),
  series text NOT NULL DEFAULT '',
  series_number integer CHECK (series_number > 0),
  series_total integer CHECK (series_total > 0),
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'in_progress', 'completed', 'paused', 'abandoned')),
  owned boolean NOT NULL DEFAULT false,
  wishlist boolean NOT NULL DEFAULT false,
  rating smallint CHECK (rating BETWEEN 1 AND 5),
  notes text NOT NULL DEFAULT '',
  genre text NOT NULL DEFAULT '',
  format text NOT NULL DEFAULT '',
  progress double precision CHECK (progress BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (series <> '' OR (series_number IS NULL AND series_total IS NULL)),
  CHECK (series_number IS NULL OR series_total IS NULL OR series_number <= series_total)
);
