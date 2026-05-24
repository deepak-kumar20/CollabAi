const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('./env');

const enabled = Boolean(env.gemini.apiKey);
let client = null;
if (enabled) {
  client = new GoogleGenerativeAI(env.gemini.apiKey);
}

function getModel(name = 'gemini-2.5-flash-lite') {
  if (!client) return null;
  return client.getGenerativeModel({ model: name });
}

module.exports = { client, enabled, getModel };
