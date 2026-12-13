import { GoogleGenAI } from "@google/genai";
import { loadEnv } from "./scripts/_env.mjs";
loadEnv();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
for (const model of ["gemini-3.5-flash-lite", "gemini-3.8-flash"]) {
  try {
    const res = await ai.models.generateContent({ model, contents: "Balas hanya: OK", config: { temperature: 0 } });
    console.log(model, "->", JSON.stringify(res.text));
  } catch (e) { console.log(model, "-> ERR", (e?.message ?? String(e)).slice(0, 160)); }
}
