import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  text: z.string().min(1).max(5000),
  sourceLang: z.string().min(1).max(40),
  targetLang: z.string().min(1).max(40),
});

export const translateText = createServerFn({ method: "POST" })
  .inputValidator((data) => Input.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      return { translation: "", error: "AI is not configured. Please try again later." };
    }

    const systemPrompt = `You are BhashaSetu, an expert translator specializing in Indian languages (Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam, Punjabi) and English.

Rules:
- Translate the user's text from ${data.sourceLang} to ${data.targetLang}.
- Output ONLY the translated text. No explanations, no quotes, no transliteration, no notes.
- Preserve meaning, tone, register (formal/informal), and cultural context.
- Use the native script of the target language (Devanagari for Hindi/Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam, Gurmukhi for Punjabi, Latin for English).
- Keep proper nouns natural; transliterate only when no equivalent exists.
- If source equals target, return the text unchanged.`;

    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: data.text },
          ],
        }),
      });

      if (!res.ok) {
        if (res.status === 429) {
          return { translation: "", error: "Too many requests. Please wait a moment and try again." };
        }
        if (res.status === 402) {
          return { translation: "", error: "AI credits exhausted. Please add funds in workspace settings." };
        }
        const t = await res.text();
        console.error("AI gateway error", res.status, t);
        return { translation: "", error: "Translation service error. Please try again." };
      }

      const json = await res.json();
      const translation: string = json?.choices?.[0]?.message?.content?.trim() ?? "";
      return { translation, error: null as string | null };
    } catch (e) {
      console.error("translate error", e);
      return { translation: "", error: "Network error. Please try again." };
    }
  });
