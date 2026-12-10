package org.example.service;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Verified offline English lexicon & morphological analyzer sourced from en-wl/wordlist
 * (ESDB / SCOWLv2 + 12Dicts + hacker) with productive English inflection/derivation support
 * (-tion, -sion, -ing, -ed, -ly, -ment, -ness, -ful, -less, -able, -er, -est, plurals, and irregular past forms).
 */
@Service
public class EnglishLexiconService {

    private static final String LEXICON_RESOURCE = "lexicon/english-words.txt";
    private static final String COMMON_RESOURCE = "lexicon/common-words.txt";
    public static final int MAX_LEXICON_LENGTH = 15;
    public static final Set<String> TWO_LETTER_COMMON_WHITELIST = Set.of(
            "AM", "AN", "AS", "AT", "BE", "BY", "DO", "GO", "HE", "IF", "IN", "IS",
            "IT", "ME", "MY", "NO", "OF", "ON", "OR", "SO", "TO", "UP", "US", "WE"
    );

    public static final Map<String, String> IRREGULAR_PAST_TO_BASE = buildIrregularMap();

    /**
     * Explicit verified irregular nominalizations (-tion/-sion) whose English root cannot be
     * reconstructed safely by mechanical suffix stripping alone.
     */
    private static final Map<String, String> VERIFIED_TION_SION_TO_BASE = buildVerifiedTionSionMap();

    /**
     * Words ending in -ly that are NOT derived -ly adverbs (root words, -ly adjectives, verbs, nouns).
     * Prevents false positives such as ONLY->ON, EARLY->EAR, FRIENDLY->ADVERB_LY, LOVELY->ADVERB_LY.
     */
    private static final Set<String> NON_ADVERB_LY_EXCLUSIONS = Set.of(
            "ONLY", "EARLY", "ALLY", "RALLY", "SALLY", "TALLY", "BELLY", "BULLY", "FOLLY", "JELLY",
            "LILY", "HOLLY", "JOLLY", "CHILLY", "CURLY", "HILLY", "OILY", "UGLY", "SILLY", "HOLY",
            "DAILY", "WEEKLY", "MONTHLY", "YEARLY", "HOURLY", "NIGHTLY", "FORTNIGHTLY",
            "FRIENDLY", "LOVELY", "LONELY", "LIVELY", "LIKELY", "UNLIKELY", "DEADLY", "COSTLY",
            "TIMELY", "UNTIMELY", "ELDERLY", "KINDLY", "MANLY", "WOMANLY", "BROTHERLY", "MOTHERLY",
            "FATHERLY", "SISTERLY", "SCHOLARLY", "ORDERLY", "DISORDERLY", "WORLDLY", "HEAVENLY",
            "EARTHLY", "GHOSTLY", "COWARDLY", "BEASTLY", "GHASTLY", "HOMELY", "COMELY", "LOWLY",
            "STATELY", "PRINCELY", "KINGLY", "QUEENLY", "KNIGHTLY", "SAINTLY", "PRIESTLY", "SICKLY",
            "PRICKLY", "CRINKLY", "WRINKLY", "BUBBLY", "PEBBLY", "WOBBLY", "SCALY", "GRIZZLY",
            "MEALY", "BURLY", "SURLY", "PEARLY", "WOOLY", "WOOLLY", "FAMILY", "ANOMALY", "ITALY",
            "JULY", "REPLY", "APPLY", "SUPPLY", "IMPLY", "COMPLY", "MULTIPLY", "FLY", "RELY", "PLY",
            "SLY", "BUTTERFLY", "DRAGONFLY", "FIREFLY", "GADFLY", "HORSEFLY", "MAYFLY", "VALLEY",
            "VOLLEY", "TROLLEY", "ALLEY", "GALLEY", "MEDLEY", "PULLEY", "BARLEY", "PARSLEY", "POLY",
            "FULLY_RESERVED_NONE"
    );

    /**
     * Words ending in -ed that are root nouns/adjectives/verbs rather than regular -ed past inflections.
     * Prevents false positives such as WICKED->WICK, SACRED->SACR, HUNDRED->HUNDR.
     */
    private static final Set<String> NON_PAST_ED_EXCLUSIONS = Set.of(
            "WICKED", "SACRED", "NAKED", "RUGGED", "JAGGED", "RAGGED", "DOGGED", "CROOKED", "BELOVED",
            "HUNDRED", "KINDRED", "HATRED", "SHRED", "COED", "BIPED", "MOPED", "QUADRUPED",
            "BED", "RED", "FED", "LED", "WED", "SHED", "SLED", "BLED", "BRED", "FLED", "SPED",
            "FEED", "NEED", "SEED", "WEED", "DEED", "HEED", "REED", "SPEED", "BLEED", "BREED",
            "CREED", "GREED", "STEED", "TREAD", "BREAD", "DREAD", "SPREAD", "THREAD", "AHEAD",
            "INSTEAD", "STEAD", "WATERSHED", "BLOODSHED", "SEEDBED", "HOTBED", "RIVERBED",
            "PROCEED", "SUCCEED", "EXCEED", "INDEED", "STAMPEDE", "MED", "TED", "NED"
    );

    /**
     * Words ending in -ing that are lexicalized root nouns/verbs rather than productive V-ing inflections.
     * Prevents false positives such as MORNING->MORN, CEILING->CEIL, DARLING->DARL, NOTHING->NOTH.
     */
    private static final Set<String> NON_VERB_ING_EXCLUSIONS = Set.of(
            "MORNING", "EVENING", "CEILING", "DARLING", "NOTHING", "SOMETHING", "ANYTHING", "EVERYTHING",
            "KING", "RING", "SING", "WING", "BRING", "CLING", "FLING", "SLING", "STING", "SWING",
            "THING", "WRING", "SPRING", "STRING", "SHILLING", "SIBLING", "STERLING", "STARLING",
            "GOSLING", "DUCKLING", "SAPLING", "SEEDLING", "FLEDGLING", "EARTHLING", "WEAKLING",
            "YEARLING", "FOUNDLING", "LIGHTNING", "AWNING", "PUDDING", "WEDDING", "HERRING", "BOING",
            "VIKING", "DUMPLING", "OFFSPRING", "PLAYTHING", "EVERYTHING_NONE"
    );

    /**
     * Explicit valid short-stem -ing forms whose English verb root is 2–3 letters with spelling changes.
     */
    private static final Map<String, String> VERIFIED_SHORT_ING_TO_BASE = Map.of(
            "BEING", "BE",
            "DOING", "DO",
            "GOING", "GO",
            "DYING", "DIE",
            "LYING", "LIE",
            "TYING", "TIE",
            "SEEING", "SEE"
    );

    /**
     * Words ending in -tion/-sion that are lexicalized root nouns (not derived from a productive English verb stem).
     */
    private static final Set<String> NON_DERIVED_TION_SION_EXCLUSIONS = Set.of(
            "NATION", "STATION", "PASSION", "MISSION", "VERSION", "VISION", "PORTION", "MOTION",
            "NOTION", "POTION", "CAUTION", "FICTION", "FUNCTION", "SECTION", "OPTION", "REGION",
            "LEGION", "SESSION", "TENSION", "PENSION", "MANSION", "CUSHION", "FASHION", "QUESTION",
            "EMOTION", "POSITION", "TRADITION", "CONDITION", "MENTION", "FRACTION", "AUCTION",
            "BASTION", "CAPTION", "DICTION", "FRICTION", "JUNCTION", "SANCTION", "SUCTION",
            "TRACTION", "TUITION", "LOTION", "RATION", "LESION", "FUSION", "TORSION", "VERSIONING"
    );

    public record MorphologyAnalysis(
            String normalizedWord,
            String rootCandidate,
            String formCode,
            String vietnameseTag,
            String suffix,
            boolean derived,
            boolean verified,
            String confidence
    ) {
        public MorphologyAnalysis(
                String normalizedWord,
                String rootCandidate,
                String formCode,
                String vietnameseTag,
                String suffix,
                boolean derived
        ) {
            this(
                    normalizedWord,
                    rootCandidate,
                    formCode,
                    vietnameseTag,
                    suffix,
                    derived,
                    derived && rootCandidate != null,
                    (derived && rootCandidate != null) ? "VERIFIED" : ("UNVERIFIED".equals(formCode) ? "UNVERIFIED" : "BASE")
            );
        }
    }

    private final Set<String> words;
    private final Set<String> commonWords;
    private final boolean productiveMorphologyEnabled;

    public EnglishLexiconService() {
        this.words = loadWordsFromClasspath(LEXICON_RESOURCE, Set.of("LEARN", "RAID", "CLUE", "WORD", "GAME", "BATTLE", "TIME", "WATER", "BOOK", "LIGHT", "SWORD", "KNIGHT"));
        this.commonWords = loadWordsFromClasspath(COMMON_RESOURCE, Set.of("LEARN", "WORD", "GAME", "TIME", "WATER", "BOOK", "LIGHT"));
        this.productiveMorphologyEnabled = this.words.size() > 1000;
    }

    public EnglishLexiconService(Set<String> customWords) {
        Set<String> normalized = new HashSet<>();
        if (customWords != null) {
            for (String w : customWords) {
                String clean = normalize(w);
                if ((clean.length() >= 3 && clean.length() <= MAX_LEXICON_LENGTH) || TWO_LETTER_COMMON_WHITELIST.contains(clean)) {
                    normalized.add(clean);
                }
            }
        }
        this.words = Collections.unmodifiableSet(normalized);
        this.commonWords = this.words;
        this.productiveMorphologyEnabled = this.words.size() > 1000;
    }

    public boolean isValidEnglishWord(String word) {
        String normalized = normalize(word);
        if (normalized.length() == 2) {
            return TWO_LETTER_COMMON_WHITELIST.contains(normalized);
        }
        if (normalized.length() < 3 || normalized.length() > MAX_LEXICON_LENGTH) {
            return false;
        }
        if (words.contains(normalized)) {
            return true;
        }
        if (!productiveMorphologyEnabled) {
            return false;
        }
        if (IRREGULAR_PAST_TO_BASE.containsKey(normalized)) {
            return true;
        }
        MorphologyAnalysis analysis = analyzeMorphology(normalized);
        return analysis.verified() && analysis.derived() && analysis.rootCandidate() != null && words.contains(analysis.rootCandidate());
    }

    public boolean isCommonEnglishWord(String word) {
        String normalized = normalize(word);
        if (normalized.length() == 2) {
            return TWO_LETTER_COMMON_WHITELIST.contains(normalized);
        }
        return normalized.length() >= 3 && normalized.length() <= MAX_LEXICON_LENGTH && commonWords.contains(normalized);
    }

    /**
     * Analyzes English inflections & derivations with strict evidence checks and curated false-positive exclusions.
     * Words that cannot be classified confidently return BASE (if known root word) or UNVERIFIED (if unknown),
     * with verified=false so authoritative combat never invents an unverified bonus.
     */
    public MorphologyAnalysis analyzeMorphology(String rawWord) {
        return analyzeMorphology(rawWord, null);
    }

    /**
     * Analyzes English morphology and cross-checks against verified SQL VocabularyWord part-of-speech metadata
     * when available (e.g., blocking ADVERB_LY if DB confirms the word is an adjective or noun).
     */
    public MorphologyAnalysis analyzeMorphology(String rawWord, String dbPartOfSpeech) {
        String w = normalize(rawWord);
        if (w.length() < 3) {
            boolean knownShort = TWO_LETTER_COMMON_WHITELIST.contains(w);
            return new MorphologyAnalysis(w, null, knownShort ? "BASE" : "UNVERIFIED", null, "", false, false,
                    knownShort ? "BASE" : "UNVERIFIED");
        }

        String posNorm = normalizePosCategory(dbPartOfSpeech);

        String irregularBase = IRREGULAR_PAST_TO_BASE.get(w);
        if (irregularBase != null && !"NOUN".equals(posNorm)) {
            return new MorphologyAnalysis(w, irregularBase, "PAST_IRREGULAR", "Quá khứ bất quy tắc", "", true, true, "VERIFIED");
        }

        // Verified -tion / -sion nominalizations (ONLY when real English word + verified stem!)
        if (w.length() >= 6 && (w.endsWith("TION") || w.endsWith("SION"))
                && !NON_DERIVED_TION_SION_EXCLUSIONS.contains(w)
                && (!productiveMorphologyEnabled || words.contains(w))) {
            String suffix = w.endsWith("TION") ? "-tion" : "-sion";
            String curatedBase = VERIFIED_TION_SION_TO_BASE.get(w);
            if (curatedBase != null && (!productiveMorphologyEnabled || words.contains(curatedBase))) {
                return new MorphologyAnalysis(w, curatedBase, "NOUN_TION", "Danh từ -tion/-sion", suffix, true, true, "VERIFIED");
            }
            List<String> stems = new ArrayList<>();
            if (w.endsWith("ATION") && w.length() >= 7) {
                String stem = w.substring(0, w.length() - 5);
                stems.add(stem + "E");     // COMPILATION -> COMPILE, CREATION -> CREATE
                stems.add(stem + "ATE");   // AUTOMATION -> AUTOMATE, VALIDATION -> VALIDATE
                stems.add(stem);           // INFORMATION -> INFORM
            } else if (w.endsWith("ITION") && w.length() >= 7) {
                String stem = w.substring(0, w.length() - 5);
                stems.add(stem + "E");     // DEFINITION -> DEFINE
                stems.add(stem);
            } else if (w.endsWith("TION")) {
                String stem = w.substring(0, w.length() - 4);
                stems.add(stem + "T");     // CONNECTION -> CONNECT, PROTECTION -> PROTECT, ACTION -> ACT
                stems.add(stem + "TE");    // EXECUTION -> EXECUTE
                stems.add(stem + "E");
                stems.add(stem);
            } else if (w.endsWith("SION")) {
                String stem = w.substring(0, w.length() - 4);
                stems.add(stem + "DE");    // DECISION -> DECIDE, EXPANSION -> EXPAND
                stems.add(stem + "D");
                stems.add(stem + "SE");
                stems.add(stem + "S");     // EXPRESSION -> EXPRESS
                stems.add(stem + "T");
            }
            String matched = pickKnownStem(stems, 3);
            if (matched != null) {
                return new MorphologyAnalysis(w, matched, "NOUN_TION", "Danh từ -tion/-sion", suffix, true, true, "VERIFIED");
            }
            // V1 strict fix: NEVER return NOUN_TION when no verified stem is found! Fall through to BASE / UNVERIFIED.
        }

        // -ING (present participle / gerund — real English word + verified stem)
        if (w.length() >= 5 && w.endsWith("ING")
                && !NON_VERB_ING_EXCLUSIONS.contains(w)
                && (!productiveMorphologyEnabled || words.contains(w))) {
            String shortIngBase = VERIFIED_SHORT_ING_TO_BASE.get(w);
            if (shortIngBase != null) {
                return new MorphologyAnalysis(w, shortIngBase, "VERB_ING", "Động từ / V-ing", "-ing", true, true, "VERIFIED");
            }
            String stem = w.substring(0, w.length() - 3);
            List<String> stems = new ArrayList<>();
            stems.add(stem);               // BUILDING -> BUILD, LEARNING -> LEARN
            stems.add(stem + "E");         // COMPILING -> COMPILE, CREATING -> CREATE
            if (stem.length() >= 4 && stem.charAt(stem.length() - 1) == stem.charAt(stem.length() - 2)) {
                stems.add(stem.substring(0, stem.length() - 1)); // RUNNING -> RUN, DEBUGGING -> DEBUG
            }
            String matched = pickKnownStem(stems, 3);
            if (matched != null) {
                return new MorphologyAnalysis(w, matched, "VERB_ING", "Động từ / V-ing", "-ing", true, true, "VERIFIED");
            }
        }

        // -ED / -IED (regular past tense / past participle — real English word + verified stem)
        if (w.length() >= 4 && w.endsWith("ED")
                && !NON_PAST_ED_EXCLUSIONS.contains(w)
                && !"NOUN".equals(posNorm)
                && (!productiveMorphologyEnabled || words.contains(w))) {
            List<String> stems = new ArrayList<>();
            if (w.endsWith("IED") && w.length() >= 5) {
                stems.add(w.substring(0, w.length() - 3) + "Y"); // APPLIED -> APPLY, VERIFIED -> VERIFY
            }
            String stem = w.substring(0, w.length() - 2);
            stems.add(stem);               // DEVELOPED -> DEVELOP, CONNECTED -> CONNECT
            stems.add(stem + "E");         // COMPILED -> COMPILE, CREATED -> CREATE
            if (stem.length() >= 4 && stem.charAt(stem.length() - 1) == stem.charAt(stem.length() - 2)) {
                stems.add(stem.substring(0, stem.length() - 1)); // STOPPED -> STOP
            }
            String matched = pickKnownStem(stems, 3);
            if (matched != null) {
                return new MorphologyAnalysis(w, matched, "PAST_ED", "Quá khứ / Phân từ -ed", "-ed", true, true, "VERIFIED");
            }
        }

        // -LY / -ILY (derived adverbs ONLY — blocks ONLY, EARLY, -ly adjectives, and DB non-adverbs)
        if (w.length() >= 5 && w.endsWith("LY")
                && !NON_ADVERB_LY_EXCLUSIONS.contains(w)
                && !"ADJECTIVE".equals(posNorm)
                && !"NOUN".equals(posNorm)
                && !"VERB".equals(posNorm)) {
            List<String> stems = new ArrayList<>();
            if (w.endsWith("ILY") && w.length() >= 6) {
                stems.add(w.substring(0, w.length() - 3) + "Y"); // HAPPILY -> HAPPY, EASILY -> EASY
            }
            if (w.endsWith("ALLY") && w.length() >= 7) {
                stems.add(w.substring(0, w.length() - 2));       // NATURALLY -> NATURAL
                stems.add(w.substring(0, w.length() - 4));       // BASICALLY -> BASIC
            }
            String stem = w.substring(0, w.length() - 2);
            stems.add(stem);               // QUICKLY -> QUICK, SAFELY -> SAFE, STRONGLY -> STRONG
            stems.add(stem + "E");         // SIMPLY -> SIMPLE, GENTLY -> GENTLE
            stems.add(stem + "L");         // FULLY -> FULL
            String matched = pickKnownStem(stems, 3);
            // Extra safeguard: in full lexicon mode, require the derived -ly word itself to exist in SCOWL or DB POS=ADVERB
            // so random noun+ly coinages cannot falsely qualify as verified adverbs.
            boolean adverbRecognized = !productiveMorphologyEnabled || words.contains(w) || "ADVERB".equals(posNorm);
            if (matched != null && adverbRecognized) {
                return new MorphologyAnalysis(w, matched, "ADVERB_LY", "Trạng từ -ly", "-ly", true, true, "VERIFIED");
            }
        }

        // -MENT / -NESS / -FUL / -LESS / -ABLE / -IBLE
        String[][] derivSuffixes = {
                {"MENT", "NOUN_MENT", "Danh từ -ment"},
                {"NESS", "NOUN_NESS", "Danh từ -ness"},
                {"FUL", "ADJ_FUL", "Tính từ -ful"},
                {"LESS", "ADJ_LESS", "Tính từ -less"},
                {"ABLE", "ADJ_ABLE", "Tính từ -able"},
                {"IBLE", "ADJ_IBLE", "Tính từ -ible"}
        };
        for (String[] spec : derivSuffixes) {
            String suf = spec[0];
            if (w.length() >= suf.length() + 3 && w.endsWith(suf)
                    && (!productiveMorphologyEnabled || words.contains(w))) {
                String stem = w.substring(0, w.length() - suf.length());
                List<String> stems = new ArrayList<>();
                stems.add(stem);
                stems.add(stem + "E");
                if (stem.endsWith("I") && stem.length() >= 3) {
                    stems.add(stem.substring(0, stem.length() - 1) + "Y"); // HAPPINESS -> HAPPY, RELIABLE -> RELY
                }
                String matched = pickKnownStem(stems, 3);
                if (matched != null) {
                    return new MorphologyAnalysis(w, matched, spec[1], spec[2], "-" + suf.toLowerCase(Locale.ROOT), true, true, "VERIFIED");
                }
            }
        }

        // -EST / -ER (comparative / superlative / agent noun)
        if (w.length() >= 6 && w.endsWith("EST")) {
            String stem = w.substring(0, w.length() - 3);
            List<String> stems = new ArrayList<>();
            if (w.endsWith("IEST") && w.length() >= 6) stems.add(w.substring(0, w.length() - 4) + "Y");
            stems.add(stem);
            stems.add(stem + "E");
            if (stem.length() >= 4 && stem.charAt(stem.length() - 1) == stem.charAt(stem.length() - 2)) {
                stems.add(stem.substring(0, stem.length() - 1));
            }
            String matched = pickKnownStem(stems, 3);
            if (matched != null && (!productiveMorphologyEnabled || words.contains(w))) {
                return new MorphologyAnalysis(w, matched, "SUPERLATIVE_EST", "So sánh nhất -est", "-est", true, true, "VERIFIED");
            }
        }
        if (w.length() >= 5 && w.endsWith("ER")) {
            String stem = w.substring(0, w.length() - 2);
            List<String> stems = new ArrayList<>();
            if (w.endsWith("IER") && w.length() >= 5) stems.add(w.substring(0, w.length() - 3) + "Y");
            stems.add(stem);
            stems.add(stem + "E");
            if (stem.length() >= 4 && stem.charAt(stem.length() - 1) == stem.charAt(stem.length() - 2)) {
                stems.add(stem.substring(0, stem.length() - 1));
            }
            String matched = pickKnownStem(stems, 3);
            if (matched != null && (!productiveMorphologyEnabled || words.contains(w))) {
                return new MorphologyAnalysis(w, matched, "FORM_ER", "Dạng -er", "-er", true, true, "VERIFIED");
            }
        }

        // Plurals / 3rd-person singular (-IES / -ES / -S)
        if (w.length() >= 4 && w.endsWith("S") && !w.endsWith("SS")
                && (!productiveMorphologyEnabled || words.contains(w))) {
            List<String> stems = new ArrayList<>();
            if (w.endsWith("IES") && w.length() >= 5) {
                stems.add(w.substring(0, w.length() - 3) + "Y"); // QUERIES -> QUERY
            }
            if (w.endsWith("ES") && w.length() >= 5) {
                stems.add(w.substring(0, w.length() - 2));       // PATCHES -> PATCH
            }
            stems.add(w.substring(0, w.length() - 1));           // KNIGHTS -> KNIGHT
            String matched = pickKnownStem(stems, 3);
            if (matched != null) {
                return new MorphologyAnalysis(w, matched, "PLURAL_S", "Số nhiều / Ngôi 3 -s", "-s", true, true, "VERIFIED");
            }
        }

        if (words.contains(w)) {
            return new MorphologyAnalysis(w, null, "BASE", null, "", false, false, "BASE");
        }
        return new MorphologyAnalysis(w, null, "UNVERIFIED", null, "", false, false, "UNVERIFIED");
    }

    private String pickKnownStem(List<String> candidates, int minStemLen) {
        int floor = Math.max(3, minStemLen);
        for (String cand : candidates) {
            if (cand != null && cand.length() >= floor && words.contains(cand)) {
                return cand;
            }
        }
        return null;
    }

    private static String normalizePosCategory(String rawPos) {
        if (rawPos == null || rawPos.isBlank()) {
            return "";
        }
        String p = rawPos.trim().toLowerCase(Locale.ROOT);
        if (p.startsWith("adj")) return "ADJECTIVE";
        if (p.startsWith("adv")) return "ADVERB";
        if (p.startsWith("n.") || p.equals("n") || p.startsWith("noun")) return "NOUN";
        if (p.startsWith("v.") || p.equals("v") || p.startsWith("verb")) return "VERB";
        return "";
    }

    public int size() {
        return words.size();
    }

    public int commonSize() {
        return commonWords.size();
    }

    public static String normalize(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replaceAll("[^A-Za-z]", "").toUpperCase(Locale.ROOT);
    }

    private Set<String> loadWordsFromClasspath(String path, Set<String> fallback) {
        ClassPathResource resource = new ClassPathResource(path);
        if (!resource.exists()) {
            return fallback;
        }
        Set<String> loaded = new HashSet<>(86000);
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                String token = line.trim().toUpperCase(Locale.ROOT);
                if (((token.length() >= 3 && token.length() <= MAX_LEXICON_LENGTH) || TWO_LETTER_COMMON_WHITELIST.contains(token))
                        && token.matches("^[A-Z]+$")) {
                    loaded.add(token);
                }
            }
        } catch (IOException e) {
            return fallback;
        }
        loaded.addAll(IRREGULAR_PAST_TO_BASE.keySet());
        return Collections.unmodifiableSet(loaded);
    }

    private static Map<String, String> buildIrregularMap() {
        Map<String, String> m = new HashMap<>();
        String[][] pairs = {
                {"WENT", "GO"}, {"GONE", "GO"}, {"BUILT", "BUILD"}, {"WROTE", "WRITE"}, {"WRITTEN", "WRITE"},
                {"SPOKE", "SPEAK"}, {"SPOKEN", "SPEAK"}, {"TAUGHT", "TEACH"}, {"THOUGHT", "THINK"},
                {"BROUGHT", "BRING"}, {"CAUGHT", "CATCH"}, {"FOUND", "FIND"}, {"KNEW", "KNOW"}, {"KNOWN", "KNOW"},
                {"GAVE", "GIVE"}, {"GIVEN", "GIVE"}, {"TOOK", "TAKE"}, {"TAKEN", "TAKE"}, {"DROVE", "DRIVE"},
                {"DRIVEN", "DRIVE"}, {"CHOSE", "CHOOSE"}, {"CHOSEN", "CHOOSE"}, {"BROKE", "BREAK"}, {"BROKEN", "BREAK"},
                {"FROZE", "FREEZE"}, {"FROZEN", "FREEZE"}, {"BEGAN", "BEGIN"}, {"BEGUN", "BEGIN"},
                {"SWAM", "SWIM"}, {"SWUM", "SWIM"}, {"FLEW", "FLY"}, {"FLOWN", "FLY"}, {"GREW", "GROW"}, {"GROWN", "GROW"},
                {"DREW", "DRAW"}, {"DRAWN", "DRAW"}, {"FELL", "FALL"}, {"FALLEN", "FALL"}, {"HELD", "HOLD"},
                {"KEPT", "KEEP"}, {"LEFT", "LEAVE"}, {"LOST", "LOSE"}, {"MADE", "MAKE"}, {"MEANT", "MEAN"},
                {"MET", "MEET"}, {"PAID", "PAY"}, {"RAN", "RUN"}, {"SAID", "SAY"}, {"SAW", "SEE"}, {"SEEN", "SEE"},
                {"SENT", "SEND"}, {"SLEPT", "SLEEP"}, {"SOLD", "SELL"}, {"SPENT", "SPEND"}, {"STOOD", "STAND"},
                {"TOLD", "TELL"}, {"UNDERSTOOD", "UNDERSTAND"}, {"WON", "WIN"}, {"WORE", "WEAR"}, {"WORN", "WEAR"},
                {"SANG", "SING"}, {"SUNG", "SING"}, {"SHONE", "SHINE"}, {"SHOT", "SHOOT"}, {"SAT", "SIT"},
                {"STRUCK", "STRIKE"}, {"THREW", "THROW"}, {"THROWN", "THROW"}, {"WOKE", "WAKE"}, {"WOKEN", "WAKE"},
                {"BOUGHT", "BUY"}, {"FOUGHT", "FIGHT"}, {"SOUGHT", "SEEK"}, {"FORGOT", "FORGET"}, {"FORGOTTEN", "FORGET"},
                {"BECAME", "BECOME"}, {"CAME", "COME"}, {"DID", "DO"}, {"DONE", "DO"}, {"ATE", "EAT"}, {"EATEN", "EAT"},
                {"GOT", "GET"}, {"GOTTEN", "GET"}, {"HAD", "HAVE"}, {"HEARD", "HEAR"}, {"LED", "LEAD"}, {"LIT", "LIGHT"},
                {"PROVEN", "PROVE"}, {"ROSE", "RISE"}, {"RISEN", "RISE"}, {"SHOWN", "SHOW"}
        };
        for (String[] p : pairs) {
            m.put(p[0], p[1]);
        }
        return Collections.unmodifiableMap(m);
    }

    private static Map<String, String> buildVerifiedTionSionMap() {
        Map<String, String> m = new HashMap<>();
        String[][] pairs = {
                {"SOLUTION", "SOLVE"}, {"DECISION", "DECIDE"}, {"DESCRIPTION", "DESCRIBE"},
                {"SUBSCRIPTION", "SUBSCRIBE"}, {"CONSUMPTION", "CONSUME"}, {"ASSUMPTION", "ASSUME"},
                {"PERCEPTION", "PERCEIVE"}, {"RECEPTION", "RECEIVE"}, {"CONCEPTION", "CONCEIVE"},
                {"EXPLANATION", "EXPLAIN"}, {"PRODUCTION", "PRODUCE"}, {"REDUCTION", "REDUCE"},
                {"INTRODUCTION", "INTRODUCE"}, {"DESTRUCTION", "DESTROY"}, {"CONSTRUCTION", "CONSTRUCT"},
                {"COMPETITION", "COMPETE"}, {"REPETITION", "REPEAT"}, {"RECOGNITION", "RECOGNIZE"},
                {"APPLICATION", "APPLY"}, {"MULTIPLICATION", "MULTIPLY"}, {"CLASSIFICATION", "CLASSIFY"},
                {"VERIFICATION", "VERIFY"}, {"NOTIFICATION", "NOTIFY"}, {"MODIFICATION", "MODIFY"},
                {"SIMPLIFICATION", "SIMPLIFY"}, {"SPECIFICATION", "SPECIFY"}, {"QUALIFICATION", "QUALIFY"},
                {"IDENTIFICATION", "IDENTIFY"}, {"JUSTIFICATION", "JUSTIFY"}, {"CERTIFICATION", "CERTIFY"},
                {"CLARIFICATION", "CLARIFY"}, {"OPTIMIZATION", "OPTIMIZE"}, {"ORGANIZATION", "ORGANIZE"},
                {"AUTHORIZATION", "AUTHORIZE"}, {"SYNCHRONIZATION", "SYNCHRONIZE"}, {"INITIALIZATION", "INITIALIZE"},
                {"SERIALIZATION", "SERIALIZE"}, {"VISUALIZATION", "VISUALIZE"}, {"AUTHENTICATION", "AUTHENTICATE"},
                {"COMMUNICATION", "COMMUNICATE"}, {"COLLABORATION", "COLLABORATE"}, {"INNOVATION", "INNOVATE"},
                {"MIGRATION", "MIGRATE"}, {"AUTOMATION", "AUTOMATE"}, {"VALIDATION", "VALIDATE"},
                {"OPERATION", "OPERATE"}, {"GENERATION", "GENERATE"}, {"TRANSLATION", "TRANSLATE"},
                {"EVALUATION", "EVALUATE"}, {"INTEGRATION", "INTEGRATE"}, {"NAVIGATION", "NAVIGATE"},
                {"ACTIVATION", "ACTIVATE"}, {"DECORATION", "DECORATE"}, {"CELEBRATION", "CELEBRATE"},
                {"CONFIGURATION", "CONFIGURE"}, {"PRESENTATION", "PRESENT"}, {"OBSERVATION", "OBSERVE"},
                {"CONSERVATION", "CONSERVE"}, {"PRESERVATION", "PRESERVE"}, {"RESERVATION", "RESERVE"},
                {"INSPIRATION", "INSPIRE"}, {"EXPLORATION", "EXPLORE"}, {"EXPANSION", "EXPAND"},
                {"EXTENSION", "EXTEND"}, {"COMPREHENSION", "COMPREHEND"}, {"SUSPENSION", "SUSPEND"},
                {"CONVERSION", "CONVERT"}, {"INVERSION", "INVERT"}, {"EXPRESSION", "EXPRESS"},
                {"COMPRESSION", "COMPRESS"}, {"PROGRESSION", "PROGRESS"}, {"REGRESSION", "REGRESS"},
                {"IMPRESSION", "IMPRESS"}, {"DISCUSSION", "DISCUSS"}, {"PERMISSION", "PERMIT"},
                {"SUBMISSION", "SUBMIT"}, {"TRANSMISSION", "TRANSMIT"}, {"ADMISSION", "ADMIT"},
                {"EMISSION", "EMIT"}, {"OMISSION", "OMIT"}, {"COMMISSION", "COMMIT"},
                {"COLLISION", "COLLIDE"}, {"DIVISION", "DIVIDE"}, {"PROVISION", "PROVIDE"},
                {"REVISION", "REVISE"}, {"SUPERVISION", "SUPERVISE"}, {"CONCLUSION", "CONCLUDE"},
                {"EXCLUSION", "EXCLUDE"}, {"INCLUSION", "INCLUDE"}, {"CONFUSION", "CONFUSE"},
                {"DIFFUSION", "DIFFUSE"}, {"INVASION", "INVADE"}, {"EVASION", "EVADE"},
                {"PERSUASION", "PERSUADE"}, {"EXPLOSION", "EXPLODE"}, {"EROSION", "ERODE"},
                {"CORROSION", "CORRODE"}, {"ENCRYPTION", "ENCRYPT"}, {"COMPILATION", "COMPILE"},
                {"CONNECTION", "CONNECT"}, {"PROTECTION", "PROTECT"}, {"EXECUTION", "EXECUTE"},
                {"CREATION", "CREATE"}, {"ACTION", "ACT"}
        };
        for (String[] p : pairs) {
            m.put(p[0], p[1]);
        }
        return Collections.unmodifiableMap(m);
    }
}
