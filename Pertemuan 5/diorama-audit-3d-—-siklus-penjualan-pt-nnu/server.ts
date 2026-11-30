import 'dotenv/config';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

let cachedAi: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

// In-memory WAV cache so replayed or prefetched tour stages start instantaneously
const ttsCache = new Map<string, Buffer>();
const inflightTts = new Map<string, Promise<Buffer>>();

async function synthesizeIndonesianSpeech(text: string, style?: string): Promise<Buffer> {
  const cleanText = text.trim();
  const speechStyle =
    style?.trim() ||
    'Warm, natural, expressive Indonesian female presenter speaking clearly at a comfortable conversational pace, never robotic.';
  const cacheKey = `${speechStyle}::${cleanText}`;

  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const pending = inflightTts.get(cacheKey);
  if (pending) {
    return pending;
  }

  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }

  const job = (async () => {
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: speechStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          throw new Error('EMPTY_AUDIO_RESPONSE');
        }
        const wavBuffer = Buffer.from(base64Audio, 'base64');
        if (ttsCache.size >= 40) {
          const oldestKey = ttsCache.keys().next().value;
          if (oldestKey) ttsCache.delete(oldestKey);
        }
        ttsCache.set(cacheKey, wavBuffer);
        return wavBuffer;
      } catch (err) {
        lastError = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }
    throw lastError;
  })();

  inflightTts.set(cacheKey, job);
  try {
    return await job;
  } finally {
    inflightTts.delete(cacheKey);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/tts', async (req, res) => {
    const body = req.body as { text?: unknown; style?: unknown } | undefined;
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    const style = typeof body?.style === 'string' ? body.style : undefined;

    if (!text || text.length > 1200) {
      res.status(400).json({ error: 'Teks narasi tidak valid.' });
      return;
    }

    try {
      const wavBuffer = await synthesizeIndonesianSpeech(text, style);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(wavBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'TTS_FAILED';
      const status = msg === 'GEMINI_API_KEY_MISSING' ? 503 : 500;
      res.status(status).json({ error: msg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Audit Diorama server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
