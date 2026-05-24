/* eslint-disable no-console */
/**
 * Verifies that all configured credentials actually work.
 *   - MongoDB  : connects and pings the cluster
 *   - Cloudinary (optional): ping API
 *   - Gemini    (optional): one short generate call against the configured model
 *
 * Run:  node scripts/check-env.js   (or npm run check)
 * Exits 0 if every REQUIRED check passes, 1 otherwise.
 */
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

const ok = (msg) => console.log(`${GREEN}✔${RESET} ${msg}`);
const fail = (msg) => console.log(`${RED}✖${RESET} ${msg}`);
const warn = (msg) => console.log(`${YELLOW}⚠${RESET} ${msg}`);
const info = (msg) => console.log(`${CYAN}ℹ${RESET} ${msg}`);
const detail = (msg) => console.log(`  ${DIM}${msg}${RESET}`);
const header = (label) =>
  console.log(`\n${CYAN}──── ${label} ────${RESET}`);

const results = { failed: 0, warned: 0, ok: 0 };

async function checkMongo() {
  header('MongoDB');
  if (!process.env.MONGO_URI) {
    fail('MONGO_URI is not set');
    results.failed += 1;
    return;
  }

  const mongoose = require('mongoose');
  mongoose.set('strictQuery', true);
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    ok('MongoDB connection succeeded');
    detail(`host:     ${conn.connection.host}`);
    detail(`database: ${conn.connection.name}`);

    // Ping
    const ping = await conn.connection.db.admin().ping();
    if (ping.ok === 1) {
      ok('Database ping returned ok');
    } else {
      warn('Ping returned unexpected payload');
      results.warned += 1;
    }
    results.ok += 1;
  } catch (err) {
    fail(`MongoDB connection failed: ${err.message}`);
    if (err.message.includes('IP')) {
      detail('Tip: in Atlas → Network Access → add 0.0.0.0/0 for testing');
    }
    if (err.message.includes('Authentication')) {
      detail('Tip: check the user/password in the connection string');
    }
    results.failed += 1;
  } finally {
    try {
      await mongoose.disconnect();
    } catch {}
  }
}

async function checkCloudinary() {
  header('Cloudinary');
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    warn('Cloudinary not configured — uploads will fall back to local disk (./uploads)');
    results.warned += 1;
    return;
  }

  try {
    const cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
    const ping = await cloudinary.api.ping();
    if (ping.status === 'ok') {
      ok('Cloudinary credentials work');
      detail(`cloud:    ${CLOUDINARY_CLOUD_NAME}`);
      detail('uploads will go to Cloudinary (not local disk)');
      results.ok += 1;
    } else {
      warn(`Unexpected ping response: ${JSON.stringify(ping)}`);
      results.warned += 1;
    }
  } catch (err) {
    fail(`Cloudinary auth failed: ${err.message}`);
    detail('Tip: verify CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET in Cloudinary dashboard');
    results.failed += 1;
  }
}

async function checkGemini() {
  header('Gemini');
  if (!process.env.GEMINI_API_KEY) {
    warn('GEMINI_API_KEY not set — /ai endpoints will return demo replies');
    results.warned += 1;
    return;
  }

  const modelName = 'gemini-2.5-flash-lite';
  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = client.getGenerativeModel({ model: modelName });

    const started = Date.now();
    const result = await model.generateContent('Reply with the single word: pong');
    const text = (result?.response?.text?.() || '').trim();
    const ms = Date.now() - started;

    if (text) {
      ok(`Gemini call succeeded (${ms} ms)`);
      detail(`model:    ${modelName}`);
      detail(`reply:    ${text.slice(0, 60)}${text.length > 60 ? '…' : ''}`);
      results.ok += 1;
    } else {
      warn('Gemini returned an empty response (key works but no text generated)');
      results.warned += 1;
    }
  } catch (err) {
    fail(`Gemini call failed: ${err.message}`);
    if (err.message.includes('API key') || err.message.includes('401') || err.message.includes('403')) {
      detail('Tip: the API key is invalid or revoked → regenerate at https://aistudio.google.com/app/apikey');
    } else if (err.message.includes('not found') || err.message.includes('404')) {
      detail(`Tip: model "${modelName}" may not be available for your account/region`);
    } else if (err.message.toLowerCase().includes('quota')) {
      detail('Tip: free-tier quota exceeded; wait or upgrade the project');
    }
    results.failed += 1;
  }
}

async function main() {
  console.log(`${CYAN}CollabAI — environment health check${RESET}`);
  detail(`env file: ${path.resolve(__dirname, '../.env')}`);

  if (!process.env.JWT_SECRET) {
    fail('JWT_SECRET is not set (required for auth to work)');
    results.failed += 1;
  } else if (process.env.JWT_SECRET.length < 32) {
    warn(`JWT_SECRET is short (${process.env.JWT_SECRET.length} chars) — recommend 32+`);
    results.warned += 1;
  } else {
    header('JWT');
    ok(`JWT_SECRET configured (${process.env.JWT_SECRET.length} chars)`);
    results.ok += 1;
  }

  await checkMongo();
  await checkCloudinary();
  await checkGemini();

  console.log(`\n${CYAN}──── Summary ────${RESET}`);
  console.log(`${GREEN}${results.ok}${RESET} passed   ${YELLOW}${results.warned}${RESET} warnings   ${RED}${results.failed}${RESET} failed`);

  if (results.failed === 0) {
    info('All required checks passed — you can run "npm run dev"');
    process.exit(0);
  } else {
    fail('One or more required checks failed — fix the above before running the server');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
