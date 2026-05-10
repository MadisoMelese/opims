/**
 * Application-level AES-256-GCM encryption for sensitive medical fields.
 * Uses the FIELD_ENCRYPTION_KEY from .env (must be 32-byte hex string = 64 hex chars).
 *
 * Usage:
 *   const { encrypt, decrypt } = require('./medicalCrypto');
 *   const enc = encrypt(['Penicillin', 'Sulfa']);
 *   const dec = decrypt(enc); // ['Penicillin', 'Sulfa']
 */

const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const KEY_HEX = process.env.FIELD_ENCRYPTION_KEY || '';

const getKey = () => {
  if (!KEY_HEX || KEY_HEX.length < 64) {
    // Fallback for dev — in production this must be set
    console.warn('[CRYPTO] FIELD_ENCRYPTION_KEY not set or too short. Using insecure dev key.');
    return crypto.scryptSync('dev-insecure-key', 'salt', 32);
  }
  return Buffer.from(KEY_HEX.slice(0, 64), 'hex');
};

/**
 * Encrypt a value (any JSON-serializable type) to a base64 string.
 * Format: iv:authTag:ciphertext (all base64)
 */
const encrypt = (value) => {
  if (value === null || value === undefined) return null;
  const key = getKey();
  const iv = crypto.randomBytes(12); // 96-bit IV for GCM
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const plaintext = JSON.stringify(value);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(':');
};

/**
 * Decrypt a base64 string back to the original value.
 */
const decrypt = (encryptedStr) => {
  if (!encryptedStr) return null;
  try {
    const key = getKey();
    const [ivB64, authTagB64, ciphertextB64] = encryptedStr.split(':');
    const iv = Buffer.from(ivB64, 'base64');
    const authTag = Buffer.from(authTagB64, 'base64');
    const ciphertext = Buffer.from(ciphertextB64, 'base64');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return JSON.parse(decrypted.toString('utf8'));
  } catch (err) {
    console.error('[CRYPTO] Decryption failed:', err.message);
    return null;
  }
};

module.exports = { encrypt, decrypt };
