/**
 * Multer upload middleware.
 * Stores files in memory as Buffer so we can convert to Base64 and save
 * directly in MongoDB — no filesystem dependency needed for this scale.
 *
 * Limits:
 *   - Max file size: 2 MB
 *   - Allowed MIME types: image/jpeg, image/png, image/webp
 */

const multer = require('multer');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and WebP images are allowed.'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_BYTES },
  fileFilter,
});

/**
 * Convert an in-memory multer file to a Base64 data URI.
 * @param {Express.Multer.File} file
 * @returns {string}  e.g. "data:image/jpeg;base64,/9j/4AAQ..."
 */
const toDataUri = (file) => {
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
};

module.exports = { upload, toDataUri };
