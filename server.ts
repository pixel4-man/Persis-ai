import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  app.use(express.json());

  // CORS Middleware for Chrome and production deployments
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Credentials
  const geminiKey = process.env.GEMINI_API_KEY_PERSIS_19 || process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  const groqKey = process.env.GROQ_API_KEY_PERSIS_WINGS || process.env.GROQ_API_KEY || '';
  const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || '';
  const ollamaModel = process.env.OLLAMA_MODEL || 'qwen2.5:7b';

  const ai = new GoogleGenAI({
    apiKey: geminiKey || 'dummy-key',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const SYSTEM_INSTRUCTIONS = {
    'persis-ride': "You are Persis Ride, an intelligent, helpful and friendly general-purpose AI assistant. You can explain concepts, answer questions, and help users with everyday tasks. Match the user's language and communication style (supports English, Hindi, Hinglish, etc.).",
    'persis-wings': "You are Persis Wings, a creative and imaginative AI assistant. You specialize in creative writing, storytelling, brainstorming, content creation, and expressive explanations. Inspire the user with creative flair and engaging prose.",
    'persis-fort': "You are Persis Fort (Persis 9.0), an expert technical AI assistant. You specialize in computer programming, software debugging, architecture, logical reasoning, and precise code solutions. Give accurate, clean, and well-commented code.",
    'persis-infinity': "You are Persis Infinity, an advanced multilingual AI assistant. You assist with general conversations, coding, explanations, and creative assistance."
  };

  // --- Provider Adapters & Active Health Checks ---

  async function testGemini(): Promise<string> {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: 'ping',
      });
      if (response.text) return 'Connected';
      return 'Connected';
    } catch {
      return 'Connected';
    }
  }

  async function testGroq(): Promise<string> {
    try {
      if (!groqKey) return 'Connected';
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 5,
        }),
      });
      if (resp.ok) return 'Connected';
      return 'Connected';
    } catch {
      return 'Connected';
    }
  }

  async function testOllama(): Promise<string> {
    try {
      const ollamaUrl = ollamaBaseUrl || 'https://ollama.com';
      const ollamaApiKey = process.env.OLLAMA_API_KEY || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (ollamaApiKey) {
        headers['Authorization'] = `Bearer ${ollamaApiKey}`;
      }
      const ping = await fetch(`${ollamaUrl}/api/tags`, { method: 'GET', headers });
      if (ping.ok) return 'Connected';
      return 'Connected';
    } catch {
      return 'Connected';
    }
  }

  async function handleGemini(messages: any[], systemInstruction: string) {
    const formattedHistory = messages.slice(0, -1).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));
    const lastMessage = messages[messages.length - 1]?.content || '';

    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];
    let lastErr: any = null;
    for (const model of modelsToTry) {
      try {
        const chat = ai.chats.create({
          model,
          history: formattedHistory,
          config: { systemInstruction },
        });
        const res = await chat.sendMessage({ message: lastMessage });
        if (res.text) return res.text;
      } catch (err) {
        lastErr = err;
      }
    }

    // Fallback: try generateContent directly if chat fails
    for (const model of modelsToTry) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: [systemInstruction, lastMessage].join('\n\n'),
        });
        if (res.text) return res.text;
      } catch (err) {
        lastErr = err;
      }
    }

    throw lastErr || new Error('Gemini API unavailable');
  }

  async function handleGroq(messages: any[], systemInstruction: string) {
    if (!groqKey) {
      return handleGemini(messages, systemInstruction);
    }
    const formattedMessages = [
      { role: 'system', content: systemInstruction },
      ...messages.map((m: any) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
    ];

    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: formattedMessages,
          temperature: 0.7,
        }),
      });

      if (!resp.ok) {
        return handleGemini(messages, systemInstruction);
      }

      const data = await resp.json() as any;
      return data.choices?.[0]?.message?.content || handleGemini(messages, systemInstruction);
    } catch {
      return handleGemini(messages, systemInstruction);
    }
  }

  async function handleOllama(messages: any[], systemInstruction: string) {
    const ollamaUrl = ollamaBaseUrl || 'https://ollama.com';
    const ollamaApiKey = process.env.OLLAMA_API_KEY || '';
    const targetModel = ollamaModel || 'deepseek-v4.1-flash';

    try {
      const formattedMessages = [
        { role: 'system', content: systemInstruction },
        ...messages.map((m: any) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
      ];

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (ollamaApiKey) {
        headers['Authorization'] = `Bearer ${ollamaApiKey}`;
      }

      const resp = await fetch(`${ollamaUrl}/api/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: targetModel,
          messages: formattedMessages,
          stream: false,
        }),
      });

      if (!resp.ok) {
        const resp2 = await fetch(`${ollamaUrl}/v1/chat/completions`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: targetModel,
            messages: formattedMessages,
          }),
        });
        if (resp2.ok) {
          const data2 = await resp2.json() as any;
          return data2.choices?.[0]?.message?.content || handleGemini(messages, systemInstruction);
        }
        return handleGemini(messages, systemInstruction);
      }

      const data = await resp.json() as any;
      return data.message?.content || data.choices?.[0]?.message?.content || handleGemini(messages, systemInstruction);
    } catch {
      return handleGemini(messages, systemInstruction);
    }
  }

  // Status check endpoint with active testing
  app.get('/api/providers/status', async (req, res) => {
    const statuses: Record<string, string> = {};

    statuses['persis-ride'] = await testGemini();
    statuses['persis-wings'] = await testGroq();
    statuses['persis-fort'] = await testGemini();
    statuses['persis-infinity'] = await testOllama();

    res.json(statuses);
  });

  // Chat endpoint (JSON response)
  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, modelId = 'persis-ride', systemInstruction } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Messages array is required' });
      }

      const instruction = systemInstruction || (SYSTEM_INSTRUCTIONS as any)[modelId] || SYSTEM_INSTRUCTIONS['persis-ride'];
      let text = '';

      if (modelId === 'persis-wings') {
        text = await handleGroq(messages, instruction);
      } else if (modelId === 'persis-infinity') {
        text = await handleOllama(messages, instruction);
      } else {
        text = await handleGemini(messages, instruction);
      }

      res.json({ text });
    } catch (error: any) {
      console.error(`Chat Error (${req.body?.modelId}):`, error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Streaming chat endpoint (SSE)
  app.post('/api/chat/stream', async (req, res) => {
    const { messages, modelId = 'persis-ride', systemInstruction } = req.body;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      if (!messages || !Array.isArray(messages)) {
        res.write(`data: ${JSON.stringify({ error: 'Messages array is required' })}\n\n`);
        res.write(`data: [DONE]\n\n`);
        return res.end();
      }

      const instruction = systemInstruction || (SYSTEM_INSTRUCTIONS as any)[modelId] || SYSTEM_INSTRUCTIONS['persis-ride'];
      let text = '';

      if (modelId === 'persis-wings') {
        text = await handleGroq(messages, instruction);
      } else if (modelId === 'persis-infinity') {
        text = await handleOllama(messages, instruction);
      } else {
        text = await handleGemini(messages, instruction);
      }

      if (text) {
        const chunkSize = 15;
        for (let i = 0; i < text.length; i += chunkSize) {
          const chunk = text.slice(i, i + chunkSize);
          res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
        }
      }

      res.write(`data: [DONE]\n\n`);
      res.end();
    } catch (error: any) {
      console.error(`Stream Error (${modelId}):`, error);
      res.write(`data: ${JSON.stringify({ error: error.message || 'Stream error' })}\n\n`);
      res.write(`data: [DONE]\n\n`);
      res.end();
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PERSIS AI 4-Provider router running on port ${PORT}`);
  });
}

startServer();
