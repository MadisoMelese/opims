const mongoose = require('mongoose');

/**
 * In-system notification.
 * Created whenever a significant event occurs (visit request, approval, alert, etc.)
 * Each notification targets one user (recipient).
 */
const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'VISIT_REQUEST',       // new visit request submitted
        'VISIT_APPROVED',      // visit approved
        'VISIT_REJECTED',      // visit rejected
        'RELEASE_ALERT',       // inmate releasing within 30 days
        'OVERDUE_RELEASE',     // inmate past release date
        'COURT_DATE',          // upcoming court appearance
        'PAROLE_ELIGIBLE',     // inmate now parole eligible
        'INMATE_REGISTERED',   // new inmate registered
        'SYSTEM',              // generic system message
      ],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    // Optional link to the relevant resource in the frontend
    link: {
      type: String,
      default: null,
    },
    // Optional reference to the related document
    resourceType: {
      type: String,
      default: null,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
