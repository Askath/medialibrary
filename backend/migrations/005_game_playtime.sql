ALTER TABLE media
  ADD COLUMN game_length_hours double precision,
  ADD COLUMN hours_played double precision,
  ADD CONSTRAINT media_game_hours_valid CHECK (
    (game_length_hours IS NULL AND hours_played IS NULL)
    OR (
      kind = 'game'
      AND (game_length_hours IS NULL OR game_length_hours BETWEEN 0.01 AND 1000000)
      AND (hours_played IS NULL OR hours_played BETWEEN 0 AND 1000000)
      AND (game_length_hours IS NULL OR hours_played IS NOT NULL)
    )
  );
