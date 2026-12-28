CREATE INDEX media_series_idx ON media(kind, lower(series), series_number) WHERE series <> '';
