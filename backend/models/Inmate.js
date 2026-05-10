const mongoose = require('mongoose');

const biometricSchema = new mongoose.Schema(
  {
    // Stores a reference path or hash to the fingerprint data file/service
    fingerprintRef: {
      type: String,
      default: null,
    },
    fingerprintCapturedAt: {
      type: Date,
      default: null,
    },
    isBiometricVerified: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const inmateSchema = new mongoose.Schema(
  {
    prisonerPin: {
      type: String,
      unique: true,
      // Auto-generated via pinGenerator utility before save
    },

    // --- Personal Details ---
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 100,
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: [true, 'Gender is required'],
    },
    nationality: {
      type: String,
      default: 'Ethiopian',
      trim: true,
    },
    address: {
      region: { type: String, trim: true },
      zone: { type: String, trim: true },
      woreda: { type: String, trim: true },
      kebele: { type: String, trim: true },
      detail: { type: String, trim: true },
    },
    photographUrl: {
      type: String,
      default: null,
    },
    biometric: biometricSchema,

    // --- Legal Details ---
    offenseType: {
      type: String,
      required: [true, 'Offense type is required'],
      trim: true,
    },
    offenseDescription: {
      type: String,
      trim: true,
    },
    courtName: {
      type: String,
      trim: true,
    },
    courtWarrantNumber: {
      type: String,
      trim: true,
    },
    courtWarrantUrl: {
      type: String,
      default: null,
    },

    // --- Facility Details ---
    facilityId: {
      type: String,
      required: [true, 'Facility ID is required'],
      trim: true,
    },
    cellBlock: {
      type: String,
      trim: true,
    },
    cellNumber: {
      type: String,
      trim: true,
    },
    securityLevel: {
      type: String,
      enum: ['minimum', 'medium', 'maximum', 'remand'],
      default: 'medium',
    },

    // --- Legal Classification (drives status badges in UI) ---
    legalStatus: {
      type: String,
      enum: ['remand', 'convicted', 'parole_eligible', 'on_parole', 'acquitted'],
      default: 'remand',
    },

    // --- Status ---
    status: {
      type: String,
      enum: ['active', 'released', 'transferred', 'deceased', 'on_parole'],
      default: 'active',
    },
    admissionDate: {
      type: Date,
      default: Date.now,
    },
    releaseDate: {
      type: Date,
      default: null,
    },

    // --- Registered by ---
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast search by name and PIN
// Note: prisonerPin already has unique:true which creates an index automatically
inmateSchema.index({ fullName: 'text' });
inmateSchema.index({ status: 1, facilityId: 1 });

module.exports = mongoose.model('Inmate', inmateSchema);
