/**
 * openai-helpers.js
 * Funções compartilhadas pelos geradores de artigo:
 *  - chatParams(): parâmetros do modelo de texto (variável OPENAI_MODEL)
 *  - generateImage(): gera a imagem do artigo (variável OPENAI_IMAGE_MODEL)
 *
 * Variáveis do repositório (Settings → Secrets and variables → Actions → Variables):
 *  OPENAI_MODEL         modelo de texto dos artigos longos (ex.: gpt-6.2-sol)
 *  OPENAI_IMAGE_MODEL   modelo de imagem (padrão: gpt-image-2.5-flare)
 *  OPENAI_IMAGE_QUALITY low | medium | high (padrão: high)
 *  GENERATE_IMAGES      "0" desliga a geração de imagens (usa as fotos fixas)
 */

import https from 'https';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const OPENAI_KEY = process.env.OPENAI_API_KEY;

/**
 * Monta os parâmetros do modelo de texto.
 * Modelos novos (GPT-5/6) não aceitam max_tokens nem temperature personalizada.
 */
export function chatParams(defaultModel, maxTokens, temperature) {
  const model = (process.env.OPENAI_MODEL || '').trim() || defaultModel;
  const legacy = /^gpt-(3|4)/.test(model);
  const params = {
    model,
    // modelos de raciocínio gastam tokens "pensando": damos folga
    max_completion_tokens: legacy ? maxTokens : Math.max(maxTokens * 4, 16000),
  };
  if (legacy && temperature !== undefined) params.temperature = temperature;
  return params;
}

function postJSON(path, payload, timeoutMs = 180000) {
  const body = JSON.stringify(payload);
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'api.openai.com',
      path,
      method: 'POST',
      headers: {
        'Authorization':  `Bearer ${OPENAI_KEY}`,
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) return reject(new Error(json.error.message));
          resolve(json);
        } catch (e) { reject(e); }
      });
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('timeout na API de imagens')));
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * Gera a imagem de capa do artigo e salva em assets/ia/AAAA-MM/<slug>.webp.
 * Retorna a URL absoluta da imagem, ou null se falhar (o script usa a foto fixa).
 */
export async function generateImage({ root, siteUrl, slug, title, description, context = '' }) {
  if (process.env.GENERATE_IMAGES === '0') return null;

  const model   = (process.env.OPENAI_IMAGE_MODEL || '').trim() || 'gpt-image-2.5-flare';
  const quality = (process.env.OPENAI_IMAGE_QUALITY || '').trim() || 'high';

  const prompt = [
    'Fotografia editorial realista para a capa de uma matéria de um portal de notícias de negócios brasileiro.',
    `Tema da matéria: ${title}.`,
    description ? `Resumo: ${description}.` : '',
    context ? `Contexto: ${context}.` : '',
    'Estilo: fotojornalismo profissional, luz natural, cores sóbrias, composição horizontal limpa.',
    'Cenário brasileiro quando fizer sentido. Pessoas genéricas, nunca pessoas reais ou reconhecíveis.',
    'Proibido: qualquer texto, letras, números, logotipos, marcas, bandeiras de partidos ou marcas d\'água.',
  ].filter(Boolean).join(' ');

  const base = { model, prompt, size: '1536x1024', quality, n: 1 };

  let json;
  let ext = 'webp';
  try {
    json = await postJSON('/v1/images/generations', { ...base, output_format: 'webp', output_compression: 80 });
  } catch (e) {
    // Alguns modelos não aceitam escolher o formato: tenta no formato padrão
    if (!/output_format|output_compression|unknown parameter|unsupported/i.test(e.message)) {
      console.warn(`⚠️  Imagem não gerada (${e.message}). Usando foto padrão.`);
      return null;
    }
    try {
      json = await postJSON('/v1/images/generations', base);
      ext = 'png';
    } catch (e2) {
      console.warn(`⚠️  Imagem não gerada (${e2.message}). Usando foto padrão.`);
      return null;
    }
  }

  const b64 = json?.data?.[0]?.b64_json;
  if (!b64) {
    console.warn('⚠️  Resposta de imagem vazia. Usando foto padrão.');
    return null;
  }

  const month = new Date().toISOString().slice(0, 7);
  const dir   = join(root, 'assets', 'ia', month);
  mkdirSync(dir, { recursive: true });
  const file  = `${slug}.${ext}`;
  writeFileSync(join(dir, file), Buffer.from(b64, 'base64'));
  const url = `${siteUrl.replace(/\/$/, '')}/assets/ia/${month}/${file}`;
  console.log(`🖼️   Imagem gerada (${model}, ${quality}): assets/ia/${month}/${file}`);
  return url;
}
