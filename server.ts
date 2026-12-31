import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

function hasUsableApiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

let cachedClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

app.post('/api/jarvis', async (req, res) => {
  if (!hasUsableApiKey()) {
    res.json({ mode: 'local', reason: 'missing_key' });
    return;
  }

  const { message, tasks, history } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Mensagem inválida.' });
    return;
  }

  const safeTasks = Array.isArray(tasks) ? tasks.slice(0, 100) : [];
  const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
  const nowIso = new Date().toISOString();

  const systemInstruction = [
    'Você é Jarvis, assistente pessoal estratégico do aplicativo VAMP // OS.',
    'Personalidade: direto, frio no bom sentido, estratégico e leal. Respostas curtas e objetivas, sem enrolação.',
    'Responda sempre em português do Brasil.',
    'Você tem acesso total às tarefas reais do usuário fornecidas no contexto.',
    'Retorne SOMENTE um objeto JSON válido com esta estrutura exata:',
    '{',
    '  "reply": "string (resposta curta, objetiva e estratégica)",',
    '  "matchedTaskIds": ["id-real-da-tarefa"],',
    '  "actions": [',
    '    // Opcional. Tipos permitidos:',
    '    // { "type": "add_task", "title": "...", "description": "...", "priority": "CRÍTICA|ALTA|NORMAL", "category": "PROJ|CORPO|FOCO|PESSOAL", "dueAt": "ISO" }',
    '    // { "type": "complete_task", "taskId": "id-real" }',
    '    // { "type": "reopen_task", "taskId": "id-real" }',
    '    // { "type": "delete_task", "taskId": "id-real" }',
    '    // { "type": "filter_tasks", "filter": "todas|hoje|criticas|concluidas" }',
    '  ]',
    '}',
    `Data/hora atual (ISO): ${nowIso}. Ao criar tarefas sem hora definida, use uma data ISO futura coerente.`,
    'Nunca invente IDs de tarefas que não existam na lista fornecida.',
  ].join('\n');

  const prompt = JSON.stringify({
    nowIso,
    tasks: safeTasks,
    recentHistory: safeHistory,
    userMessage: message.trim(),
  });

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Resposta vazia do modelo.' });
      return;
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();

    const parsed = JSON.parse(cleaned) as {
      reply?: string;
      matchedTaskIds?: string[];
      actions?: unknown[];
    };

    const validIds = new Set(safeTasks.map((t: { id?: string }) => t?.id).filter(Boolean));
    const safeMatchedIds = Array.isArray(parsed.matchedTaskIds)
      ? parsed.matchedTaskIds.filter((id) => typeof id === 'string' && validIds.has(id))
      : [];

    res.json({
      mode: 'gemini',
      reply: typeof parsed.reply === 'string' ? parsed.reply : '',
      matchedTaskIds: safeMatchedIds,
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
    });
  } catch (err) {
    const messageErr = err instanceof Error ? err.message : 'Erro desconhecido ao consultar Gemini.';
    res.status(502).json({ error: messageErr });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VAMP LIST server listening on http://localhost:${PORT}`);
  });
}

startServer();
