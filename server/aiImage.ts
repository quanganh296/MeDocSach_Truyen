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

async function generateWithGemini(
  prompt: string,
  apiKey: string,
  customModel?: string
): Promise<Buffer> {
  const base = 'https://generativelanguage.googleapis.com/v1beta';
  const key = apiKey.trim();

  const generateModels: string[] = [];
  const imagenModels: string[] = [];
  let allCount = 0;
  let pageToken = '';

  for (let page = 0; page < 5; page++) {
    const listRes = await fetch(
      `${base}/models?pageSize=1000&key=${encodeURIComponent(key)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`
    );
    if (!listRes.ok) {
      const errText = await listRes.text();
      throw new Error(`Khóa Gemini API lỗi (${listRes.status}): ${errText.slice(0, 180)}`);
    }
    const listData = (await listRes.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
      nextPageToken?: string;
    };
    const items = listData.models ?? [];
    allCount += items.length;
    for (const m of items) {
      const id = (m.name || '').replace(/^models\//, '');
      const methods = m.supportedGenerationMethods ?? [];
      if (/gemini.*image/i.test(id) && methods.includes('generateContent')) {
        if (!generateModels.includes(id)) generateModels.push(id);
      } else if (/^imagen/i.test(id) && methods.includes('predict')) {
        if (!imagenModels.includes(id)) imagenModels.push(id);
      }
    }
    if (!listData.nextPageToken) break;
    pageToken = listData.nextPageToken;
  }

  const rank = (name: string) => {
    let score = 0;
    if (name.includes('3.1')) score += 40;
    else if (name.includes('3.0') || name.includes('gemini-3-')) score += 30;
    else if (name.includes('2.5')) score += 20;
    else if (name.includes('4.0')) score += 35;
    if (name.includes('flash')) score += 8;
    if (name.includes('fast')) score += 5;
    if (!name.includes('preview') && !name.includes('exp')) score += 4;
    return -score;
  };
  generateModels.sort((a, b) => rank(a) - rank(b));
  imagenModels.sort((a, b) => rank(a) - rank(b));

  const generateCandidates: string[] = [];
  const imagenCandidates: string[] = [];
  if (customModel?.trim()) {
    if (/^imagen/i.test(customModel.trim())) imagenCandidates.push(customModel.trim());
    else generateCandidates.push(customModel.trim());
  }
  for (const m of generateModels) if (!generateCandidates.includes(m)) generateCandidates.push(m);
  for (const m of imagenModels) if (!imagenCandidates.includes(m)) imagenCandidates.push(m);

  if (generateCandidates.length === 0 && imagenCandidates.length === 0) {
    throw new Error(
      `Khóa Gemini API hợp lệ (${allCount} model văn bản), nhưng chưa có model vẽ ảnh (Gemini Image / Imagen) nào khả dụng cho khóa này. Hãy bật Billing trên Google AI Studio hoặc chọn Pollinations AI (Miễn phí).`
    );
  }

  const attempts: Array<{ model: string; status: number; message: string }> = [];

  for (const model of generateCandidates) {
    const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    for (const modalities of [['TEXT', 'IMAGE'], ['IMAGE']]) {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Create a character portrait illustration: ${prompt}` }] }],
          generationConfig: { responseModalities: modalities },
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
        attempts.push({ model, status: 200, message: 'Không trả về ảnh.' });
        break;
      }

      let msg = '';
      try {
        const j = (await res.json()) as { error?: { message?: string } };
        msg = j.error?.message || '';
      } catch {
        msg = '';
      }
      if (res.status === 400 && /modalit/i.test(msg) && modalities.length === 2) continue;
      attempts.push({ model, status: res.status, message: msg });
      break;
    }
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
      const data = (await res.json()) as { predictions?: Array<{ bytesBase64Encoded?: string }> };
      const b64 = data.predictions?.[0]?.bytesBase64Encoded;
      if (b64) return Buffer.from(b64, 'base64');
    } else {
      let msg = '';
      try {
        const j = (await res.json()) as { error?: { message?: string } };
        msg = j.error?.message || '';
      } catch {
        msg = '';
      }
      attempts.push({ model, status: res.status, message: msg });
    }
  }

  const primary =
    attempts.find((a) => a.status === 429) ||
    attempts.find((a) => a.status === 403 || a.status === 400) ||
    attempts[0];

  if (primary?.status === 429) {
    throw new Error(
      `Gemini (${primary.model}) báo hết hạn mức vẽ ảnh miễn phí (429). Hãy bật Billing trên Google AI Studio hoặc chuyển sang Pollinations AI (Miễn phí). Chi tiết: ${primary.message.slice(0, 140)}`
    );
  }
  throw new Error(
    `Gemini (${primary?.model || 'N/A'}) lỗi (${primary?.status || 'unknown'}): ${primary?.message?.slice(0, 200) || 'Không rõ nguyên nhân'}`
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
      buffer = await generateWithGemini(input.prompt, settings.geminiApiKey, settings.geminiModel);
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

