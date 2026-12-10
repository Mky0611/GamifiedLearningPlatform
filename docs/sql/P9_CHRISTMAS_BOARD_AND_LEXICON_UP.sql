-- =============================================================================
-- P9_CHRISTMAS_BOARD_AND_LEXICON_UP.sql
-- Target: SQL Server (Idempotent, Transactional)
-- 1. Expands active LexRaid stage boards by +1 row and +1 column (4x6 -> 5x7 = 35 tiles)
-- 2. Seeds 125 high-value English vocabulary words (-tion/-sion, -ing, -ed, irregular past,
--    -ly adverbs, and Christmas Winter / Fantasy words) with Vietnamese & English meanings
-- 3. Recalculates dbo.vocabulary_sets.total_words
-- =============================================================================
SET XACT_ABORT ON;
SET NOCOUNT ON;

BEGIN TRANSACTION;

-- 1. Expand active LexRaid stages from 4x6 to 5x7 (+1 row, +1 col)
UPDATE dbo.stages
SET board_rows = 5,
    board_cols = 7
WHERE status = N'ACTIVE'
  AND (board_rows < 5 OR board_cols < 7);

-- 2. Seed curated rich English vocabulary words (idempotent by vocabulary_set_id + normalized_text)
DECLARE @SeedWords TABLE (
    vocabulary_set_id BIGINT NOT NULL,
    word_text NVARCHAR(100) NOT NULL,
    normalized_text NVARCHAR(100) NOT NULL,
    part_of_speech NVARCHAR(50) NOT NULL,
    meaning_vi NVARCHAR(255) NOT NULL,
    meaning_en NVARCHAR(255) NOT NULL,
    level_cefr NVARCHAR(20) NOT NULL
);

INSERT INTO @SeedWords (vocabulary_set_id, word_text, normalized_text, part_of_speech, meaning_vi, meaning_en, level_cefr)
VALUES
-- Set 1: IELTS Tech Core (-tion, -ing, -ed, -ly)
(1, N'compilation', N'compilation', N'noun', N'quá trình biên dịch mã nguồn', N'the process of translating source code into executable code', N'B2'),
(1, N'connection', N'connection', N'noun', N'kết nối mạng hoặc hệ thống', N'a link between devices, networks, or systems', N'B1'),
(1, N'encryption', N'encryption', N'noun', N'sự mã hóa bảo mật dữ liệu', N'the process of encoding data to prevent unauthorized access', N'B2'),
(1, N'automation', N'automation', N'noun', N'tự động hóa quy trình', N'the use of technology to perform tasks automatically', N'B2'),
(1, N'validation', N'validation', N'noun', N'sự xác thực và kiểm tra hợp lệ', N'checking that data or input meets required rules', N'B2'),
(1, N'optimization', N'optimization', N'noun', N'tối ưu hóa hiệu năng', N'making a system or process as effective as possible', N'C1'),
(1, N'migration', N'migration', N'noun', N'di chuyển dữ liệu hoặc nâng cấp hệ thống', N'moving data or software from one environment to another', N'B2'),
(1, N'generation', N'generation', N'noun', N'sự tạo sinh hoặc thế hệ công nghệ', N'the production or creation of output, code, or energy', N'B2'),
(1, N'operation', N'operation', N'noun', N'sự vận hành, thao tác hệ thống', N'an active process or execution in a system', N'B1'),
(1, N'compiling', N'compiling', N'verb', N'đang biên dịch mã nguồn', N'converting source code into machine instructions', N'B2'),
(1, N'debugging', N'debugging', N'verb', N'gỡ lỗi chương trình', N'finding and fixing errors in software code', N'B2'),
(1, N'streaming', N'streaming', N'verb', N'truyền phát dữ liệu trực tuyến', N'transmitting continuous audio, video, or data over a network', N'B1'),
(1, N'rendering', N'rendering', N'verb', N'kết xuất đồ họa và giao diện', N'generating visual output from data or models', N'B2'),
(1, N'coding', N'coding', N'noun', N'viết mã lập trình', N'writing instructions for computers in a programming language', N'B1'),
(1, N'connecting', N'connecting', N'verb', N'đang kết nối, liên kết', N'joining or linking components together', N'B1'),
(1, N'developing', N'developing', N'verb', N'đang phát triển phần mềm/kỹ năng', N'building, designing, or expanding a product or ability', N'B1'),
(1, N'compiled', N'compiled', N'verb', N'đã biên dịch (quá khứ)', N'past form of compile; translated into executable code', N'B2'),
(1, N'developed', N'developed', N'verb', N'đã phát triển (quá khứ)', N'past form of develop; built or advanced over time', N'B1'),
(1, N'connected', N'connected', N'verb', N'đã kết nối (quá khứ)', N'past form of connect; linked together', N'B1'),
(1, N'encrypted', N'encrypted', N'verb', N'đã được mã hóa (quá khứ)', N'encoded securely to protect sensitive information', N'B2'),
(1, N'optimized', N'optimized', N'verb', N'đã tối ưu hóa (quá khứ)', N'improved for maximum speed or efficiency', N'C1'),
(1, N'validated', N'validated', N'verb', N'đã xác thực hợp lệ (quá khứ)', N'verified and confirmed as accurate or compliant', N'B2'),
(1, N'securely', N'securely', N'adverb', N'một cách an toàn, bảo mật', N'in a safe and well-protected manner', N'B2'),
(1, N'instantly', N'instantly', N'adverb', N'ngay lập tức, tức thì', N'immediately without any noticeable delay', N'B1'),
(1, N'efficiently', N'efficiently', N'adverb', N'một cách hiệu quả, tối ưu', N'achieving maximum productivity with minimal wasted effort', N'B2'),

-- Set 2: IELTS Business Core (-tion, -sion, -ing, -ed, -ly)
(2, N'solution', N'solution', N'noun', N'giải pháp xử lý vấn đề', N'a means of solving a problem or difficult situation', N'B1'),
(2, N'communication', N'communication', N'noun', N'sự giao tiếp và truyền đạt', N'the exchange of information and ideas', N'B1'),
(2, N'collaboration', N'collaboration', N'noun', N'sự hợp tác làm việc nhóm', N'working together with others to produce a result', N'B2'),
(2, N'innovation', N'innovation', N'noun', N'sự đổi mới sáng tạo', N'a new method, idea, or product that creates value', N'B2'),
(2, N'presentation', N'presentation', N'noun', N'bài thuyết trình, sự trình bày', N'a structured talk or display introducing a topic', N'B1'),
(2, N'decision', N'decision', N'noun', N'quyết định, sự lựa chọn', N'a conclusion or resolution reached after consideration', N'B1'),
(2, N'expansion', N'expansion', N'noun', N'sự mở rộng quy mô', N'the action of becoming larger or more extensive', N'B2'),
(2, N'designing', N'designing', N'verb', N'đang thiết kế, lên kế hoạch', N'planning and creating the structure or look of something', N'B1'),
(2, N'analyzing', N'analyzing', N'verb', N'đang phân tích dữ liệu/vấn đề', N'examining something methodically and in detail', N'B2'),
(2, N'designed', N'designed', N'verb', N'đã thiết kế (quá khứ)', N'past form of design; created with intentional structure', N'B1'),
(2, N'rapidly', N'rapidly', N'adverb', N'một cách nhanh chóng', N'very quickly or at a fast pace', N'B2'),
(2, N'smoothly', N'smoothly', N'adverb', N'một cách trơn tru, suôn sẻ', N'without problems, interruptions, or rough edges', N'B2'),
(2, N'directly', N'directly', N'adverb', N'một cách trực tiếp', N'straightforwardly with nothing in between', N'B1'),
(2, N'accurately', N'accurately', N'adverb', N'một cách chính xác', N'correctly in every detail without error', N'B2'),

-- Set 3: IELTS Environment Core (-tion, -ing, -ed, winter nature)
(3, N'protection', N'protection', N'noun', N'sự bảo vệ môi trường/an toàn', N'the action of keeping someone or something safe from harm', N'B1'),
(3, N'protecting', N'protecting', N'verb', N'đang bảo vệ, che chở', N'shielding from damage, danger, or loss', N'B1'),
(3, N'protected', N'protected', N'verb', N'đã được bảo vệ (quá khứ)', N'kept safe from harm or destruction', N'B1'),
(3, N'freezing', N'freezing', N'adjective', N'đóng băng, lạnh buốt', N'below zero degrees; extremely cold', N'B1'),
(3, N'frozen', N'frozen', N'adjective', N'đã đóng băng (phân từ của freeze)', N'past participle of freeze; turned into solid ice', N'B1'),
(3, N'growing', N'growing', N'verb', N'đang phát triển, sinh trưởng', N'increasing in size, strength, or maturity', N'A2'),
(3, N'winter', N'winter', N'noun', N'mùa đông', N'the coldest season of the year', N'A1'),
(3, N'snowfall', N'snowfall', N'noun', N'trận tuyết rơi', N'a fall of snow over a period of time', N'B1'),
(3, N'snowflake', N'snowflake', N'noun', N'bông tuyết', N'a single crystal flake of falling snow', N'B1'),
(3, N'frosty', N'frosty', N'adjective', N'phủ sương giá, giá lạnh', N'very cold with a layer of white frost', N'B1'),
(3, N'evergreen', N'evergreen', N'noun', N'cây thường xanh (cây thông Noel)', N'a tree or plant that keeps green leaves all year', N'B2'),
(3, N'blizzard', N'blizzard', N'noun', N'bão tuyết lớn', N'a severe snowstorm with strong winds', N'B2'),
(3, N'solstice', N'solstice', N'noun', N'đông chí / hạ chí', N'the time when the sun reaches its highest or lowest point', N'C1'),

-- Set 4: IELTS Education Core (-tion, -ing, -ed, irregular past, -ly)
(4, N'education', N'education', N'noun', N'nền giáo dục, sự đào tạo', N'the process of receiving or giving systematic instruction', N'A2'),
(4, N'information', N'information', N'noun', N'thông tin, kiến thức', N'facts or knowledge provided or learned about something', N'A2'),
(4, N'motivation', N'motivation', N'noun', N'động lực học tập và phấn đấu', N'the inner drive or reason for acting and achieving goals', N'B2'),
(4, N'imagination', N'imagination', N'noun', N'trí tưởng tượng phong phú', N'the ability to form new ideas, images, or concepts', N'B1'),
(4, N'inspiration', N'inspiration', N'noun', N'nguồn cảm hứng sáng tạo', N'the process of being mentally stimulated to create or act', N'B2'),
(4, N'expression', N'expression', N'noun', N'sự diễn đạt, biểu cảm', N'the process of making thoughts or feelings known', N'B1'),
(4, N'reflection', N'reflection', N'noun', N'sự chiêm nghiệm, phản chiếu', N'serious thought, careful review, or mirrored light', N'B2'),
(4, N'learning', N'learning', N'noun', N'việc học tập, tiếp thu', N'the acquisition of knowledge or skills through study', N'A2'),
(4, N'learned', N'learned', N'verb', N'đã học được (quá khứ của learn)', N'past form of learn; gained knowledge or skill', N'A2'),
(4, N'writing', N'writing', N'noun', N'việc viết lách, bài viết', N'the activity or skill of composing text', N'A2'),
(4, N'thinking', N'thinking', N'noun', N'tư duy, sự suy nghĩ', N'the process of considering or reasoning about something', N'B1'),
(4, N'teaching', N'teaching', N'noun', N'sự giảng dạy', N'the occupation or act of instructing learners', N'A2'),
(4, N'taught', N'taught', N'verb', N'đã dạy (quá khứ của teach)', N'past form of teach; instructed someone', N'A2'),
(4, N'thought', N'thought', N'verb', N'đã nghĩ / suy nghĩ (quá khứ của think)', N'past form of think; an idea produced by thinking', N'A2'),
(4, N'wrote', N'wrote', N'verb', N'đã viết (quá khứ của write)', N'past form of write', N'A2'),
(4, N'written', N'written', N'verb', N'đã được viết (phân từ của write)', N'past participle of write', N'A2'),
(4, N'spoke', N'spoke', N'verb', N'đã nói (quá khứ của speak)', N'past form of speak', N'A2'),
(4, N'spoken', N'spoken', N'verb', N'đã nói, dạng nói (phân từ của speak)', N'past participle of speak; expressed in speech', N'B1'),
(4, N'understood', N'understood', N'verb', N'đã hiểu rõ (quá khứ của understand)', N'past form of understand; comprehended fully', N'A2'),
(4, N'clearly', N'clearly', N'adverb', N'một cách rõ ràng, rành mạch', N'in a way that is easy to see, hear, or understand', N'B1'),
(4, N'carefully', N'carefully', N'adverb', N'một cách cẩn thận, tỉ mỉ', N'with great attention to detail to avoid mistakes', N'A2'),
(4, N'deeply', N'deeply', N'adverb', N'một cách sâu sắc', N'far down or intensely felt', N'B1'),

-- Set 5: IELTS Science Core (-tion, -ing, -ed, irregular past)
(5, N'creation', N'creation', N'noun', N'sự sáng tạo, công trình tạo ra', N'the action or process of bringing something into existence', N'B2'),
(5, N'exploration', N'exploration', N'noun', N'sự thám hiểm, khám phá', N'the action of traveling through or investigating an unfamiliar area', N'B2'),
(5, N'precision', N'precision', N'noun', N'độ chính xác tuyệt đối', N'the quality of being exact and accurate', N'C1'),
(5, N'creating', N'creating', N'verb', N'đang sáng tạo, tạo ra', N'bringing something new into existence', N'B1'),
(5, N'exploring', N'exploring', N'verb', N'đang khám phá, tìm hiểu', N'investigating or traveling through to discover more', N'B1'),
(5, N'created', N'created', N'verb', N'đã tạo ra (quá khứ của create)', N'past form of create', N'B1'),
(5, N'discovered', N'discovered', N'verb', N'đã khám phá ra (quá khứ)', N'past form of discover; found unexpectedly or through research', N'B1'),
(5, N'building', N'building', N'verb', N'đang xây dựng / tòa nhà', N'constructing something or a permanent structure', N'A2'),
(5, N'built', N'built', N'verb', N'đã xây dựng (quá khứ của build)', N'past form of build; constructed', N'A2'),
(5, N'found', N'found', N'verb', N'đã tìm thấy (quá khứ của find)', N'past form of find', N'A2'),
(5, N'known', N'known', N'adjective', N'được biết đến (phân từ của know)', N'past participle of know; recognized or familiar', N'B1'),
(5, N'driven', N'driven', N'verb', N'được thúc đẩy / đã lái (phân từ của drive)', N'past participle of drive; motivated or powered by', N'B2'),
(5, N'broken', N'broken', N'adjective', N'đã bị phá vỡ (phân từ của break)', N'past participle of break; fractured or no longer working', N'A2'),
(5, N'chosen', N'chosen', N'verb', N'đã được chọn (phân từ của choose)', N'past participle of choose; selected as best', N'B1'),

-- Set 6: Common English 6000 - Lesson 1 (Christmas Festival, Adverbs -ly, Action Past/-ing)
(6, N'celebration', N'celebration', N'noun', N'lễ kỷ niệm, lễ hội ăn mừng', N'a joyful gathering or event marking a special occasion', N'B1'),
(6, N'tradition', N'tradition', N'noun', N'truyền thống lâu đời', N'a custom or belief passed down through generations', N'B1'),
(6, N'decoration', N'decoration', N'noun', N'đồ trang trí (Giáng sinh/lễ hội)', N'ornaments or details added to make something festive and attractive', N'B1'),
(6, N'celebrating', N'celebrating', N'verb', N'đang ăn mừng lễ hội', N'honoring a special day with joyful activities', N'B1'),
(6, N'celebrated', N'celebrated', N'verb', N'đã ăn mừng / nổi tiếng (quá khứ)', N'past form of celebrate; honored joyfully', N'B1'),
(6, N'glowing', N'glowing', N'adjective', N'phát sáng rực rỡ, ấm áp', N'emitting a steady warm light or radiance', N'B2'),
(6, N'shining', N'shining', N'adjective', N'tỏa sáng lấp lánh', N'giving out bright light; gleaming', N'B1'),
(6, N'sparkling', N'sparkling', N'adjective', N'lấp lánh ánh sao tuyết', N'shining brightly with flashes of light', N'B2'),
(6, N'running', N'running', N'verb', N'đang chạy, đang vận hành', N'moving rapidly on foot or operating continuously', N'A2'),
(6, N'working', N'working', N'verb', N'đang làm việc, hoạt động tốt', N'performing effort or functioning properly', N'A2'),
(6, N'went', N'went', N'verb', N'đã đi (quá khứ của go)', N'past form of go', N'A1'),
(6, N'caught', N'caught', N'verb', N'đã bắt được (quá khứ của catch)', N'past form of catch', N'A2'),
(6, N'brought', N'brought', N'verb', N'đã mang đến (quá khứ của bring)', N'past form of bring', N'A2'),
(6, N'shone', N'shone', N'verb', N'đã tỏa sáng (quá khứ của shine)', N'past form of shine', N'B2'),
(6, N'quickly', N'quickly', N'adverb', N'một cách nhanh nhẹn', N'at a fast speed; rapidly', N'A1'),
(6, N'safely', N'safely', N'adverb', N'một cách an toàn', N'without risk of harm or danger', N'A2'),
(6, N'strongly', N'strongly', N'adverb', N'một cách mạnh mẽ', N'with great power, force, or conviction', N'B1'),
(6, N'quietly', N'quietly', N'adverb', N'một cách lặng lẽ, êm dịu', N'with little or no noise', N'A2'),
(6, N'brightly', N'brightly', N'adverb', N'một cách rực rỡ, tươi sáng', N'with vivid or radiant light', N'B1'),
(6, N'warmly', N'warmly', N'adverb', N'một cách ấm áp, thân tình', N'in an affectionate, cozy, or welcoming manner', N'B1'),
(6, N'calmly', N'calmly', N'adverb', N'một cách bình tĩnh', N'in a peaceful, composed way without panic', N'B1'),
(6, N'bravely', N'bravely', N'adverb', N'một cách dũng cảm', N'showing courage in the face of danger', N'B1'),
(6, N'joyfully', N'joyfully', N'adverb', N'một cách vui tươi, hân hoan', N'with great happiness and festive cheer', N'B2'),
(6, N'peacefully', N'peacefully', N'adverb', N'một cách yên bình', N'in a tranquil, harmonious manner', N'B1'),
(6, N'lantern', N'lantern', N'noun', N'đèn lồng ấm áp', N'a portable lamp with a protective glass frame', N'B1'),
(6, N'wreath', N'wreath', N'noun', N'vòng nguyệt quế Giáng sinh', N'a ring of evergreen leaves and ribbons hung as decoration', N'B2'),
(6, N'chimney', N'chimney', N'noun', N'ống khói lò sưởi', N'a vertical pipe conducting smoke from a fireplace', N'B1'),
(6, N'reindeer', N'reindeer', N'noun', N'tuần lộc mùa đông', N'an arctic deer associated with winter folklore', N'B1'),
(6, N'sleigh', N'sleigh', N'noun', N'xe trượt tuyết', N'a sled drawn over snow and ice', N'B2'),
(6, N'fireplace', N'fireplace', N'noun', N'lò sưởi ấm cúng', N'a hearth built into a wall for holding a cozy fire', N'B1'),
(6, N'glimmer', N'glimmer', N'noun', N'ánh sáng lấp lánh dịu nhẹ', N'a faint or wavering gleam of light', N'C1'),
(6, N'festive', N'festive', N'adjective', N'mang không khí lễ hội Giáng sinh', N'cheerful and celebratory for a holiday season', N'B2'),
(6, N'carol', N'carol', N'noun', N'bài thánh ca Giáng sinh', N'a joyful traditional Christmas song', N'B2'),
(6, N'ornament', N'ornament', N'noun', N'quả châu / vật trang trí cây thông', N'a decorative object hung on a Christmas tree', N'B2'),
(6, N'starlight', N'starlight', N'noun', N'ánh sao đêm đông', N'the soft light coming from the stars', N'B2'),
(6, N'blessing', N'blessing', N'noun', N'lời chúc phúc an lành', N'a wish or gift of good fortune and peace', N'B2'),
(6, N'miracle', N'miracle', N'noun', N'phép màu kỳ diệu', N'a remarkable and welcome event that seems extraordinary', N'B2');

INSERT INTO dbo.vocabulary_words (
    vocabulary_set_id,
    word_text,
    normalized_text,
    part_of_speech,
    meaning_vi,
    meaning_en,
    level_cefr,
    difficulty_weight,
    is_target_default,
    is_active,
    created_at,
    updated_at
)
SELECT
    s.vocabulary_set_id,
    s.word_text,
    s.normalized_text,
    s.part_of_speech,
    s.meaning_vi,
    s.meaning_en,
    s.level_cefr,
    CASE WHEN LEN(s.normalized_text) >= 8 THEN 3 WHEN LEN(s.normalized_text) >= 6 THEN 2 ELSE 1 END,
    0,
    1,
    SYSUTCDATETIME(),
    SYSUTCDATETIME()
FROM @SeedWords s
WHERE EXISTS (
    SELECT 1 FROM dbo.vocabulary_sets vs WHERE vs.vocabulary_set_id = s.vocabulary_set_id
)
  AND NOT EXISTS (
    SELECT 1 FROM dbo.vocabulary_words vw
    WHERE vw.vocabulary_set_id = s.vocabulary_set_id
      AND LOWER(vw.normalized_text) = LOWER(s.normalized_text)
);

-- 3. Sync total_words count on affected vocabulary_sets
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

SELECT DB_NAME() AS migrated_db,
       (SELECT COUNT(*) FROM dbo.stages WHERE status = N'ACTIVE' AND board_rows = 5 AND board_cols = 7) AS active_5x7_stages,
       (SELECT COUNT(*) FROM dbo.vocabulary_words WHERE is_active = 1) AS total_active_vocab_words;
