import { z } from "zod";

/** Shape of a lesson stored in lessons.content (and produced by the AI). Shared by server, client and offline. */
export const QuizItemSchema = z.object({
  question: z.string().min(1),
  choices: z.array(z.string().min(1)).min(2).max(5),
  answer: z.number().int().min(0),
  explanation: z.string(),
});

export const LessonContentSchema = z.object({
  title: z.string().min(1),
  intro: z.string(),
  sections: z
    .array(
      z.object({
        heading: z.string(),
        body: z.string(),
        example: z.string().optional(),
      }),
    )
    .min(1)
    .max(6),
  summary: z.string(),
  quiz: z.array(QuizItemSchema).min(3).max(8),
});

export type QuizItem = z.infer<typeof QuizItemSchema>;
export type LessonContent = z.infer<typeof LessonContentSchema>;

/** Validates that each quiz answer index points at a real choice. */
export function validateLesson(content: unknown): LessonContent {
  const parsed = LessonContentSchema.parse(content);
  parsed.quiz.forEach((q, i) => {
    if (q.answer >= q.choices.length) throw new Error(`Quiz item ${i} answer index out of range`);
  });
  return parsed;
}

/** A lesson as handed to the lesson player (online or offline). */
export type PlayableLesson = {
  lessonId: string | null;
  topicId: string;
  topicTitle: string;
  subjectId: string;
  languageCode: string;
  aiGenerated: boolean;
  fallbackLanguage: boolean; // true when shown in English because the chosen language isn't ready
  content: LessonContent;
};
