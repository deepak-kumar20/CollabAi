const { getModel, enabled } = require('../config/gemini');

const QUICK_ACTION_PROMPTS = {
  summarize: 'Summarize the following text in 3-5 concise bullet points:',
  improve: 'Rewrite the following text to be clearer, more concise, and professional. Return only the improved text without commentary:',
  'fix-grammar': 'Fix grammar, spelling, and punctuation in the following text. Return only the corrected text without commentary:',
  generate: 'Continue writing the following text in the same tone and style. Add 2-3 more sentences that flow naturally:',
  'meeting-notes': 'Extract key meeting notes from the following transcript. Format as: ## Decisions, ## Action Items, ## Discussion Points.',
  'task-list': 'Extract a list of actionable tasks from the following text. Format each as a bullet starting with a verb.',
};

function isEnabled() {
  return enabled;
}

async function chat(history) {
  // history: [{ role: 'user' | 'assistant', content }]
  if (!enabled) {
    return mockReply(history[history.length - 1]?.content);
  }

  const model = getModel();
  // Gemini expects { role, parts: [{ text }] } and uses 'model' instead of 'assistant'
  const contents = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  try {
    const result = await model.generateContent({ contents });
    return result.response.text();
  } catch (err) {
    console.error('[ai] gemini error:', err.message);
    throw new Error(err.message || 'AI request failed');
  }
}

async function quickAction(action, text) {
  const promptPrefix = QUICK_ACTION_PROMPTS[action];
  if (!promptPrefix) {
    throw new Error(`Unknown action: ${action}`);
  }
  const fullPrompt = `${promptPrefix}\n\n---\n${text}\n---`;
  return chat([{ role: 'user', content: fullPrompt }]);
}

async function generateTitle(firstUserMessage) {
  if (!enabled) {
    return firstUserMessage.slice(0, 60) + (firstUserMessage.length > 60 ? '…' : '');
  }
  try {
    const model = getModel();
    const result = await model.generateContent(
      `Give a very short title (max 6 words, no quotes, no punctuation at end) ` +
        `that captures the topic of this question:\n"${firstUserMessage}"`
    );
    return result.response.text().replace(/["'.]/g, '').trim().slice(0, 60);
  } catch {
    return firstUserMessage.slice(0, 60);
  }
}

function mockReply(prompt) {
  return (
    `(Demo mode — Gemini API key not configured.)\n\n` +
    `You asked: "${(prompt || '').slice(0, 120)}"\n\n` +
    `Set GEMINI_API_KEY in server/.env to get real AI responses. ` +
    `You can get one free at https://aistudio.google.com/app/apikey`
  );
}

module.exports = { isEnabled, chat, quickAction, generateTitle, QUICK_ACTION_PROMPTS };
