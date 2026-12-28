ALTER TABLE media
  ADD COLUMN pages integer,
  ADD COLUMN pages_read integer,
  ADD CONSTRAINT media_book_pages_valid CHECK (
    (pages IS NULL AND pages_read IS NULL)
    OR (
      kind = 'book'
      AND pages IS NOT NULL AND pages BETWEEN 1 AND 1000000
      AND pages_read IS NOT NULL AND pages_read BETWEEN 0 AND pages
    )
  );
