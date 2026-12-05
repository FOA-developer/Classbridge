/**
 * Try the configured AI model on a real ClassBridge lesson in several languages, to compare models.
 *   npm run ai:test                 → Hausa, Yorùbá, Igbo with the model in .env.local
 *   npm run ai:test -- yo en        → just those languages
 *   CLASSBRIDGE_AI_MODEL=anthropic/claude-haiku-5.5 npm run ai:test   (PowerShell: set it in .env.local)
 * Spends real credits (about one lesson per language). Prints the lesson so a native speaker can judge it.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

const NAMES: Record<string, string> = { en: "English", ha: "Hausa", yo: "Yoruba", ig: "Igbo", ss: "siSwati" };

async function main() {
  const { generateLesson } = await import("../lib/ai/services");
  const { MODEL, usingOpenRouter } = await import("../lib/ai/client");
  const langs = process.argv.slice(2).length ? process.argv.slice(2) : ["ha", "yo", "ig"];
  if (!process.env.OPENROUTER_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    console.log("No AI key found. Add OPENROUTER_API_KEY=... to .env.local, then run this again.");
    return;
  }
  const { FALLBACK_MODELS_OR } = await import("../lib/ai/client");
  console.log(`Provider: ${usingOpenRouter() ? "OpenRouter" : "Anthropic"} · model: ${MODEL}${usingOpenRouter() ? ` · fallbacks: ${FALLBACK_MODELS_OR.join(", ")}` : ""}\n`);
  for (const lang of langs) {
    const started = Date.now();
    try {
      const lesson = await generateLesson(
        { title: "Fractions: parts of a whole", objectives: ["Recognise halves, quarters and thirds", "Find a fraction of a small quantity"], subjectName: "Mathematics" },
        { languageName: NAMES[lang] ?? lang, levelName: "Primary 4", countryName: "Nigeria", curriculumName: "NERDC Universal Basic Education Curriculum" },
      );
      console.log(`── ${NAMES[lang] ?? lang} (${((Date.now() - started) / 1000).toFixed(1)}s) ──`);
      console.log(`Title:   ${lesson.title}`);
      console.log(`Intro:   ${lesson.intro}`);
      console.log(`Part 1:  ${lesson.sections[0]?.heading}: ${lesson.sections[0]?.body}`);
      console.log(`Quiz 1:  ${lesson.quiz[0]?.question}  [${lesson.quiz[0]?.choices.join(" | ")}]\n`);
    } catch (e) {
      console.log(`── ${NAMES[lang] ?? lang}: FAILED · ${e instanceof Error ? e.message : String(e)}\n`);
    }
  }
}
main();
