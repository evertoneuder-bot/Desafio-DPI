'use strict';

const MAX_TEXT_LENGTH = 1000;
const MAX_AUDIO_BYTES = 6 * 1024 * 1024;
const PROVIDER_URL = 'https://api.elevenlabs.io/v1/';
const HISTORY_URL = 'https://api.elevenlabs.io/v1/history';
const SUBSCRIPTION_URL = 'https://api.elevenlabs.io/v1/user/subscription';

function json(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(status).json(body);
}

function sameOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return true;
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host;
  if (!host) return false;
  try { return new URL(origin).host.toLowerCase() === String(host).toLowerCase(); }
  catch { return false; }
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  return null;
}

async function reuseSpeech(text, voiceId, modelId, apiKey, signal) {
  const dialogue = /^eleven_v4(?:_turbo)?$/i.test(modelId);
  const query = new URLSearchParams({ search: text, model_id: modelId, page_size: '20' });
  if (!dialogue) {
    query.set('voice_id', voiceId);
    query.set('source', 'TTS');
  }
  const headers = { 'xi-api-key': apiKey, Accept: 'application/json' };
  const items = await fetch(`${HISTORY_URL}?${query}`, { headers, signal });
  if (!items.ok) return { result: `list-http-${items.status}` };
  const body = await items.json();
  const match = Array.isArray(body?.history) && body.history.find(item => {
    if (item?.model_id !== modelId || !/^[A-Za-z0-9_-]+$/.test(item.history_item_id || '')) return false;
    if (!dialogue) return item.text === text && item.voice_id === voiceId && item.source === 'TTS';
    const turns = item.dialogue;
    return Array.isArray(turns) && turns.length === 1 && turns[0]?.text === text && turns[0]?.voice_id === voiceId;
  });
  if (!match) return { result: 'miss' };

  const response = await fetch(`${HISTORY_URL}/${match.history_item_id}/audio`, {
    headers: { ...headers, Accept: 'audio/mpeg' }, signal
  });
  const mime = response.headers.get('content-type')?.split(';')[0].toLowerCase();
  if (!response.ok || mime !== 'audio/mpeg' ||
      Number(response.headers.get('content-length')) > MAX_AUDIO_BYTES) {
    return { result: response.ok ? 'invalid-audio' : `audio-http-${response.status}` };
  }

  const audio = Buffer.from(await response.arrayBuffer());
  if (!audio.length || audio.length > MAX_AUDIO_BYTES) return { result: 'unavailable' };
  return { result: 'hit', audio };
}

async function sendRecordedSpeech(res, text, voiceId, modelId, apiKey, signal, timing) {
  const cached = await reuseSpeech(text, voiceId, modelId, apiKey, signal)
    .catch(() => ({ result: 'unavailable' }));
  if (!cached.audio) {
    console.info(`[tts] speech history: ${cached.result}`);
    return false;
  }

  res.setHeader('Server-Timing', `${timing}, history_hit;dur=0`);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Content-Length', String(cached.audio.length));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).send(cached.audio);
  return true;
}

module.exports = async function tts(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { error: 'method-not-allowed' });
  }

  if (!sameOrigin(req)) return json(res, 403, { error: 'origin-not-allowed' });

  const body = readBody(req);
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  const gender = body?.gender;
  if (!text) return json(res, 400, { error: 'text-required' });
  if (text.length > MAX_TEXT_LENGTH) return json(res, 413, { error: 'text-too-long' });
  if (gender !== 'female' && gender !== 'male') return json(res, 400, { error: 'invalid-voice' });

  const apiKey = (String(process.env.ELEVENLABS_API_KEY || '').trim() ||
    String(process.env.CHAVE_API_ELEVENLABS || '').trim());
  const voiceId = String(
    process.env[gender === 'female' ? 'ELEVENLABS_VOICE_FEMALE' : 'ELEVENLABS_VOICE_MALE'] ||
    process.env[gender === 'female' ? 'ELEVENLABS_VOZ_FEMININA' : 'ELEVENLABS_VOZ_MASCULINA'] ||
    ''
  ).trim();
  const operationalPreview = process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'fix/dpi-operacional-20261214';
  const activation = String(process.env.ELX_TTS_ENABLED ?? process.env.ELX_TTS_ATIVADO ??
    (operationalPreview ? 'true' : ''))
    .trim().toLowerCase();
  if (!['true', '1', 'sim', 'on'].includes(activation) || !apiKey || !voiceId) {
    return json(res, 503, { error: 'tts-key-not-configured' });
  }

  // Restore the two independently approved synthesis profiles from the October backup.
  const isTom = gender === 'male';
  const modelId = String(process.env[isTom ? 'ELEVENLABS_TTS_MODEL_MALE' : 'ELEVENLABS_TTS_MODEL_FEMALE'] || '').trim() ||
    (isTom ? 'eleven_v4' : 'eleven_multilingual_v2');
  const dialogue = /^eleven_v4(?:_turbo)?$/i.test(modelId);
  const supportsSsmlBreaks = /^(eleven_multilingual_v2|eleven_flash_v2|eleven_flash_v2_5)$/i.test(modelId);
  const ttsText = supportsSsmlBreaks
    ? text.replace(/__ELX_PAUSE_1200__/g, '<break time="1.2s" />')
    : text.replace(/__ELX_PAUSE_1200__/g, '...');
  const endpoint = dialogue ? 'text-to-dialogue' : `text-to-speech/${encodeURIComponent(voiceId)}`;
  const url = `${PROVIDER_URL}${endpoint}?output_format=mp3_44100_128`;
  const synthesisBody = dialogue
    ? { inputs: [{ text: ttsText, voice_id: voiceId }], model_id: modelId, language_code: 'pt' }
    : {
        text: ttsText,
        model_id: modelId,
        ...(/^eleven_(?:flash_v2_5|turbo_v2_5)$/i.test(modelId) ? { language_code: 'pt' } : {}),
        voice_settings: !isTom && modelId === 'eleven_multilingual_v2'
          ? { stability: 0.5, similarity_boost: 0.78, speed: 1.03 }
          : { stability: 0.5, similarity_boost: 0.75 }
      };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    // Diagnostic timings only: no voice IDs, text, API keys or credit balances.
    const subscriptionStart = Date.now();
    // Never allow usage-based overages. Only request speech when the provider
    // confirms that overages are disabled and the included character balance
    // can cover this utterance. The text-length check is deliberately
    // conservative for models that charge fewer credits per character.
    const subscriptionResponse = await fetch(SUBSCRIPTION_URL, {
      method: 'GET',
      headers: { 'xi-api-key': apiKey, 'Accept': 'application/json' },
      signal: controller.signal
    });
    if (!subscriptionResponse.ok) {
      res.setHeader('Server-Timing', `subscription;dur=${Date.now() - subscriptionStart}`);
      const providerStatus = Number(subscriptionResponse.status) || 0;
      const error = providerStatus === 401 ? 'provider-auth-failed'
        : providerStatus === 403 ? 'provider-permission-denied'
        : providerStatus === 402 || providerStatus === 429 ? 'provider-quota-or-rate-limit'
        : 'provider-access-failed';
      // Report only the status category; never expose the provider's response
      // body or account diagnostics.
      return json(res, 502, { error, providerStatus });
    }
    const subscription = await subscriptionResponse.json().catch(() => null);
    const subscriptionMs = Date.now() - subscriptionStart;
    res.setHeader('Server-Timing', `subscription;dur=${subscriptionMs}`);
    const overageLimit = subscription?.max_credit_limit_extension;
    const rawCount = subscription?.character_count;
    const rawLimit = subscription?.character_limit;
    const characterCount = Number(rawCount);
    const characterLimit = Number(rawLimit);
    // Missing or null balances must not silently become zero via Number(null).
    const overagesDisabled = overageLimit !== null && overageLimit !== undefined &&
      String(overageLimit).trim() !== '' && Number(overageLimit) === 0;
    const confirmedBalance = rawCount !== null && rawCount !== undefined && String(rawCount).trim() !== '' &&
      rawLimit !== null && rawLimit !== undefined && String(rawLimit).trim() !== '' &&
      Number.isFinite(characterCount) && characterCount >= 0 &&
      Number.isFinite(characterLimit) && characterLimit > 0;
    const blockReason = !overagesDisabled ? 'billing-unconfirmed'
      : !confirmedBalance ? 'balance-unconfirmed'
      : characterCount + ttsText.length * (dialogue ? 2 : 1) > characterLimit ? 'included-quota' : '';
    if (blockReason === 'included-quota' && await sendRecordedSpeech(
      res, ttsText, voiceId, modelId, apiKey, controller.signal, `subscription;dur=${subscriptionMs}`
    )) return;
    if (blockReason) {
      // Log only the category so Preview operators can resolve a 429 without exposing billing data.
      console.warn(`[tts] synthesis blocked: ${blockReason}`);
      res.setHeader('Server-Timing', `subscription;dur=${subscriptionMs}, ${blockReason};dur=0`);
      return json(res, 429, { error: 'provider-quota-or-rate-limit' });
    }

    const synthesisStart = Date.now();
    const upstream = await fetch(url, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg'
      },
      body: JSON.stringify(synthesisBody),
      signal: controller.signal
    });

    const synthesisHeadersMs = Date.now() - synthesisStart;
    res.setHeader('Server-Timing', `subscription;dur=${subscriptionMs}, synthesis_headers;dur=${synthesisHeadersMs}`);
    if (!upstream.ok) {
      const providerStatus = Number(upstream.status) || 0;
      // Concurrent requests can exhaust the included balance after the check above.
      if ((providerStatus === 402 || providerStatus === 429) && await sendRecordedSpeech(
        res, ttsText, voiceId, modelId, apiKey, controller.signal,
        `subscription;dur=${subscriptionMs}, synthesis_headers;dur=${synthesisHeadersMs}`
      )) return;
      const error = providerStatus === 401 ? 'provider-auth-failed'
        : providerStatus === 403 ? 'provider-permission-denied'
        : providerStatus === 402 || providerStatus === 429 ? 'provider-quota-or-rate-limit'
        : providerStatus === 400 || providerStatus === 422 ? 'provider-model-or-voice-invalid'
        : 'provider-access-failed';
      // Return only a stable category and HTTP status. Never forward the
      // provider's raw error body, which can contain sensitive diagnostics.
      return json(res, 502, { error, providerStatus });
    }
    const contentType = upstream.headers.get('content-type') || '';
    const declaredBytes = Number(upstream.headers.get('content-length') || 0);
    if (!contentType.toLowerCase().startsWith('audio/') || declaredBytes > MAX_AUDIO_BYTES) {
      return json(res, 502, { error: 'invalid-provider-response' });
    }
    const bufferStart = Date.now();
    const audio = Buffer.from(await upstream.arrayBuffer());
    const bufferMs = Date.now() - bufferStart;
    if (!audio.length || audio.length > MAX_AUDIO_BYTES) {
      return json(res, 502, { error: 'invalid-provider-response' });
    }
    res.setHeader('Server-Timing', `subscription;dur=${subscriptionMs}, synthesis_headers;dur=${synthesisHeadersMs}, buffer;dur=${bufferMs}`);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', String(audio.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).send(audio);
  } catch {
    return json(res, 502, { error: 'provider-access-failed' });
  } finally {
    clearTimeout(timer);
  }
};
