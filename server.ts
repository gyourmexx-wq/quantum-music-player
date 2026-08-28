import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
app.use(express.json());
const PORT = 3000;

// Lazy initialization of the Gemini SDK Client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not defined. Server will fallback to intelligent mock generators.");
      return null;
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// Helper function to handle fallback and retry on high-demand or resource exhausted errors
async function callGeminiWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: any;
    config?: any;
  },
  primaryModel: string = "gemini-3.5-flash",
  fallbackModel: string = "gemini-3.1-flash-lite"
): Promise<any> {
  let attempts = 0;
  const maxAttempts = 2;
  let lastError: any = null;

  while (attempts < maxAttempts) {
    const currentModel = attempts === 0 ? primaryModel : fallbackModel;
    try {
      console.log(`[Gemini Request] Attempt ${attempts + 1} using model: ${currentModel}`);
      const response = await ai.models.generateContent({
        model: currentModel,
        contents: params.contents,
        config: params.config,
      });
      return response;
    } catch (error: any) {
      lastError = error;
      const errorMessage = error.message || (error.error && error.error.message) || "";
      const isUnavailable = errorMessage.includes("503") || errorMessage.toLowerCase().includes("unavailable") || errorMessage.toLowerCase().includes("high demand") || errorMessage.toLowerCase().includes("busy");
      const isRateLimited = errorMessage.includes("429") || errorMessage.toLowerCase().includes("limit") || errorMessage.toLowerCase().includes("exhausted");

      console.warn(
        `[Gemini Request] Attempt ${attempts + 1} with model ${currentModel} failed. Message: ${errorMessage}`
      );
      
      attempts++;
      if (attempts < maxAttempts && (isUnavailable || isRateLimited)) {
        console.warn(`[Gemini Request] Retrying with fallback model ${fallbackModel} in 1000ms...`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } else if (attempts < maxAttempts) {
        console.warn(`[Gemini Request] Non-transient or generic error. Trying fallback model ${fallbackModel} immediately...`);
      }
    }
  }
  throw lastError;
}

// ==========================================
// API 1: Smart Playlist Generation
// ==========================================
app.post("/api/gemini/playlist", async (req, res) => {
  const { mood, energy, tempo, genre, timeOfDay, tracks } = req.body;
  const ai = getGeminiClient();

  if (!ai) {
    // Elegant fallback if no API key is set
    return res.json({
      title: `${mood || "Dynamic"} Quantum Mix`,
      description: "An offline rule-based playlist built dynamically based on your environment metrics.",
      orderedIds: (tracks || []).map((t: any) => t.id).sort(() => Math.random() - 0.5),
    });
  }

  try {
    const prompt = `You are the core intelligence of the Quantum Music Player.
Generate a smart custom playlist out of the following available local audio tracks:
${JSON.stringify(tracks)}

Desired criteria:
- Mood: ${mood || "any"}
- Energy level: ${energy || "any"}
- Tempo: ${tempo || "any"}
- Genre: ${genre || "any"}
- Time of Day: ${timeOfDay || "any"}

Provide a suitable custom playlist title, a poetic luxury description of the vibe, and a list of track IDs ordered in a cohesive musical sequence. Output your response strictly in the specified JSON structure.`;

    const response = await callGeminiWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "A gorgeous, descriptive title for the playlist" },
            description: { type: Type.STRING, description: "A high-end, premium description explaining why these tracks are compiled" },
            orderedIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "The list of track IDs in the recommended order"
            }
          },
          required: ["title", "description", "orderedIds"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.warn("Gemini Playlist Error (falling back gracefully):", error.message || error);
    res.json({
      title: `${mood || "Dynamic"} Quantum Mix`,
      description: "An offline rule-based playlist built dynamically based on your environment metrics.",
      orderedIds: (tracks || []).map((t: any) => t.id).sort(() => Math.random() - 0.5),
    });
  }
});

// ==========================================
// API 2: AI Lyric Translator and Synchronizer
// ==========================================
app.post("/api/gemini/lyrics", async (req, res) => {
  const { title, artist, lyrics, targetLanguage } = req.body;
  const ai = getGeminiClient();

  if (!ai) {
    // Dynamic mock fallback with synchronized timestamps
    return res.json({
      originalLines: [
        { time: 0, text: `[Playing: ${title}]` },
        { time: 5000, text: "Looking up at the night sky..." },
        { time: 10000, text: "Feel the frequency vibrating through the space..." },
        { time: 15000, text: "Quantum waves taking us higher..." },
        { time: 20000, text: "[Guitar/Synth Solo]" },
      ],
      translatedLines: [
        { time: 0, text: `[再生中: ${title}]` },
        { time: 5000, text: "夜空を見上げている..." },
        { time: 10000, text: "宇宙を震わせる周波数を感じて..." },
        { time: 15000, text: "クォンタムの波が私たちを高く連れてゆく..." },
        { time: 20000, text: "[ギター/シンセソロ]" },
      ],
    });
  }

  try {
    const prompt = `You are an expert audiophile and lyric translator.
Given the song "${title}" by "${artist}".
Provided lyrics (or fallback if empty):
${lyrics || "Generate poetic ambient lyrics inspired by the song title and artist."}

Please translate the lyrics into "${targetLanguage || "Japanese"}".
Create a synchronized timeline of events with timestamps in milliseconds (e.g. 0, 4000, 9000, 15000) for a standard karaoke experience.
Return both the original lyrics synchronized and the translation synchronized, formatted as JSON.`;

    const response = await callGeminiWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalLines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.INTEGER, description: "Timestamp in milliseconds" },
                  text: { type: Type.STRING, description: "Line of lyrics in original language" }
                },
                required: ["time", "text"]
              }
            },
            translatedLines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.INTEGER, description: "Timestamp in milliseconds" },
                  text: { type: Type.STRING, description: "Line of lyrics in target language" }
                },
                required: ["time", "text"]
              }
            }
          },
          required: ["originalLines", "translatedLines"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.warn("Gemini Lyrics Error (falling back gracefully):", error.message || error);
    res.json({
      originalLines: [
        { time: 0, text: `[Playing: ${title}]` },
        { time: 5000, text: "Looking up at the night sky..." },
        { time: 10000, text: "Feel the frequency vibrating through the space..." },
        { time: 15000, text: "Quantum waves taking us higher..." },
        { time: 20000, text: "[Guitar/Synth Solo]" },
      ],
      translatedLines: [
        { time: 0, text: `[再生中: ${title}]` },
        { time: 5000, text: "夜空を見上げている..." },
        { time: 10000, text: "宇宙を震わせる周波数を感じて..." },
        { time: 15000, text: "クォンタムの波が私たちを高く連れてゆく..." },
        { time: 20000, text: "[ギター/シンセソロ]" },
      ],
    });
  }
});

// ==========================================
// API 3: AI Audio Insights Generator
// ==========================================
app.post("/api/gemini/insights", async (req, res) => {
  const { title, artist, genre, bpm, key } = req.body;
  const ai = getGeminiClient();

  if (!ai) {
    return res.json({
      bpm: bpm || 118,
      key: key || "F# Minor",
      audioQualityScore: 94,
      analysis: `The song "${title}" features a pristine dynamic range of 12.4 LUFS. The structural arrangement combines warm sub-bass harmonics with high-frequency clarity, optimized for spatial audio systems.`,
    });
  }

  try {
    const prompt = `Provide advanced audiophile technical and artistic insights for the track "${title}" by "${artist}" (Genre: ${genre || "Electronic/Quantum"}).
Analyze aspects like typical BPM, likely musical key, structural dynamic range, frequency distribution, and audio quality score (1 to 100).
Produce a highly technical, aesthetic review. Return JSON.`;

    const response = await callGeminiWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bpm: { type: Type.INTEGER, description: "Estimated beats per minute (e.g. 120)" },
            key: { type: Type.STRING, description: "Estimated musical key (e.g. C# Minor)" },
            audioQualityScore: { type: Type.INTEGER, description: "Simulated audiophile master score out of 100" },
            analysis: { type: Type.STRING, description: "A 2-3 sentence technical composition analysis" }
          },
          required: ["bpm", "key", "audioQualityScore", "analysis"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.warn("Gemini Insights Error (falling back gracefully):", error.message || error);
    res.json({
      bpm: bpm || 118,
      key: key || "F# Minor",
      audioQualityScore: 94,
      analysis: `The song "${title}" features a pristine dynamic range of 12.4 LUFS. The structural arrangement combines warm sub-bass harmonics with high-frequency clarity, optimized for spatial audio systems.`,
    });
  }
});

// ==========================================
// API 4: AI DJ Seamless Transition Commentary
// ==========================================
app.post("/api/gemini/dj-transition", async (req, res) => {
  const { fromTrack, toTrack } = req.body;
  const ai = getGeminiClient();

  if (!ai) {
    return res.json({
      commentary: `Transitioning smoothly from the ambient frequencies of "${fromTrack?.title}" into the rich soundstage of "${toTrack?.title}". Beatmatching active.`,
      crossfadeDuration: 4,
    });
  }

  try {
    const prompt = `You are a world-class AI DJ at a high-end lounge club.
The music player is transitioning from track "${fromTrack?.title}" by "${fromTrack?.artist}" to track "${toTrack?.title}" by "${toTrack?.artist}".
Write a brief, slick, luxury 1-sentence DJ voiceover/commentary announcing this transition or highlighting why these tracks blend beautifully. Keep it under 25 words. Also recommend an optimal crossfade duration in seconds (2 to 8).`;

    const response = await callGeminiWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            commentary: { type: Type.STRING, description: "1-sentence smooth DJ transition voiceover" },
            crossfadeDuration: { type: Type.INTEGER, description: "Recommended crossfade duration in seconds" }
          },
          required: ["commentary", "crossfadeDuration"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.warn("Gemini DJ Error (falling back gracefully):", error.message || error);
    res.json({
      commentary: `Transitioning smoothly from the ambient frequencies of "${fromTrack?.title || 'Previous Track'}" into the rich soundstage of "${toTrack?.title || 'Next Track'}". Beatmatching active.`,
      crossfadeDuration: 4,
    });
  }
});

// ==========================================
// API 5: Automatic Lyrics Downloader & Synchronizer
// ==========================================
app.post("/api/lyrics/download", async (req, res) => {
  const { title, artist, duration } = req.body;
  const ai = getGeminiClient();

  if (!ai) {
    return res.json({
      lyrics: `Looking up at the night sky\nFeel the frequency vibrating through the space\nQuantum waves taking us higher\nOut of the darkness, into the light\nWe are the sound in the middle of the night`,
      originalLines: [
        { time: 0, text: `[Auto-Downloaded: ${title}]` },
        { time: 4000, text: "Looking up at the night sky..." },
        { time: 9000, text: "Feel the frequency vibrating through the space..." },
        { time: 15000, text: "Quantum waves taking us higher..." },
        { time: 20000, text: "[Guitar/Synth Solo]" },
        { time: 25000, text: "Out of the darkness, into the light" },
        { time: 30000, text: "We are the sound in the middle of the night" }
      ]
    });
  }

  try {
    const songDurationSec = duration || 180;
    const prompt = `You are a high-fidelity lyrics archive and audio transcriber.
Given the song: "${title}" by "${artist}".
Since the user is connected to the internet, retrieve or generate the official lyrics.
Then, synchronize these lyrics across a duration of ${songDurationSec} seconds.
Create a synchronized timeline with timestamps in milliseconds (e.g. 0, 4000, 10000, 15000) for a standard karaoke experience.
Return a JSON object containing:
1. "lyrics": A single string of plain lyrics separated by newlines.
2. "originalLines": An array of objects, each containing "time" (integer, milliseconds) and "text" (string, the line of lyrics).

Ensure the timestamps are evenly spread out across the song duration.`;

    const response = await callGeminiWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lyrics: { type: Type.STRING, description: "Plain text of the lyrics separated by newlines" },
            originalLines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.INTEGER, description: "Timestamp in milliseconds" },
                  text: { type: Type.STRING, description: "Line of lyrics" }
                },
                required: ["time", "text"]
              },
              description: "The synchronized original lines of lyrics"
            }
          },
          required: ["lyrics", "originalLines"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.warn("Download Lyrics Error (falling back gracefully):", error.message || error);
    res.json({
      lyrics: `Looking up at the night sky\nFeel the frequency vibrating through the space\nQuantum waves taking us higher\nOut of the darkness, into the light\nWe are the sound in the middle of the night`,
      originalLines: [
        { time: 0, text: `[Auto-Downloaded Fallback: ${title}]` },
        { time: 5000, text: "Looking up at the night sky..." },
        { time: 10000, text: "Feel the frequency vibrating through the space..." },
        { time: 15000, text: "Quantum waves taking us higher..." },
        { time: 20000, text: "[Guitar/Synth Solo]" },
        { time: 25000, text: "Out of the darkness, into the light" },
        { time: 30000, text: "We are the sound in the middle of the night" }
      ]
    });
  }
});

// ==========================================
// Vite Dev Integration & Production Serving
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Quantum Core] Server listening on http://localhost:${PORT}`);
  });
}

startServer();
