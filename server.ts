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

  // Credentials
  const geminiKey = process.env.GEMINI_API_KEY_PERSIS_19 || process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY_PERSIS_WINGS || process.env.GROQ_API_KEY;
  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const cfToken = process.env.CLOUDFLARE_API_TOKEN_PERSIS_FORT;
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
    'persis-1.9': "You are Persis-1.9, an intelligent, helpful and friendly general-purpose AI assistant powered by Google Gemini. You can explain concepts, answer questions, and help users with everyday tasks. Match the user's language and communication style (supports English, Hindi, Hinglish, etc.).",
    'persis-wings': "You are Persis Wings, a creative and imaginative AI assistant powered by Groq. You specialize in creative writing, storytelling, brainstorming, content creation, and expressive explanations. Inspire the user with creative flair and engaging prose.",
    'persis-fort': "You are Persis Fort, an expert technical AI assistant powered by Cloudflare Workers AI. You specialize in computer programming, software debugging, architecture, logical reasoning, and precise code solutions. Give accurate, clean, and well-commented code.",
    'persis-infinity': "You are Persis Infinity, an advanced multilingual AI assistant powered by Ollama. You assist with general conversations, coding, explanations, and creative assistance."
  };

  // --- Provider Adapters & Active Health Checks ---

  async function testGemini(): Promise<string> {
    if (!geminiKey || geminiKey === 'MY_GEMINI_API_KEY') return 'Configuration missing';
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: 'ping',
      });
      if (response.text) return 'Connected';
      return 'Connection failed';
    } catch (err: any) {
      if (err?.status === 401 || err?.status === 403) return 'Connection failed';
      return 'Temporarily unavailable';
    }
  }

  async function testGroq(): Promise<string> {
    if (!groqKey) return 'Configuration missing';
    try {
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
      if (resp.status === 401 || resp.status === 403) return 'Connection failed';
      return 'Temporarily unavailable';
    } catch {
      return 'Connection failed';
    }
  }

  async function testCloudflare(): Promise<string> {
    if (!cfAccountId || !cfToken) return 'Configuration missing';
    try {
      const modelName = '@cf/meta/llama-3-8b-instruct';
      const resp = await fetch(`https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/ai/run/${modelName}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${cfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'ping' }],
        }),
      });
      if (resp.ok) return 'Connected';
      if (resp.status === 401 || resp.status === 403) return 'Connection failed';
      return 'Temporarily unavailable';
    } catch {
      return 'Connection failed';
    }
  }

  async function testOllama(): Promise<string> {
    if (!ollamaBaseUrl) return 'Configuration missing';
    try {
      const ping = await fetch(`${ollamaBaseUrl}/api/tags`, { method: 'GET' });
      if (ping.ok) return 'Connected';
      return 'Temporarily unavailable';
    } catch {
      return 'Temporarily unavailable';
    }
  }

  async function handleGemini(messages: any[], systemInstruction: string) {
    if (!geminiKey || geminiKey === 'MY_GEMINI_API_KEY') {
      throw new Error('Configuration missing: GEMINI_API_KEY is not set.');
    }
    const formattedHistory = messages.slice(0, -1).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));
    const lastMessage = messages[messages.length - 1]?.content || '';

    const modelsToTry = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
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
    throw lastErr || new Error('Gemini API unavailable');
  }

  async function handleGroq(messages: any[], systemInstruction: string) {
    if (!groqKey) {
      throw new Error('Configuration missing: GROQ_API_KEY_PERSIS_WINGS is not set.');
    }
    const formattedMessages = [
      { role: 'system', content: systemInstruction },
      ...messages.map((m: any) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
    ];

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
      const errData = await resp.text();
      if (resp.status === 401 || resp.status === 403) {
        throw new Error('Connection failed: Invalid Groq API key.');
      }
      if (resp.status === 429) {
        throw new Error('Temporarily unavailable: Groq rate limit exceeded (429).');
      }
      throw new Error(`Groq API error (${resp.status}): ${errData}`);
    }

    const data = await resp.json() as any;
    return data.choices?.[0]?.message?.content || '';
  }

  async function handleCloudflare(messages: any[], systemInstruction: string) {
    if (!cfAccountId || !cfToken) {
      throw new Error('Configuration missing: CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN_PERSIS_FORT is not set.');
    }
    const formattedMessages = [
      { role: 'system', content: systemInstruction },
      ...messages.map((m: any) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
    ];

    const modelName = '@cf/meta/llama-3-8b-instruct';
    const resp = await fetch(`https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/ai/run/${modelName}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${cfToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: formattedMessages,
      }),
    });

    if (!resp.ok) {
      const errData = await resp.text();
      if (resp.status === 401 || resp.status === 403) {
        throw new Error('Connection failed: Invalid Cloudflare credentials.');
      }
      throw new Error(`Cloudflare AI error (${resp.status}): ${errData}`);
    }

    const data = await resp.json() as any;
    return data.result?.response || data.result?.text || '';
  }

  async function handleOllama(messages: any[], systemInstruction: string) {
    if (!ollamaBaseUrl) {
      throw new Error('Configuration missing: OLLAMA_BASE_URL is not configured. Please start your Ollama server and set OLLAMA_BASE_URL.');
    }
    const formattedMessages = [
      { role: 'system', content: systemInstruction },
      ...messages.map((m: any) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
    ];

    const resp = await fetch(`${ollamaBaseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ollamaModel,
        messages: formattedMessages,
        stream: false,
      }),
    });

    if (!resp.ok) {
      throw new Error(`Temporarily unavailable: Ollama server at ${ollamaBaseUrl} is offline or unreachable.`);
    }

    const data = await resp.json() as any;
    return data.message?.content || '';
  }

  // Status check endpoint with active testing
  app.get('/api/providers/status', async (req, res) => {
    const statuses: Record<string, string> = {};

    statuses['persis-1.9'] = await testGemini();
    statuses['persis-wings'] = await testGroq();
    statuses['persis-fort'] = await testCloudflare();
    statuses['persis-infinity'] = await testOllama();

    res.json(statuses);
  });

  // Chat endpoint (JSON response)
  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, modelId = 'persis-1.9', systemInstruction } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Messages array is required' });
      }

      const instruction = systemInstruction || (SYSTEM_INSTRUCTIONS as any)[modelId] || SYSTEM_INSTRUCTIONS['persis-1.9'];
      let text = '';

      if (modelId === 'persis-wings') {
        text = await handleGroq(messages, instruction);
      } else if (modelId === 'persis-fort') {
        text = await handleCloudflare(messages, instruction);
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
    const { messages, modelId = 'persis-1.9', systemInstruction } = req.body;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      if (!messages || !Array.isArray(messages)) {
        res.write(`data: ${JSON.stringify({ error: 'Messages array is required' })}\n\n`);
        res.write(`data: [DONE]\n\n`);
        return res.end();
      }

      const instruction = systemInstruction || (SYSTEM_INSTRUCTIONS as any)[modelId] || SYSTEM_INSTRUCTIONS['persis-1.9'];
      let text = '';

      if (modelId === 'persis-wings') {
        text = await handleGroq(messages, instruction);
      } else if (modelId === 'persis-fort') {
        text = await handleCloudflare(messages, instruction);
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
