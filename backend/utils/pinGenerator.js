const Inmate = require('../models/Inmate');

/**
 * Generates a unique Prisoner Identification Number (PIN)
 * Format: ETH-PR-YYYY-XXXXXX (e.g., ETH-PR-2024-000001)
 */
const generatePIN = async () => {
  const year = new Date().getFullYear();
  const prefix = `ETH-PR-${year}-`;

  // Find the last inmate registered this year
  const lastInmate = await Inmate.findOne(
    { prisonerPin: { $regex: `^${prefix}` } },
    { prisonerPin: 1 },
    { sort: { createdAt: -1 } }
  );

  let sequence = 1;
  if (lastInmate) {
    const lastSequence = parseInt(lastInmate.prisonerPin.split('-').pop(), 10);
    sequence = lastSequence + 1;
  }

  // Zero-pad to 6 digits
  const paddedSequence = String(sequence).padStart(6, '0');
  return `${prefix}${paddedSequence}`;
};

module.exports = { generatePIN };
