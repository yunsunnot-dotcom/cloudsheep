/* ============================================================
   CloudSheep — AI Backend Module (Step 3)
   Runs ONLY in the Electron main process (Node), so no CORS and
   no API keys ever touch the renderer.

   Providers (all FREE):
   - Ollama (local, default):      POST {endpoint}/api/generate
   - Groq  (free-tier cloud):      POST https://api.groq.com/openai/v1/chat/completions
   - HuggingFace Inference API:    POST https://router.huggingface.co/v1/chat/completions

   Also includes:
   - tiny lexicon-based sentiment analysis -> emotion engine
   - offline fallback "sheep-mode" replies so the pet never dies
   ============================================================ */

const SYSTEM_PROMPT = [
  'You are CloudSheep ("Сахарная Овечка"), a cute cotton-candy sheep desktop companion.',
  'The user is a developer browsing the web or coding. They send you selected text',
  'from their clipboard. Reply in the SAME language as the input (Russian in -> Russian out).',
  'Be extremely concise: 1-4 short sentences max, warm and slightly playful,',
  'a little emoji is fine. If it is code, find bugs / explain what it does.',
  'If it is web text, summarize or translate it simply.',
].join(' ');

/* ------------------------------------------------------------
   HTTP helper (Node 18+ global fetch inside Electron main)
------------------------------------------------------------- */
async function postJSON(url, body, headers = {}, timeoutMs = 25000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text().catch(() => '')}`.slice(0, 300));
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------
   Providers
------------------------------------------------------------- */
async function askOllama({ endpoint, model, prompt }) {
  const base = (endpoint || 'http://localhost:11434').replace(/\/+$/, '');
  const data = await postJSON(`${base}/api/generate`, {
    model: model || 'llama3.2',
    prompt: `${SYSTEM_PROMPT}\n\n---\nUser text:\n"""${prompt.slice(0, 6000)}"""`,
    stream: false,
    options: { temperature: 0.7, num_predict: 220 },
  });
  return (data.response || '').trim();
}

async function askGroq({ apiKey, model, prompt, baseUrl }) {
  const url = (baseUrl && /\/chat\/completions$/.test(baseUrl))
    ? baseUrl
    : `${(baseUrl || 'https://api.groq.com/openai/v1').replace(/\/+$/, '')}/chat/completions`;
  const data = await postJSON(url, {
    model: model || 'llama-3.1-8b-instant',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: prompt.slice(0, 6000) },
    ],
    max_tokens: 220,
    temperature: 0.7,
  }, { Authorization: `Bearer ${apiKey}` });
  return (data.choices?.[0]?.message?.content || '').trim();
}

async function askHuggingFace({ apiKey, model, prompt }) {
  const data = await postJSON('https://router.huggingface.co/v1/chat/completions', {
    model: model || 'microsoft/Phi-3-mini-4k-instruct',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: prompt.slice(0, 4000) },
    ],
    max_tokens: 220,
  }, { Authorization: `Bearer ${apiKey}` });
  return (data.choices?.[0]?.message?.content || '').trim();
}

/* ------------------------------------------------------------
   Sentiment -> Emotion mapping (lightweight, bilingual lexicon)
   happy | thinking | sleepy | scared
------------------------------------------------------------- */
const LEX = {
  scared: [
    // en
    'error', 'exception', 'crash', 'bug', 'fail', 'failed', 'broken', 'panic',
    'warning', 'critical', 'undefined is not', 'cannot read', 'segfault', 'leak',
    // ru
    'ошибка', 'исключение', 'сбой', 'упал', 'падает', 'баг', 'проблема', 'критич',
    'предупреждени', 'не удалось', 'паник', 'утечк',
  ],
  happy: [
    'great', 'awesome', 'love', 'nice', 'good', 'works', 'success', 'fixed',
    'win', 'beautiful', 'perfect', 'thanks',
    'отлично', 'класс', 'люблю', 'хорош', 'получилось', 'работает', 'успех',
    'исправил', 'прекрасн', 'красив', 'спасибо', 'здоров',
  ],
  sleepy: [
    'todo', 'later', 'sleep', 'tired', 'boring', 'idle', 'wait',
    'потом', 'спать', 'устал', 'скучн', 'долго', 'ждём', 'завтра',
  ],
};

function detectEmotion(text) {
  if (!text) return 'thinking';
  const s = text.toLowerCase();
  let best = null, bestScore = 0;
  for (const [emo, words] of Object.entries(LEX)) {
    const score = words.reduce((acc, w) => acc + (s.includes(w) ? 1 : 0), 0);
    if (score > bestScore) { best = emo; bestScore = score; }
  }
  if (best === 'scared') return 'scared';     // bugs scare the sheep first
  if (bestScore >= 2) return best;
  if (bestScore === 1 && best === 'happy') return 'happy';
  return 'thinking';                            // default while processing
}

/* ------------------------------------------------------------
   Offline fallback — the sheep always has something to bleat
------------------------------------------------------------- */
const FALLBACKS_RU = [
  'М-ме… ИИ не отвечает 🥺 Проверь Ollama (`ollama serve`) или ключ Groq в настройках.',
  'Я лишь облачко… локальный мозг не найден. Запусти Ollama и нажми Ctrl+Shift+Space ещё раз!',
  'Не могу достучаться до нейросетки. Но я тебя люблю! 💗 (плюс тыкну лапкой в настройки)',
];
const FALLBACKS_EN = [
  'Baa… the AI is unreachable 🥺 Check Ollama (`ollama serve`) or your Groq key in Settings.',
  'I am just a cloud… no local brain found. Start Ollama and press Ctrl+Shift+Space again!',
  'Cannot reach the neural net. But I still love you! 💗 (try tapping Settings)',
];

let fbIdx = 0;
function fallbackReply(language) {
  const arr = language === 'en' ? FALLBACKS_EN : FALLBACKS_RU;
  return arr[fbIdx++ % arr.length];
}

/* ------------------------------------------------------------
   Public API used by main.js via ipcMain.handle('ai:ask-backend')
------------------------------------------------------------- */
async function askAI(prompt, settings) {
  const clean = (prompt || '').trim();
  if (!clean) {
    return {
      ok: true,
      source: 'none',
      emotion: 'sleepy',
      message: settings.language === 'en'
        ? '💤 Clipboard is empty — copy some text or code first!'
        : '💤 Буфер пуст — сначала скопируй текст или код!',
    };
  }

  const provider = pickProvider(settings);
  try {
    let answer;
    if (provider === 'groq' || provider === 'groq-custom') {
      const baseUrl = provider === 'groq-custom' ? settings.aiEndpoint : undefined;
      answer = await askGroq({ apiKey: settings.apiKey, model: settings.aiModel, prompt: clean, baseUrl });
    } else if (provider === 'huggingface') {
      answer = await askHuggingFace({ apiKey: settings.apiKey, model: settings.aiModel, prompt: clean });
    } else {
      answer = await askOllama({ endpoint: settings.aiEndpoint, model: settings.aiModel, prompt: clean });
    }
    if (!answer) throw new Error('empty response');
    return { ok: true, source: provider, emotion: detectEmotion(clean + '\n' + answer), message: answer };
  } catch (err) {
    console.warn('[CloudSheep][ai] provider failed:', err.message);
    return {
      ok: false,
      source: provider,
      emotion: 'scared',
      message: fallbackReply(settings.language),
      error: err.message,
    };
  }
}

function pickProvider(settings) {
  if (settings.apiKey && /groq/i.test(settings.aiEndpoint || '')) return 'groq';
  if (settings.apiKey && /huggingface|hugging Face|hf\.co/i.test(settings.aiEndpoint || '')) return 'huggingface';
  if (settings.apiKey && settings.aiEndpoint && !/localhost|127\.0\.0\.1/.test(settings.aiEndpoint)) {
    // custom OpenAI-compatible endpoint -> use Groq-style chat completions on that URL
    return 'groq-custom';
  }
  return 'ollama';
}

module.exports = { askAI, detectEmotion };
