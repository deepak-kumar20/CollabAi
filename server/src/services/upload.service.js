const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, enabled: cloudEnabled } = require('../config/cloudinary');

const LOCAL_DIR = path.resolve(__dirname, '../../uploads');

if (!cloudEnabled && !fs.existsSync(LOCAL_DIR)) {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
}

function classify(mimeType) {
  if (!mimeType) return 'other';
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType === 'application/pdf') return 'pdf';
  if (
    mimeType.includes('word') ||
    mimeType.includes('excel') ||
    mimeType.includes('spreadsheet') ||
    mimeType.includes('presentation') ||
    mimeType === 'text/plain'
  ) {
    return 'document';
  }
  return 'other';
}

async function uploadCloudinary(file) {
  return new Promise((resolve, reject) => {
    const kind = classify(file.mimetype);
    const resourceType =
      kind === 'image' ? 'image' : kind === 'video' ? 'video' : 'raw';
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: resourceType,
        folder: 'collabai',
        use_filename: true,
        unique_filename: true,
      },
      (err, result) => {
        if (err) return reject(err);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          storage: 'cloudinary',
        });
      }
    );
    stream.end(file.buffer);
  });
}

function uploadLocal(file, baseUrl) {
  const ext = path.extname(file.originalname) || '';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(LOCAL_DIR, filename);
  fs.writeFileSync(fullPath, file.buffer);
  return {
    url: `${baseUrl}/uploads/${filename}`,
    publicId: '',
    storage: 'local',
  };
}

async function saveFile(file, { baseUrl } = {}) {
  const kind = classify(file.mimetype);
  const stored = cloudEnabled
    ? await uploadCloudinary(file)
    : uploadLocal(file, baseUrl);
  return {
    ...stored,
    name: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    kind,
  };
}

async function deleteFile({ storage, publicId, url }) {
  try {
    if (storage === 'cloudinary' && publicId) {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'auto' });
    } else if (storage === 'local' && url) {
      const filename = path.basename(new URL(url).pathname);
      const fullPath = path.join(LOCAL_DIR, filename);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
  } catch (err) {
    console.warn('[upload] delete failed:', err.message);
  }
}

module.exports = { saveFile, deleteFile, classify, LOCAL_DIR };
