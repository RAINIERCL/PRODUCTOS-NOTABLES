import 'dotenv/config';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

// Load .env.local in local development without overriding existing environment variables
dotenv.config({ path: '.env.local' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '16kb' }));

  app.post('/api/check-solution', async (req, res) => {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({
        isCorrect: false,
        feedback: 'Solicitud inválida.',
        error: 'Request body must be a JSON object.',
      });
      return;
    }

    const { userDescription, problem } = body as {
      userDescription?: unknown;
      problem?: unknown;
    };

    if (
      typeof userDescription !== 'string' ||
      typeof problem !== 'string' ||
      !userDescription.trim() ||
      !problem.trim() ||
      userDescription.length > 500 ||
      problem.length > 500
    ) {
      res.status(400).json({
        isCorrect: false,
        feedback: 'Datos de entrada inválidos para verificar el ejercicio.',
        error: 'userDescription and problem must be non-empty strings under 500 characters.',
      });
      return;
    }

    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `El estudiante está resolviendo un ejercicio de álgebra con fichas (Algebra Tiles).
El problema es: "${problem}".
La suma de las fichas que el estudiante colocó es: "${userDescription}".

Si el problema es de factorización, el estudiante debe colocar fichas que sumen al polinomio original.
Si el problema es de multiplicación, el estudiante debe colocar fichas que sumen al resultado.

Analiza si la respuesta es matemáticamente equivalente y correcta.
Devuelve un objeto JSON con:
- isCorrect: booleano (true si es correcto, false si no)
- feedback: mensaje breve en español para el estudiante (felicitación o pista pedagógica).`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isCorrect: { type: Type.BOOLEAN },
              feedback: { type: Type.STRING },
            },
            required: ['isCorrect', 'feedback'],
          },
        },
      });

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({
          isCorrect: false,
          feedback: 'No se pudo verificar.',
          error: 'Empty response from Gemini API.',
        });
        return;
      }

      const parsed = JSON.parse(text) as { isCorrect?: boolean; feedback?: string };
      res.json({
        isCorrect: Boolean(parsed.isCorrect),
        feedback: typeof parsed.feedback === 'string' ? parsed.feedback : 'No se pudo verificar.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Gemini API error in /api/check-solution:', message);
      res.status(500).json({
        isCorrect: false,
        feedback: 'Error de conexión con el tutor IA.',
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
