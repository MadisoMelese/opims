const mongoose = require('mongoose');
const {
  calculateReleaseDate,
  calculateParoleEligibilityDate,
} = require('../utils/sentenceCalculator');

const courtAppearanceSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    courtName: { type: String, trim: true },
    purpose: { type: String, trim: true },
    outcome: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { _id: true, timestamps: true }
);

const sentenceSchema = new mongoose.Schema(
  {
    inmate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inmate',
      required: true,
    },

    // --- Sentence Details ---
    sentenceType: {
      type: String,
      enum: ['imprisonment', 'life_imprisonment', 'remand', 'death_penalty', 'suspended'],
      required: [true, 'Sentence type is required'],
    },
    // Duration in months (null for life sentences)
    durationMonths: {
      type: Number,
      min: 0,
      default: null,
    },
    startDate: {
      type: Date,
      required: [true, 'Sentence start date is required'],
    },

    // --- Calculated Fields (auto-computed on save) ---
    expectedReleaseDate: {
      type: Date,
      default: null,
    },
    paroleEligibilityDate: {
      type: Date,
      default: null,
    },

    // --- Adjustments ---
    remissionMonths: {
      type: Number,
      default: 0,
      min: 0,
    },
    extensionMonths: {
      type: Number,
      default: 0,
      min: 0,
    },
    extensionReason: {
      type: String,
      trim: true,
    },

    // --- Status ---
    isActive: {
      type: Boolean,
      default: true,
    },
    isParoleEligible: {
      type: Boolean,
      default: false,
    },

    // --- Court Appearances ---
    courtAppearances: [courtAppearanceSchema],

    // --- Warrant ---
    warrantNumber: {
      type: String,
      trim: true,
    },
    issuingCourt: {
      type: String,
      trim: true,
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-calculate release and parole dates before saving
sentenceSchema.pre('save', function (next) {
  if (
    this.sentenceType !== 'life_imprisonment' &&
    this.durationMonths != null &&
    this.startDate
  ) {
    const totalDuration = this.durationMonths + (this.extensionMonths || 0);
    this.expectedReleaseDate = calculateReleaseDate(
      this.startDate,
      totalDuration,
      this.remissionMonths || 0
    );
    this.paroleEligibilityDate = calculateParoleEligibilityDate(
      this.startDate,
      totalDuration
    );
    this.isParoleEligible = new Date() >= this.paroleEligibilityDate;
  }
  next();
});

sentenceSchema.index({ inmate: 1, isActive: 1 });
sentenceSchema.index({ expectedReleaseDate: 1 });

module.exports = mongoose.model('Sentence', sentenceSchema);
