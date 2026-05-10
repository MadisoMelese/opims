const mongoose = require('mongoose');

const visitationSchema = new mongoose.Schema(
  {
    inmate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inmate',
      required: true,
    },

    // --- Visitor Details ---
    visitorName: {
      type: String,
      required: [true, 'Visitor name is required'],
      trim: true,
      maxlength: 100,
    },
    visitorIdNumber: {
      type: String,
      required: [true, 'Visitor ID number is required'],
      trim: true,
    },
    visitorIdType: {
      type: String,
      enum: ['national_id', 'passport', 'drivers_license', 'other'],
      default: 'national_id',
    },
    visitorPhone: {
      type: String,
      trim: true,
    },
    visitorEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
    relationshipToInmate: {
      type: String,
      enum: ['family', 'legal_counsel', 'friend', 'ngo_representative', 'other'],
      required: [true, 'Relationship to inmate is required'],
    },

    // --- Visit Scheduling ---
    requestedDate: {
      type: Date,
      required: [true, 'Requested visit date is required'],
    },
    scheduledDate: {
      type: Date,
      default: null,
    },
    duration: {
      type: Number, // in minutes
      default: 30,
    },

    // --- Approval Workflow ---
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'completed', 'cancelled'],
      default: 'pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: null,
    },

    // --- Visit Log ---
    actualCheckInTime: {
      type: Date,
      default: null,
    },
    actualCheckOutTime: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
    },

    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null if self-registered visitor
    },
  },
  {
    timestamps: true,
  }
);

visitationSchema.index({ inmate: 1, status: 1 });
visitationSchema.index({ requestedDate: 1 });
visitationSchema.index({ visitorIdNumber: 1 });

module.exports = mongoose.model('Visitation', visitationSchema);
