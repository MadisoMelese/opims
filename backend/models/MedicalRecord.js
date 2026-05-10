const mongoose = require('mongoose');

const treatmentSchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
    description: { type: String, trim: true, required: true },
    prescribedBy: { type: String, trim: true },
    medications: [{ type: String, trim: true }],
    followUpDate: { type: Date, default: null },
  },
  { _id: true, timestamps: true }
);

const hospitalReferralSchema = new mongoose.Schema(
  {
    referralDate: { type: Date, required: true },
    hospitalName: { type: String, trim: true, required: true },
    reason: { type: String, trim: true },
    returnDate: { type: Date, default: null },
    outcome: { type: String, trim: true },
  },
  { _id: true }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    inmate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inmate',
      required: true,
      unique: true,
    },

    // --- Baseline Health Info (sensitive — encrypted at rest) ---
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'],
      default: 'unknown',
    },
    // Stored as encrypted JSON strings via application-level AES-256 encryption
    // Use medicalCrypto helpers to read/write these fields
    allergies_enc: { type: String, default: null },
    chronicConditions_enc: { type: String, default: null },

    // Non-encrypted convenience copies for display (non-sensitive labels only)
    allergies: [{ type: String, trim: true }],
    chronicConditions: [{ type: String, trim: true }],

    mentalHealthStatus: {
      type: String,
      enum: ['stable', 'under_observation', 'requires_treatment', 'not_assessed'],
      default: 'not_assessed',
    },
    disabilityStatus: {
      type: String,
      trim: true,
      default: null,
    },

    // --- Visit & Treatment Log ---
    treatments: [treatmentSchema],

    // --- Hospital Referrals ---
    hospitalReferrals: [hospitalReferralSchema],

    // --- Rehabilitation Programs ---
    rehabilitationPrograms: [
      {
        programName: { type: String, trim: true },
        startDate: { type: Date },
        endDate: { type: Date, default: null },
        status: {
          type: String,
          enum: ['enrolled', 'completed', 'dropped'],
          default: 'enrolled',
        },
        notes: { type: String, trim: true },
      },
    ],

    lastExaminedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lastExaminedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Note: inmate field has unique:true which creates an index automatically

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);
