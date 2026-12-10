-- =============================================================================
-- P9_CHRISTMAS_BOARD_AND_LEXICON_ROLLBACK.sql
-- Reverts P9 stage board expansion (5x7 -> 4x6) and removes ONLY P9-seeded
-- vocabulary rows that are not referenced by user_word_mastery or stage_core_words.
-- =============================================================================
SET XACT_ABORT ON;
SET NOCOUNT ON;

BEGIN TRANSACTION;

UPDATE dbo.stages
SET board_rows = 4,
    board_cols = 6
WHERE status = N'ACTIVE'
  AND board_rows = 5
  AND board_cols = 7;

-- Note: Only delete P9-added words if unreferenced to avoid violating FK constraints on user progress
DELETE vw
FROM dbo.vocabulary_words vw
WHERE vw.is_target_default = 0
  AND vw.vocabulary_set_id IN (1, 2, 3, 4, 5, 6)
  AND vw.normalized_text IN (
      N'compilation', N'connection', N'encryption', N'automation', N'validation', N'optimization', N'migration',
      N'generation', N'operation', N'compiling', N'debugging', N'streaming', N'rendering', N'coding',
      N'connecting', N'developing', N'compiled', N'developed', N'connected', N'encrypted', N'optimized',
      N'validated', N'securely', N'instantly', N'efficiently', N'solution', N'communication', N'collaboration',
      N'innovation', N'presentation', N'decision', N'expansion', N'designing', N'analyzing', N'designed',
      N'rapidly', N'smoothly', N'directly', N'accurately', N'protection', N'protecting', N'protected',
      N'freezing', N'frozen', N'growing', N'winter', N'snowfall', N'snowflake', N'frosty', N'evergreen',
      N'blizzard', N'solstice', N'education', N'information', N'motivation', N'imagination', N'inspiration',
      N'expression', N'reflection', N'learning', N'learned', N'writing', N'thinking', N'teaching', N'taught',
      N'thought', N'wrote', N'written', N'spoke', N'spoken', N'understood', N'clearly', N'carefully', N'deeply',
      N'creation', N'exploration', N'precision', N'creating', N'exploring', N'created', N'discovered',
      N'building', N'built', N'found', N'known', N'driven', N'broken', N'chosen', N'celebration', N'tradition',
      N'decoration', N'celebrating', N'celebrated', N'glowing', N'shining', N'sparkling', N'running',
      N'working', N'went', N'caught', N'brought', N'shone', N'quickly', N'safely', N'strongly', N'quietly',
      N'brightly', N'warmly', N'calmly', N'bravely', N'joyfully', N'peacefully', N'lantern', N'wreath',
      N'chimney', N'reindeer', N'sleigh', N'fireplace', N'glimmer', N'festive', N'carol', N'ornament',
      N'starlight', N'blessing', N'miracle'
  )
  AND NOT EXISTS (SELECT 1 FROM dbo.user_word_mastery m WHERE m.word_id = vw.word_id)
  AND NOT EXISTS (SELECT 1 FROM dbo.stage_core_words scw WHERE scw.word_id = vw.word_id)
  AND NOT EXISTS (SELECT 1 FROM dbo.word_submit_events wse WHERE wse.word_id = vw.word_id);

UPDATE vs
SET vs.total_words = cnt.actual_count
FROM dbo.vocabulary_sets vs
INNER JOIN (
    SELECT vocabulary_set_id, COUNT(*) AS actual_count
    FROM dbo.vocabulary_words
    WHERE is_active = 1
    GROUP BY vocabulary_set_id
) cnt ON cnt.vocabulary_set_id = vs.vocabulary_set_id
WHERE vs.vocabulary_set_id IN (1, 2, 3, 4, 5, 6);

COMMIT TRANSACTION;
