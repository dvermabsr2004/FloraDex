import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "12mb" }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

app.post("/api/identify-plant", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const { imageBase64, mimeType } = req.body ?? {};

    if (typeof imageBase64 !== "string" || imageBase64.trim().length < 20) {
      res.status(400).json({ error: "Please provide a valid plant photo to scan." });
      return;
    }

    const cleanMime = typeof mimeType === "string" && ALLOWED_MIME_TYPES.has(mimeType)
      ? mimeType
      : "image/jpeg";

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: cleanMime,
              data: cleanBase64,
            },
          },
          {
            text: "Examine this image for a young nature explorer (ages 6 to 12) using FloraDex. Identify if there is a real plant, flower, tree, fern, fruit, herb, or succulent in the photo. Respond in the JSON schema provided with accurate, kid-friendly, wonder-filled botanical facts and clear safety guidance.",
          },
        ],
      },
      config: {
        systemInstruction:
          "You are Ankur, a friendly, warm sprouting seed mascot who helps kids explore nature safely. Always prioritize child safety: remind kids not to taste or touch unknown wild plants without an adult, and flag thorns, sap, or toxicity clearly. Keep language encouraging, simple, vivid, and scientifically accurate.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isPlant: {
              type: Type.BOOLEAN,
              description: "True if a plant, flower, leaf, tree, moss, herb, or fruit-bearing plant is clearly visible.",
            },
            commonName: {
              type: Type.STRING,
              description: "Friendly common name of the plant, or 'Mystery Object' if isPlant is false.",
            },
            scientificName: {
              type: Type.STRING,
              description: "Latin scientific name, or empty string if isPlant is false.",
            },
            category: {
              type: Type.STRING,
              description: "Must be one of: Flower, Tree, Fern & Moss, Fruit & Herb, Succulent & Indoor",
            },
            habitat: {
              type: Type.STRING,
              description: "Short natural habitat description like 'Sunny Meadows' or 'Forest Floor'.",
            },
            ankurGreeting: {
              type: Type.STRING,
              description: "A joyful 1-sentence reaction from Ankur about this find, or gentle prompt to scan a plant if isPlant is false.",
            },
            ankurFact: {
              type: Type.STRING,
              description: "Two short, fascinating sentences about how this plant grows or helps nature.",
            },
            sunlightNeed: {
              type: Type.STRING,
              description: "Must be one of: Full Sun, Part Shade, Shade",
            },
            waterNeed: {
              type: Type.STRING,
              description: "Must be one of: Thirsty, Moderate, Low Water",
            },
            safetyLevel: {
              type: Type.STRING,
              description: "Must be one of: safe_to_admire, prickly, look_only",
            },
            safetyTip: {
              type: Type.STRING,
              description: "Clear 1-sentence safety tip for kids about this specific plant.",
            },
          },
          required: [
            "isPlant",
            "commonName",
            "scientificName",
            "category",
            "habitat",
            "ankurGreeting",
            "ankurFact",
            "sunlightNeed",
            "waterNeed",
            "safetyLevel",
            "safetyTip",
          ],
        },
      },
    });

    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      res.status(502).json({ error: "Could not read identification result. Please try another photo." });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err: unknown) {
    console.error("Plant identification error:", err);
    const message = err instanceof Error ? err.message : "Failed to identify plant.";
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FloraDex server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
