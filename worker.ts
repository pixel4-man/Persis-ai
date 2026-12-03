export interface Env {
  GEMINI_API_KEY_PERSIS_19?: string;
  GROQ_API_KEY_PERSIS_WINGS?: string;
  OLLAMA_BASE_URL?: string;
  OLLAMA_MODEL?: string;
  OLLAMA_API_KEY?: string;
  AI?: any;
}

const SYSTEM_INSTRUCTIONS: Record<string, string> = {
  'persis-ride': "You are Persis Ride, an intelligent, helpful and friendly general-purpose AI assistant. You can explain concepts, answer questions, and help users with everyday tasks. Match the user's language and communication style (supports English, Hindi, Hinglish, etc.).",
  'persis-wings': "You are Persis Wings, a creative and imaginative AI assistant. You specialize in creative writing, storytelling, brainstorming, content creation, and expressive explanations. Inspire the user with creative flair and engaging prose.",
  'persis-fort': "You are Persis Fort (Persis 9.0), an expert technical AI assistant. You specialize in computer programming, software debugging, architecture, logical reasoning, and precise code solutions. Give accurate, clean, and well-commented code.",
  'persis-infinity': "You are Persis Infinity, an advanced multilingual AI assistant. You assist with general conversations, coding, explanations, and creative assistance."
};

async function callGemini(messages: any[], systemInstruction: string, apiKey: string): Promise<string> {
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
    throw new Error('Configuration error: GEMINI_API_KEY_PERSIS_19 is missing, undefined, or empty in Worker environment bindings.');
  }

  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];
  let lastErr: any = null;

  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim(),
        },
        body: JSON.stringify({
          contents,
          systemInstruction: { parts: [{ text: systemInstruction }] }
        })
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        const errCode = resp.status;
        const errMessage = errorData.error?.message || JSON.stringify(errorData);
        const errReason = errorData.error?.details?.[0]?.reason || 'unknown';
        const service = errorData.error?.metadata?.service || 'generativelanguage.googleapis.com';

        lastErr = new Error(`Gemini API error (${errCode}) [reason: ${errReason}, service: ${service}]: ${errMessage}`);
        continue;
      }

      const data = await resp.json() as any;
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
    } catch (err: any) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('Gemini API unavailable across all models.');
}

async function callGroq(messages: any[], systemInstruction: string, apiKey: string): Promise<string> {
  const formattedMessages = [
    { role: 'system', content: systemInstruction },
    ...messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
  ];

  const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: formattedMessages,
      temperature: 0.7,
    })
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Groq API error (${resp.status}): ${errText}`);
  }

  const data = await resp.json() as any;
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from Groq');
  return text;
}

async function callOllama(messages: any[], systemInstruction: string, env: Env): Promise<string> {
  const baseUrl = env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const model = env.OLLAMA_MODEL || 'qwen2.5:7b';
  const apiKey = env.OLLAMA_API_KEY;

  const formattedMessages = [
    { role: 'system', content: systemInstruction },
    ...messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))
  ];

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

  const resp = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: formattedMessages,
      stream: false
    })
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Ollama API error (${resp.status}): ${errText}`);
  }

  const data = await resp.json() as any;
  const text = data.message?.content || data.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from Ollama');
  return text;
}

export default {
  async fetch(request: Request, env: Env, ctx: any): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (path === '/api/health') {
      return Response.json({ status: 'healthy', timestamp: Date.now() }, { headers: corsHeaders });
    }

    // Official Cloudflare Workers AI FLUX.1 [schnell] Image Generation Endpoint with Robust Pollinations Fallback
    if (path === '/api/image/generate' && request.method === 'POST') {
      const requestId = 'req_' + Math.random().toString(36).substring(2, 9);
      try {
        const body = await request.json() as any;
        const { prompt, width = 1024, height = 1024 } = body;

        if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
          return Response.json({ error: 'Prompt is required' }, { status: 400, headers: corsHeaders });
        }

        const trimmedPrompt = prompt.trim();
        console.log(`[${requestId}] [Flux Diagnostic] Request ID: ${requestId}, Model: @cf/black-forest-labs/flux-1-schnell, Prompt: "${trimmedPrompt}"`);

        let base64Image = '';
        let usedFallback = false;

        try {
          if (!env.AI) {
            throw new Error('Cloudflare Workers AI binding (env.AI) is not configured.');
          }
          const aiResponse = await env.AI.run(
            "@cf/black-forest-labs/flux-1-schnell",
            {
              prompt: trimmedPrompt,
              width: Number(width) || 1024,
              height: Number(height) || 1024,
            }
          );

          if (aiResponse && typeof aiResponse === 'object' && (aiResponse as any).image) {
            base64Image = (aiResponse as any).image;
          } else if (aiResponse instanceof ArrayBuffer || aiResponse instanceof Uint8Array) {
            const bytes = aiResponse instanceof Uint8Array ? aiResponse : new Uint8Array(aiResponse);
            let binary = '';
            for (let i = 0; i < bytes.byteLength; i++) {
              binary += String.fromCharCode(bytes[i]);
            }
            base64Image = btoa(binary);
          } else if (aiResponse instanceof Response) {
            const buf = await aiResponse.arrayBuffer();
            const bytes = new Uint8Array(buf);
            let binary = '';
            for (let i = 0; i < bytes.byteLength; i++) {
              binary += String.fromCharCode(bytes[i]);
            }
            base64Image = btoa(binary);
          } else {
            throw new Error('Unexpected response format from Cloudflare Workers AI.');
          }
        } catch (fluxErr: any) {
          console.warn(`[${requestId}] [Flux Fallback] Workers AI error or 503 (${fluxErr?.message}), falling back to Pollinations AI...`);
          usedFallback = true;
          const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(trimmedPrompt)}?width=${width}&height=${height}&nologo=true&private=true&enhance=true`;
          
          let polyResp: Response | null = null;
          for (let attempt = 1; attempt <= 3; attempt++) {
            try {
              polyResp = await fetch(pollinationsUrl);
              if (polyResp.ok) break;
              await new Promise(r => setTimeout(r, 800 * attempt));
            } catch {
              await new Promise(r => setTimeout(r, 800 * attempt));
            }
          }

          if (!polyResp || !polyResp.ok) {
            throw new Error(`Image generation service failed with status ${polyResp?.status || 503} (Workers AI error: ${fluxErr?.message || '503'})`);
          }

          const buf = await polyResp.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          base64Image = btoa(binary);
        }

        const imageSize = base64Image.length;
        let hash = 0;
        for (let i = 0; i < Math.min(100, imageSize); i++) {
          hash = ((hash << 5) - hash) + base64Image.charCodeAt(i);
          hash |= 0;
        }

        console.log(`[${requestId}] [Image Gen] Success (fallback: ${usedFallback}). Size: ${imageSize} chars`);

        const imageUrl = `data:image/jpeg;base64,${base64Image}`;
        return Response.json({ 
          image: imageUrl, 
          prompt: trimmedPrompt,
          requestId,
          imageSize,
          hash
        }, { headers: corsHeaders });
      } catch (err: any) {
        console.error(`[${requestId}] Image Gen Error:`, err?.message || err);
        return Response.json({ error: err?.message || 'Failed to generate image' }, { status: 500, headers: corsHeaders });
      }
    }

    if (path === '/api/debug/gemini') {
      const hasKey = !!env.GEMINI_API_KEY_PERSIS_19;
      let testResult: any = null;
      try {
        const testUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
        const resp = await fetch(testUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': env.GEMINI_API_KEY_PERSIS_19 ? env.GEMINI_API_KEY_PERSIS_19.trim() : '',
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'ping' }] }]
          })
        });
        const data = await resp.json() as any;
        testResult = { httpStatus: resp.status, ok: resp.ok, error: data.error || null };
      } catch (err: any) {
        testResult = { exception: err?.message || String(err) };
      }
      return Response.json({ secretPresent: hasKey, testResult }, { headers: corsHeaders });
    }

    if (path === '/api/chat' && request.method === 'POST') {
      const requestId = 'req_' + Math.random().toString(36).substring(2, 9);
      try {
        const body = await request.json() as any;
        const { messages, modelId = 'persis-ride', systemInstruction } = body;

        if (!messages || !Array.isArray(messages)) {
          return Response.json({ error: 'Messages array is required' }, { status: 400, headers: corsHeaders });
        }

        const instruction = systemInstruction || SYSTEM_INSTRUCTIONS[modelId] || SYSTEM_INSTRUCTIONS['persis-ride'];
        let text = '';

        if (modelId === 'persis-wings') {
          if (env.GROQ_API_KEY_PERSIS_WINGS) {
            text = await callGroq(messages, instruction, env.GROQ_API_KEY_PERSIS_WINGS);
          } else {
            text = await callGemini(messages, instruction, env.GEMINI_API_KEY_PERSIS_19 || '');
          }
        } else if (modelId === 'persis-infinity') {
          if (env.OLLAMA_BASE_URL) {
            text = await callOllama(messages, instruction, env);
          } else {
            text = await callGemini(messages, instruction, env.GEMINI_API_KEY_PERSIS_19 || '');
          }
        } else {
          text = await callGemini(messages, instruction, env.GEMINI_API_KEY_PERSIS_19 || '');
        }

        return Response.json({ text }, { headers: corsHeaders });
      } catch (err: any) {
        console.error(`[${requestId}] Chat error:`, err?.message || err);
        return Response.json({ error: err?.message || 'Internal server error' }, { status: 500, headers: corsHeaders });
      }
    }

    if (path === '/api/chat/stream' && request.method === 'POST') {
      const requestId = 'req_' + Math.random().toString(36).substring(2, 9);
      try {
        const body = await request.json() as any;
        const { messages, modelId = 'persis-ride', systemInstruction } = body;

        if (!messages || !Array.isArray(messages)) {
          return Response.json({ error: 'Messages array is required' }, { status: 400, headers: corsHeaders });
        }

        const instruction = systemInstruction || SYSTEM_INSTRUCTIONS[modelId] || SYSTEM_INSTRUCTIONS['persis-ride'];
        let text = '';

        if (modelId === 'persis-wings') {
          if (env.GROQ_API_KEY_PERSIS_WINGS) {
            text = await callGroq(messages, instruction, env.GROQ_API_KEY_PERSIS_WINGS);
          } else {
            text = await callGemini(messages, instruction, env.GEMINI_API_KEY_PERSIS_19 || '');
          }
        } else if (modelId === 'persis-infinity') {
          if (env.OLLAMA_BASE_URL) {
            text = await callOllama(messages, instruction, env);
          } else {
            text = await callGemini(messages, instruction, env.GEMINI_API_KEY_PERSIS_19 || '');
          }
        } else {
          text = await callGemini(messages, instruction, env.GEMINI_API_KEY_PERSIS_19 || '');
        }

        const stream = new ReadableStream({
          start(controller) {
            const encoder = new TextEncoder();
            const chunkSize = 15;
            for (let i = 0; i < text.length; i += chunkSize) {
              const chunk = text.slice(i, i + chunkSize);
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk })}\n\n`));
            }
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        });

        return new Response(stream, {
          headers: {
            ...corsHeaders,
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
          }
        });
      } catch (err: any) {
        console.error(`[${requestId}] Stream error:`, err?.message || err);
        const errorStream = new ReadableStream({
          start(controller) {
            const encoder = new TextEncoder();
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: err?.message || 'Stream error' })}\n\n`));
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        });
        return new Response(errorStream, {
          headers: {
            ...corsHeaders,
            'Content-Type': 'text/event-stream',
          }
        });
      }
    }

    return new Response('Not found', { status: 404, headers: corsHeaders });
  }
};
