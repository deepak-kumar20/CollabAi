const crypto = require('crypto');

function slugify(input) {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60) || 'workspace';
}

async function uniqueSlug(Model, base) {
  const root = slugify(base);
  let candidate = root;
  for (let i = 0; i < 5; i += 1) {
    const exists = await Model.exists({ slug: candidate });
    if (!exists) return candidate;
    candidate = `${root}-${crypto.randomBytes(3).toString('hex')}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

module.exports = { slugify, uniqueSlug };
