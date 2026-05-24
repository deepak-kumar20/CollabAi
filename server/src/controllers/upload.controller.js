const Upload = require('../models/Upload.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/ApiResponse');
const uploadService = require('../services/upload.service');

function baseUrlFor(req) {
  // Honor proxy headers when present so generated URLs work behind a reverse proxy
  const proto = req.get('x-forwarded-proto') || req.protocol;
  const host = req.get('x-forwarded-host') || req.get('host');
  return `${proto}://${host}`;
}

const uploadOne = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No file provided');

  const stored = await uploadService.saveFile(req.file, { baseUrl: baseUrlFor(req) });

  const record = await Upload.create({
    uploadedBy: req.user.id,
    ...stored,
  });

  return created(res, { upload: record });
});

const uploadMany = asyncHandler(async (req, res) => {
  if (!req.files?.length) throw ApiError.badRequest('No files provided');

  const baseUrl = baseUrlFor(req);
  const stored = await Promise.all(
    req.files.map((file) => uploadService.saveFile(file, { baseUrl }))
  );

  const records = await Upload.insertMany(
    stored.map((s) => ({ uploadedBy: req.user.id, ...s }))
  );

  return created(res, { uploads: records });
});

module.exports = { uploadOne, uploadMany };
