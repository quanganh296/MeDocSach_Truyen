import type { AppSettings, AIProvider } from '../shared/types.js';
import { saveBufferImage } from './storage.js';

export interface GenerateAIImageInput {
  prompt: string;
  provider?: AIProvider;
  seed?: number;
}

export interface GenerateAIImageResult {
  imageUrl: string;
  providerUsed: AIProvider;
}

async function generateWithGemini(prompt: string, apiKey: string): Promise<Buffer> {
  const base = 'https://generativelanguage.googleapis.com/v1beta';
  const key = apiKey.trim();

  const discoveredGenerateModels: string[] = [];
  const discoveredImagenModels: string[] = [];

  const listRes = await fetch(`${base}/models?key=${encodeURIComponent(key)}`);
  if (listRes.ok) {
    const listData = (await listRes.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    for (const m of listData.models ?? []) {
      const id = (m.name || '').replace(/^models\//, '');
      const methods = m.supportedGenerationMethods ?? [];
      if (/gemini.*image/i.test(id) && methods.includes('generateContent')) {
        discoveredGenerateModels.push(id);
      } else if (/^imagen/i.test(id) && methods.includes('predict')) {
        discoveredImagenModels.push(id);
      }
    }
  } else if (listRes.status === 400 || listRes.status === 401 || listRes.status === 403) {
    const errText = await listRes.text();
    throw new Error(`Khóa Gemini API không hợp lệ (${listRes.status}): ${errText.slice(0, 180)}`);
  }

  const preferredOrder = [
    'gemini-3.1-flash-image',
    'gemini-3.1-flash-image-preview',
    'gemini-2.5-flash-image',
    'gemini-2.5-flash-image-preview',
    'gemini-3-pro-image-preview',
  ];
  const generateCandidates = Array.from(
    new Set([
      ...preferredOrder.filter((m) => discoveredGenerateModels.includes(m)),
      ...discoveredGenerateModels.filter((m) => !preferredOrder.includes(m)),
      ...preferredOrder,
    ])
  );

  const preferredImagen = [
    'imagen-4.0-fast-generate-001',
    'imagen-4.0-generate-001',
    'imagen-3.0-generate-002',
  ];
  const imagenCandidates = Array.from(
    new Set([
      ...preferredImagen.filter((m) => discoveredImagenModels.includes(m)),
      ...discoveredImagenModels.filter((m) => !preferredImagen.includes(m)),
    ])
  );

  let lastStatus = 0;
  let lastMsg = '';

  for (const model of generateCandidates) {
    const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Create a character portrait illustration: ${prompt}` }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
        }>;
      };
      const parts = data.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if (part.inlineData?.data) {
          return Buffer.from(part.inlineData.data, 'base64');
        }
      }
      continue;
    }

    lastStatus = res.status;
    try {
      const j = (await res.json()) as { error?: { message?: string } };
      lastMsg = j.error?.message || '';
    } catch {
      lastMsg = '';
    }
    if (res.status === 401 || res.status === 403) break;
  }

  for (const model of imagenCandidates) {
    const url = `${base}/models/${encodeURIComponent(model)}:predict?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: { sampleCount: 1, aspectRatio: '3:4' },
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        predictions?: Array<{ bytesBase64Encoded?: string }>;
      };
      const b64 = data.predictions?.[0]?.bytesBase64Encoded;
      if (b64) return Buffer.from(b64, 'base64');
    } else {
      lastStatus = res.status;
      try {
        const j = (await res.json()) as { error?: { message?: string } };
        lastMsg = j.error?.message || lastMsg;
      } catch {
        // ignore
      }
    }
  }

  if (lastStatus === 429) {
    throw new Error(
      `Gemini hết hạn mức vẽ ảnh miễn phí (429). Google AI Studio hiện giới hạn tạo ảnh ở gói miễn phí hoặc cần bật thanh toán${lastMsg ? ` — ${lastMsg.slice(0, 140)}` : ''}.`
    );
  }
  throw new Error(
    `Gemini API lỗi (${lastStatus || 'unknown'})${lastMsg ? `: ${lastMsg.slice(0, 180)}` : '. Không tìm thấy model tạo ảnh khả dụng cho khóa API này.'}`
  );
}

async function generateWithOpenAI(prompt: string, apiKey: string): Promise<Buffer> {
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt,
      n: 1,
      size: '1024x1024',
      response_format: 'b64_json',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API lỗi (${res.status}): ${errText.slice(0, 220)}`);
  }

  const data = (await res.json()) as { data?: Array<{ b64_json?: string }> };
  const b64 = data.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error('OpenAI không trả về dữ liệu ảnh.');
  }
  return Buffer.from(b64, 'base64');
}

async function generateWithHuggingFace(prompt: string, token: string): Promise<Buffer> {
  const res = await fetch(
    'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ inputs: prompt }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`HuggingFace API lỗi (${res.status}): ${errText.slice(0, 220)}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function generateWithPollinations(prompt: string, seed: number): Promise<Buffer> {
  const encoded = encodeURIComponent(prompt);
  const url = `https://image.pollinations.ai/prompt/${encoded}?width=768&height=1024&seed=${seed}&nologo=true`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'WebVietTruyen-Studio/1.0',
    },
  });
  if (!res.ok) {
    throw new Error(`Dịch vụ Pollinations đang bận hoặc giới hạn (${res.status}). Hãy dùng chế độ Chân dung Studio có sẵn hoặc cấu hình API Key trong Cài đặt.`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.startsWith('image/')) {
    throw new Error('Dịch vụ vẽ AI miễn phí không trả về hình ảnh hợp lệ. Vui lòng thử lại hoặc dùng API Key riêng.');
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function generateWithCustomSD(prompt: string, baseUrl: string, seed: number): Promise<Buffer> {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/sdapi/v1/txt2img`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      negative_prompt: 'lowres, blurry, bad anatomy, deformed, extra limbs, text, watermark',
      steps: 24,
      width: 640,
      height: 832,
      seed,
    }),
  });
  if (!res.ok) {
    throw new Error(`Stable Diffusion WebUI lỗi (${res.status}). Hãy chắc chắn bạn đã bật cờ --api.`);
  }
  const data = (await res.json()) as { images?: string[] };
  const b64 = data.images?.[0];
  if (!b64) {
    throw new Error('Stable Diffusion không trả về dữ liệu hình ảnh.');
  }
  return Buffer.from(b64, 'base64');
}

export async function generateCharacterAIImage(
  input: GenerateAIImageInput,
  settings: AppSettings
): Promise<GenerateAIImageResult> {
  const provider = input.provider ?? settings.aiProvider;
  const seed = input.seed ?? Math.floor(Math.random() * 999999);

  if (provider === 'none') {
    throw new Error(
      'Chưa chọn nhà cung cấp vẽ AI nâng cao. Hãy mở Cài đặt AI để chọn Pollinations (miễn phí) hoặc nhập API Key Gemini / OpenAI / HuggingFace / Stable Diffusion.'
    );
  }

  let buffer: Buffer;
  let ext = 'png';

  switch (provider) {
    case 'gemini': {
      if (!settings.geminiApiKey) {
        throw new Error('Chưa nhập Gemini API Key trong Cài đặt.');
      }
      buffer = await generateWithGemini(input.prompt, settings.geminiApiKey);
      break;
    }
    case 'openai': {
      if (!settings.openaiApiKey) {
        throw new Error('Chưa nhập OpenAI API Key trong Cài đặt.');
      }
      buffer = await generateWithOpenAI(input.prompt, settings.openaiApiKey);
      break;
    }
    case 'huggingface': {
      if (!settings.huggingfaceToken) {
        throw new Error('Chưa nhập HuggingFace Token trong Cài đặt.');
      }
      buffer = await generateWithHuggingFace(input.prompt, settings.huggingfaceToken);
      ext = 'jpg';
      break;
    }
    case 'pollinations': {
      buffer = await generateWithPollinations(input.prompt, seed);
      ext = 'jpg';
      break;
    }
    case 'custom_sd': {
      if (!settings.customSdUrl) {
        throw new Error('Chưa nhập địa chỉ Stable Diffusion WebUI trong Cài đặt.');
      }
      buffer = await generateWithCustomSD(input.prompt, settings.customSdUrl, seed);
      break;
    }
    default:
      throw new Error('Nhà cung cấp AI không được hỗ trợ.');
  }

  const imageUrl = saveBufferImage(buffer, ext, 'ai-char');
  return { imageUrl, providerUsed: provider };
}

