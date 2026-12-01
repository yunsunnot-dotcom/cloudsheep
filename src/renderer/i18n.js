/* ============================================================
   CloudSheep — i18n (react-i18next, RU / EN)
============================================================ */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

export const RESOURCES = {
  ru: {
    translation: {
      appName: 'Сахарная Овечка',
      menu: {
        ask: 'Спросить ИИ',
        emotion: 'Сменить настроение',
        settings: 'Настройки',
        game: 'Мини-игра: Поймай звезду',
        quit: 'Выход',
      },
      emotions: {
        happy: 'Радостная',
        thinking: 'Задумалась',
        sleepy: 'Сонная',
        scared: 'Растерянная',
      },
      settings: {
        title: 'Настройки',
        scale: 'Размер овечки',
        opacity: 'Прозрачность',
        fontFamily: 'Шрифт',
        fontSize: 'Размер текста',
        language: 'Язык',
        aiEndpoint: 'AI-эндпоинт (Ollama / Groq)',
        aiModel: 'Модель',
        apiKey: 'API-ключ (Groq / HF, необязательно)',
        apiKeyHint: 'Пусто = локальная Ollama. Ключ + URL groq.com/huggingface = облако.',
        testAi: 'Проверить связь',
        testing: 'Проверяю…',
        save: 'Сохранено ✓',
        close: 'Закрыть',
      },
      ai: {
        thinking: 'Хм… думаю 🤔',
        emptyClipboard: 'Буфер пуст — скопируй код или текст, потом жми Ctrl+Shift+Space!',
        received: 'Получила {{count}} символов из буфера…',
        stub: '(ответ ИИ появится в шаге 3)',
        error: 'Не удалось связаться с ИИ. Проверь эндпоинт в настройках.',
        greeting: 'Привет! Я Сахарная Овечка ☁️ Напиши мне что-нибудь!',
        testOk: '✅ {{source}} на связи! Овечка думает быстро.',
        testFail: '🥺 Не удалось: {{error}}',
      },
      game: {
        title: 'Поймай звезду ⭐',
        score: 'Очки: {{score}}',
        time: 'Время: {{time}}с',
        start: 'Начать',
        again: 'Ещё раз!',
        best: 'Рекорд: {{best}}',
        hint: 'Кликай по звёздам, пока они не исчезли!',
      },
      bubble: {
        placeholder: 'Облачко для ответов ИИ…',
      },
    },
  },
  en: {
    translation: {
      appName: 'CloudSheep',
      menu: {
        ask: 'Ask AI',
        emotion: 'Change Emotion',
        settings: 'Settings',
        game: 'Mini-game: Catch the Star',
        quit: 'Quit',
      },
      emotions: {
        happy: 'Happy',
        thinking: 'Thinking',
        sleepy: 'Sleepy',
        scared: 'Confused',
      },
      settings: {
        title: 'Settings',
        scale: 'Sheep size',
        opacity: 'Opacity',
        fontFamily: 'Font family',
        fontSize: 'Font size',
        language: 'Language',
        aiEndpoint: 'AI endpoint (Ollama / Groq)',
        aiModel: 'Model',
        apiKey: 'API key (Groq / HF, optional)',
        apiKeyHint: 'Empty = local Ollama. Key + groq.com/huggingface URL = cloud.',
        testAi: 'Test connection',
        testing: 'Testing…',
        save: 'Saved ✓',
        close: 'Close',
      },
      ai: {
        thinking: 'Hmm… thinking 🤔',
        emptyClipboard: 'Clipboard is empty — copy some code or text, then press Ctrl+Shift+Space!',
        received: 'Got {{count}} chars from the clipboard…',
        stub: '(AI answer arrives in Step 3)',
        error: 'Could not reach the AI. Check the endpoint in Settings.',
        greeting: 'Hi! I am CloudSheep ☁️ Ask me anything!',
        testOk: '✅ {{source}} is reachable! The sheep thinks fast.',
        testFail: '🥺 Failed: {{error}}',
      },
      game: {
        title: 'Catch the Star ⭐',
        score: 'Score: {{score}}',
        time: 'Time: {{time}}s',
        start: 'Start',
        again: 'Play again!',
        best: 'Best: {{best}}',
        hint: 'Click the stars before they fade away!',
      },
      bubble: {
        placeholder: 'Cloud bubble for AI answers…',
      },
    },
  },
};

i18n.use(initReactI18next).init({
  resources: RESOURCES,
  lng: 'ru',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
