/**
 * Reference + curriculum seed data.
 *
 * Topic outlines are DRAFTS based on each country's national framework structure.
 * They are stored with review_status = 'draft' and shown as "pending educator review"
 * until a qualified educator approves them.
 *
 * Adding a language or country = add rows here (or directly in the DB) + a message file.
 */

export type LanguageStatus = "active" | "beta" | "planned";

export const LANGUAGES: {
  code: string;
  name: string;
  native_name: string;
  status: LanguageStatus;
  tts_lang: string | null;
}[] = [
  // MVP languages
  { code: "en", name: "English", native_name: "English", status: "active", tts_lang: "en" },
  { code: "ha", name: "Hausa", native_name: "Hausa", status: "beta", tts_lang: "ha" },
  { code: "yo", name: "Yoruba", native_name: "Yorùbá", status: "beta", tts_lang: "yo" },
  { code: "ig", name: "Igbo", native_name: "Igbo", status: "beta", tts_lang: "ig" },
  { code: "ss", name: "siSwati", native_name: "siSwati", status: "beta", tts_lang: "ss" },
  // Planned (PRD §5.3) — added in phases
  { code: "pcm", name: "Nigerian Pidgin", native_name: "Naijá", status: "planned", tts_lang: null },
  { code: "bin", name: "Edo", native_name: "Ẹ̀dó", status: "planned", tts_lang: null },
  { code: "sw", name: "Swahili", native_name: "Kiswahili", status: "planned", tts_lang: "sw" },
  { code: "suk", name: "Sukuma", native_name: "Kisukuma", status: "planned", tts_lang: null },
  { code: "chaga", name: "Chaga", native_name: "Kichagga", status: "planned", tts_lang: null },
  { code: "kde", name: "Makonde", native_name: "Chimakonde", status: "planned", tts_lang: null },
  { code: "hay", name: "Haya", native_name: "Ekihaya", status: "planned", tts_lang: null },
  { code: "rw", name: "Kinyarwanda", native_name: "Ikinyarwanda", status: "planned", tts_lang: "rw" },
  { code: "fr", name: "French", native_name: "Français", status: "planned", tts_lang: "fr" },
  { code: "rn", name: "Kirundi", native_name: "Ikirundi", status: "planned", tts_lang: null },
  { code: "zu", name: "isiZulu", native_name: "isiZulu", status: "planned", tts_lang: "zu" },
  { code: "ts", name: "Xitsonga", native_name: "Xitsonga", status: "planned", tts_lang: null },
  { code: "af", name: "Afrikaans", native_name: "Afrikaans", status: "planned", tts_lang: "af" },
  { code: "pt", name: "Portuguese", native_name: "Português", status: "planned", tts_lang: "pt" },
  { code: "so", name: "Somali", native_name: "Soomaali", status: "planned", tts_lang: "so" },
  { code: "maay", name: "Af-Maay", native_name: "Af-Maay", status: "planned", tts_lang: null },
  { code: "ar", name: "Arabic", native_name: "العربية", status: "planned", tts_lang: "ar" },
  { code: "om", name: "Oromo", native_name: "Afaan Oromoo", status: "planned", tts_lang: null },
  { code: "chimwiini", name: "Chimwiini", native_name: "Chimwiini", status: "planned", tts_lang: null },
];

export const COUNTRIES = [
  { code: "NG", name: "Nigeria", currency: "NGN", curriculum_name: "NERDC Universal Basic Education Curriculum", sort: 1,
    languages: ["en", "ha", "yo", "ig", "pcm", "bin"] },
  { code: "TZ", name: "Tanzania", currency: "TZS", curriculum_name: "Tanzania Institute of Education (TIE) Curriculum", sort: 2,
    languages: ["en", "sw", "suk", "chaga", "kde", "hay"] },
  { code: "RW", name: "Rwanda", currency: "RWF", curriculum_name: "Rwanda Basic Education Board Competence-Based Curriculum", sort: 3,
    languages: ["en", "rw", "sw", "fr", "rn"] },
  { code: "SZ", name: "Eswatini", currency: "SZL", curriculum_name: "Eswatini National Curriculum", sort: 4,
    languages: ["en", "ss", "zu", "ts", "af", "pt"] },
  { code: "SO", name: "Somalia", currency: "USD", curriculum_name: "Somalia National Curriculum Framework", sort: 5,
    languages: ["en", "so", "maay", "ar", "om", "chimwiini"] },
] as const;

export const SUBJECTS = [
  { id: "math", name: "Mathematics", icon: "🔢" },
  { id: "english", name: "English", icon: "📖" },
];

/** Each country's level structure, mapped to an equivalent "grade band" (1–9) used to pick topics. */
type LevelDef = { id: string; name: string; stage: "primary" | "secondary"; band: number };
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

export const LEVELS: Record<string, LevelDef[]> = {
  NG: [
    ...range(6).map((i) => ({ id: `NG-P${i}`, name: `Primary ${i}`, stage: "primary" as const, band: i })),
    ...range(3).map((i) => ({ id: `NG-JSS${i}`, name: `JSS ${i}`, stage: "secondary" as const, band: 6 + i })),
  ],
  TZ: [
    ...range(7).map((i) => ({ id: `TZ-S${i}`, name: `Standard ${i}`, stage: "primary" as const, band: i })),
    ...range(2).map((i) => ({ id: `TZ-F${i}`, name: `Form ${i}`, stage: "secondary" as const, band: 7 + i })),
  ],
  RW: [
    ...range(6).map((i) => ({ id: `RW-P${i}`, name: `P${i}`, stage: "primary" as const, band: i })),
    ...range(3).map((i) => ({ id: `RW-S${i}`, name: `S${i}`, stage: "secondary" as const, band: 6 + i })),
  ],
  SZ: [
    ...range(7).map((i) => ({ id: `SZ-G${i}`, name: `Grade ${i}`, stage: "primary" as const, band: i })),
    ...range(3).map((i) => ({ id: `SZ-F${i}`, name: `Form ${i}`, stage: "secondary" as const, band: Math.min(7 + i, 9) })),
  ],
  SO: [
    ...range(8).map((i) => ({ id: `SO-G${i}`, name: `Grade ${i}`, stage: "primary" as const, band: i })),
    ...range(2).map((i) => ({ id: `SO-F${i}`, name: `Form ${i}`, stage: "secondary" as const, band: 9 })),
  ],
};

type TopicDef = { title: string; objectives: string[]; sample_key?: string };

const t = (title: string, objectives: string[], sample_key?: string): TopicDef => ({ title, objectives, sample_key });

/** Topic bank by grade band. Index 0–1 are on the Free plan; the rest are Premium. */
export const TOPIC_BANK: Record<"math" | "english", Record<number, TopicDef[]>> = {
  math: {
    1: [t("Counting 1 to 20", ["Count objects up to 20", "Read and write numbers to 20"]),
        t("Addition within 10", ["Add two numbers with a total up to 10"]),
        t("Subtraction within 10", ["Take away from numbers up to 10"]),
        t("Shapes around us", ["Name circles, squares, triangles and rectangles"])],
    2: [t("Place value to 100", ["Identify tens and ones"]),
        t("Addition up to 100", ["Add two-digit numbers"]),
        t("Subtraction up to 100", ["Subtract two-digit numbers"]),
        t("Measuring length", ["Measure in centimetres and metres"])],
    3: [t("Multiplication tables (2, 5, 10)", ["Recall the 2, 5 and 10 times tables"]),
        t("Division as sharing", ["Share objects equally"]),
        t("Money", ["Add and subtract amounts of money"]),
        t("Telling the time", ["Read time to the half and quarter hour"])],
    4: [t("Fractions", ["Understand a fraction as part of a whole", "Name numerator and denominator", "Compare fractions with the same denominator"], "fractions"),
        t("Multiplying 2-digit numbers", ["Multiply a 2-digit number by a 1-digit number"]),
        t("Perimeter", ["Find the perimeter of simple shapes"]),
        t("Data in tables", ["Read and make simple tables and pictograms"])],
    5: [t("Decimals", ["Understand tenths and hundredths"]),
        t("Factors and multiples", ["Find factors and multiples of whole numbers"]),
        t("Area of rectangles", ["Calculate area using length × width"]),
        t("Angles", ["Identify acute, right and obtuse angles"])],
    6: [t("Percentages", ["Convert between fractions, decimals and percentages"]),
        t("Ratio", ["Share quantities in a given ratio"]),
        t("Volume of cuboids", ["Calculate volume using l × w × h"]),
        t("Averages (mean)", ["Find the mean of a set of numbers"])],
    7: [t("Integers (negative numbers)", ["Order and add positive and negative numbers"]),
        t("Algebraic expressions", ["Simplify expressions by collecting like terms"]),
        t("Simple equations", ["Solve one-step and two-step equations"]),
        t("Triangles", ["Use angle facts in triangles"])],
    8: [t("Linear equations", ["Solve linear equations with unknowns on both sides"]),
        t("Indices", ["Apply the laws of indices"]),
        t("Probability", ["Calculate simple probabilities"]),
        t("Pythagoras' theorem", ["Find missing sides of right-angled triangles"])],
    9: [t("Simultaneous equations", ["Solve two linear equations together"]),
        t("Quadratic expressions", ["Expand and factorise quadratics"]),
        t("Statistics", ["Find mean, median and mode; draw charts"]),
        t("Introduction to trigonometry", ["Use sine, cosine and tangent in right-angled triangles"])],
  },
  english: {
    1: [t("Letters and sounds", ["Recognise letters and their sounds"]),
        t("Simple words", ["Read and write simple three-letter words"]),
        t("Greetings", ["Greet people politely in English"]),
        t("Naming things", ["Name everyday objects"])],
    2: [t("Sentences", ["Build simple sentences"]),
        t("Capital letters and full stops", ["Start sentences with capitals and end with full stops"]),
        t("Reading short stories", ["Read and retell a short story"]),
        t("Opposites", ["Use simple opposites like big/small"])],
    3: [t("Verbs: action words", ["Identify verbs in sentences"]),
        t("Plurals", ["Change singular nouns to plural"]),
        t("Reading comprehension", ["Answer questions about a passage"]),
        t("Describing words", ["Use adjectives to describe"])],
    4: [t("Nouns: naming words", ["Identify nouns", "Tell proper nouns from common nouns"], "nouns"),
        t("Adjectives", ["Use adjectives to describe nouns"]),
        t("Reading comprehension", ["Find main ideas in a passage"]),
        t("Letter writing", ["Write a friendly letter"])],
    5: [t("Pronouns", ["Replace nouns with pronouns"]),
        t("Past and present tense", ["Use simple past and present tense correctly"]),
        t("Composition", ["Write a short composition"]),
        t("Punctuation", ["Use commas, question marks and exclamation marks"])],
    6: [t("Adverbs", ["Use adverbs to describe actions"]),
        t("Direct and reported speech", ["Change direct speech to reported speech"]),
        t("Comprehension and vocabulary", ["Use context to work out new words"]),
        t("Essay writing", ["Plan and write a narrative essay"])],
    7: [t("Parts of speech", ["Identify the eight parts of speech"]),
        t("Active and passive voice", ["Change sentences between active and passive"]),
        t("Summary writing", ["Summarise a passage in your own words"]),
        t("Formal letters", ["Write a formal letter"])],
    8: [t("Clauses", ["Identify main and subordinate clauses"]),
        t("Figures of speech", ["Recognise similes, metaphors and personification"]),
        t("Argumentative essays", ["Write a balanced argument"]),
        t("Introduction to literature", ["Discuss characters and themes"])],
    9: [t("Sentence types", ["Use simple, compound and complex sentences"]),
        t("Idioms", ["Understand and use common idioms"]),
        t("Speech writing", ["Write and deliver a short speech"]),
        t("Comprehension and summary", ["Answer inferential questions and summarise"])],
  },
};

export const FREE_TOPICS_PER_SUBJECT = 2;

/**
 * Plans. Free is the default for every family (no payment, no subscription row).
 * Individual and Family are paid Premium plans for parents; School is a paid plan for teachers/schools
 * that gives every learner linked to their classes full Premium access.
 * `max_children` = child profiles for parent plans, and linked learners for School.
 */
export const PLANS = [
  { code: "free", name: "Free", tier: "free", kind: "individual", audience: "parent", max_children: 1 },
  { code: "individual", name: "Individual", tier: "premium", kind: "individual", audience: "parent", max_children: 1 },
  { code: "family", name: "Family", tier: "premium", kind: "family", audience: "parent", max_children: 4 },
  { code: "school", name: "School", tier: "premium", kind: "school", audience: "teacher", max_children: 200 },
] as const;

export type PlanDef = (typeof PLANS)[number];
export const FREE_PLAN: PlanDef = PLANS[0];

/** Monthly prices. Individual/Family from PRD §4.3; School is a placeholder pending the PM's pricing. Non-NGN figures are approximate. */
export const PLAN_PRICES: Record<string, Record<string, number>> = {
  free: { NGN: 0, USD: 0, TZS: 0, RWF: 0, SZL: 0 },
  individual: { NGN: 1200, USD: 0.8, TZS: 2000, RWF: 1160, SZL: 14 },
  family: { NGN: 2500, USD: 1.67, TZS: 4200, RWF: 2420, SZL: 30 },
  school: { NGN: 20000, USD: 13.3, TZS: 33600, RWF: 19400, SZL: 240 },
};
