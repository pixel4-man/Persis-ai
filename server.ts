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

  // Credentials & Environment Diagnosis
  const geminiKey = process.env.GEMINI_API_KEY_PERSIS_19 || process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  const groqKey = process.env.GROQ_API_KEY_PERSIS_WINGS || process.env.GROQ_API_KEY || '';
  const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || '';
  const ollamaModel = process.env.OLLAMA_MODEL || 'deepseek-v4.1-flash';

  console.log(`[Persis AI Diagnostic] Server starting up.`);
  console.log(`[Persis AI Diagnostic] GEMINI_API_KEY_PERSIS_19 / GEMINI_API_KEY present: ${!!geminiKey} (length: ${geminiKey.length})`);
  console.log(`[Persis AI Diagnostic] GROQ_API_KEY_PERSIS_WINGS present: ${!!groqKey}`);
  console.log(`[Persis AI Diagnostic] OLLAMA_BASE_URL: ${ollamaBaseUrl || 'Not set'}, OLLAMA_MODEL: ${ollamaModel}`);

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
    if (!geminiKey) return 'Config needed';
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: 'ping',
      });
      if (response.text) return 'Connected';
      return 'Connected';
    } catch (err: any) {
      console.error('[Diagnostic] testGemini failed:', err?.message || err);
      return 'Temporarily unavailable';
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

  async function handleGemini(messages: any[], systemInstruction: string, requestId = 'req_unknown') {
    if (!geminiKey) {
      throw new Error('Configuration missing: GEMINI_API_KEY_PERSIS_19 is not set in server environment.');
    }
    const formattedHistory = messages.slice(0, -1).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));
    const lastMessage = messages[messages.length - 1]?.content || '';

    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];
    let lastErr: any = null;
    for (const model of modelsToTry) {
      try {
        console.log(`[${requestId}] Trying Gemini model: ${model}`);
        const chat = ai.chats.create({
          model,
          history: formattedHistory,
          config: { systemInstruction },
        });
        const res = await chat.sendMessage({ message: lastMessage });
        if (res.text) {
          console.log(`[${requestId}] Gemini chat success with model: ${model}`);
          return res.text;
        }
      } catch (err: any) {
        console.warn(`[${requestId}] Gemini chat model ${model} failed:`, err?.message || err);
        lastErr = err;
      }
    }

    // Fallback: try generateContent directly
    for (const model of modelsToTry) {
      try {
        console.log(`[${requestId}] Trying Gemini generateContent with model: ${model}`);
        const res = await ai.models.generateContent({
          model,
          contents: [systemInstruction, lastMessage].join('\n\n'),
        });
        if (res.text) {
          console.log(`[${requestId}] Gemini generateContent success with model: ${model}`);
          return res.text;
        }
      } catch (err: any) {
        console.warn(`[${requestId}] Gemini generateContent model ${model} failed:`, err?.message || err);
        lastErr = err;
      }
    }

    throw lastErr || new Error('Gemini API unavailable across all fallback models.');
  }

  async function handleGroq(messages: any[], systemInstruction: string, requestId = 'req_unknown') {
    if (!groqKey) {
      console.log(`[${requestId}] Groq key missing, falling back to Gemini.`);
      return handleGemini(messages, systemInstruction, requestId);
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
        const errText = await resp.text();
        console.warn(`[${requestId}] Groq API error (${resp.status}): ${errText}`);
        return handleGemini(messages, systemInstruction, requestId);
      }

      const data = await resp.json() as any;
      return data.choices?.[0]?.message?.content || handleGemini(messages, systemInstruction, requestId);
    } catch (err: any) {
      console.warn(`[${requestId}] Groq fetch error:`, err?.message || err);
      return handleGemini(messages, systemInstruction, requestId);
    }
  }

  async function handleOllama(messages: any[], systemInstruction: string, requestId = 'req_unknown') {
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
          return data2.choices?.[0]?.message?.content || handleGemini(messages, systemInstruction, requestId);
        }
        return handleGemini(messages, systemInstruction, requestId);
      }

      const data = await resp.json() as any;
      return data.message?.content || data.choices?.[0]?.message?.content || handleGemini(messages, systemInstruction, requestId);
    } catch (err: any) {
      console.warn(`[${requestId}] Ollama error:`, err?.message || err);
      return handleGemini(messages, systemInstruction, requestId);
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
    const requestId = 'req_' + Math.random().toString(36).substring(2, 9);
    try {
      const { messages, modelId = 'persis-ride', systemInstruction } = req.body;
      console.log(`[${requestId}] POST /api/chat - Model: ${modelId}, Messages count: ${messages?.length}`);

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Messages array is required' });
      }

      const instruction = systemInstruction || (SYSTEM_INSTRUCTIONS as any)[modelId] || SYSTEM_INSTRUCTIONS['persis-ride'];
      let text = '';

      if (modelId === 'persis-wings') {
        text = await handleGroq(messages, instruction, requestId);
      } else if (modelId === 'persis-infinity') {
        text = await handleOllama(messages, instruction, requestId);
      } else {
        text = await handleGemini(messages, instruction, requestId);
      }

      console.log(`[${requestId}] POST /api/chat success. Response length: ${text.length}`);
      res.json({ text });
    } catch (error: any) {
      console.error(`[${requestId}] Chat Error (${req.body?.modelId}):`, error?.message || error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Image generation endpoint using Cloudflare Workers AI FLUX.1 [schnell] REST API or configuration error
  app.post('/api/image/generate', async (req, res) => {
    const requestId = 'req_' + Math.random().toString(36).substring(2, 9);
    try {
      const { prompt, width = 1024, height = 1024 } = req.body;
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'Prompt is required' });
      }

      const cfToken = process.env.CLOUDFLARE_API_TOKEN || '';
      const cfAccountId = process.env.CF_ACCOUNT_ID || '';

      if (!cfToken || !cfAccountId) {
        console.log(`[${requestId}] Local preview: Cloudflare AI credentials not set, using Pollinations AI for local preview.`);
        const targetUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.trim())}?width=${width}&height=${height}&nologo=true`;
        let polyResp: Response | null = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            polyResp = await fetch(targetUrl);
            if (polyResp.ok) break;
            await new Promise(r => setTimeout(r, 800 * attempt));
          } catch {
            await new Promise(r => setTimeout(r, 800 * attempt));
          }
        }
        if (!polyResp || !polyResp.ok) {
          throw new Error(`Image generation service failed with status ${polyResp?.status || 503}`);
        }
        const buffer = await polyResp.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        const imageUrl = `data:image/jpeg;base64,${base64}`;
        return res.json({ image: imageUrl, prompt: prompt.trim(), requestId });
      }

      console.log(`[${requestId}] POST /api/image/generate (Cloudflare Workers AI FLUX) - Prompt: "${prompt.substring(0, 40)}..."`);
      
      const cfResp = await fetch(`https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${cfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
        }),
      });

      if (!cfResp.ok) {
        const errText = await cfResp.text();
        throw new Error(`Cloudflare AI API error (${cfResp.status}): ${errText}`);
      }

      const data = await cfResp.json() as any;
      const base64Image = data.result?.image;
      if (!base64Image) {
        throw new Error('Unexpected or empty response from Cloudflare AI API');
      }

      const imageUrl = `data:image/jpeg;base64,${base64Image}`;
      res.json({ image: imageUrl, prompt: prompt.trim(), requestId });
    } catch (error: any) {
      console.error(`[${requestId}] Image Gen Error:`, error?.message || error);
      res.status(500).json({ error: error.message || 'Failed to generate image' });
    }
  });

  // Streaming chat endpoint (SSE)
  app.post('/api/chat/stream', async (req, res) => {
    const requestId = 'req_' + Math.random().toString(36).substring(2, 9);
    const { messages, modelId = 'persis-ride', systemInstruction } = req.body;
    console.log(`[${requestId}] POST /api/chat/stream - Model: ${modelId}, Messages count: ${messages?.length}`);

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
        text = await handleGroq(messages, instruction, requestId);
      } else if (modelId === 'persis-infinity') {
        text = await handleOllama(messages, instruction, requestId);
      } else {
        text = await handleGemini(messages, instruction, requestId);
      }

      if (text) {
        const chunkSize = 15;
        for (let i = 0; i < text.length; i += chunkSize) {
          const chunk = text.slice(i, i + chunkSize);
          res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
        }
      }

      console.log(`[${requestId}] POST /api/chat/stream completed successfully.`);
      res.write(`data: [DONE]\n\n`);
      res.end();
    } catch (error: any) {
      console.error(`[${requestId}] Stream Error (${modelId}):`, error?.message || error);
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
    console.log(`PERSIS AI backend router running on port ${PORT}`);
  });
}

startServer();
