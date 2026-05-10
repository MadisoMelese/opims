/**
 * Notification service.
 * Creates in-system Notification documents and optionally sends emails.
 * All callers use this module — never create Notification docs directly.
 */

const Notification = require('../models/Notification');
const User = require('../models/User');
const {
  sendStaffNotificationEmail,
  sendVisitApprovalEmail,
  sendVisitRejectionEmail,
  sendVisitRequestConfirmation,
} = require('./mailer');

// ─── Core create helper ───────────────────────────────────────────────────────

/**
 * Create one notification for a single recipient.
 */
const createNotification = async ({ recipientId, type, title, message, link, resourceType, resourceId }) => {
  try {
    return await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      link: link || null,
      resourceType: resourceType || null,
      resourceId: resourceId || null,
    });
  } catch (err) {
    console.error('[NOTIFY] Failed to create notification:', err.message);
  }
};

/**
 * Create notifications for all users matching a role filter.
 * @param {string[]} roles  e.g. ['administrator', 'prison_officer']
 * @param {string}   facilityId  optional — only notify users at this facility
 */
const notifyByRole = async ({ roles, facilityId, type, title, message, link, resourceType, resourceId }) => {
  try {
    const filter = { role: { $in: roles }, isActive: true };
    if (facilityId) filter.facilityId = facilityId;
    const users = await User.find(filter).select('_id email fullName');

    const docs = users.map((u) => ({
      recipient: u._id,
      type,
      title,
      message,
      link: link || null,
      resourceType: resourceType || null,
      resourceId: resourceId || null,
    }));

    if (docs.length > 0) {
      await Notification.insertMany(docs);
    }
    return users;
  } catch (err) {
    console.error('[NOTIFY] notifyByRole failed:', err.message);
    return [];
  }
};

// ─── Domain-specific helpers ──────────────────────────────────────────────────

/**
 * Notify officers + admins when a new visit request arrives.
 * Also sends confirmation email to the visitor if they provided one.
 */
const onVisitRequestSubmitted = async ({ visit, inmate, visitorEmail }) => {
  const facilityId = inmate?.facilityId;

  // In-system notification for officers and admins at this facility
  await notifyByRole({
    roles: ['administrator', 'prison_officer'],
    facilityId,
    type: 'VISIT_REQUEST',
    title: 'New Visit Request',
    message: `${visit.visitorName} has requested to visit ${inmate?.fullName} (${inmate?.prisonerPin}).`,
    link: '/visitations',
    resourceType: 'Visitation',
    resourceId: visit._id,
  });

  // Email confirmation to visitor
  if (visitorEmail) {
    sendVisitRequestConfirmation({
      to: visitorEmail,
      visitorName: visit.visitorName,
      inmateName: inmate?.fullName,
      facilityId,
      requestedDate: visit.requestedDate,
      referenceId: visit._id.toString(),
    }).catch((e) => console.error('[MAIL] Visit confirmation failed:', e.message));
  }
};

/**
 * Notify the visitor (email) and log in-system when a visit is approved.
 */
const onVisitApproved = async ({ visit, inmate, reviewerName }) => {
  // Email to visitor
  if (visit.visitorEmail) {
    sendVisitApprovalEmail({
      to: visit.visitorEmail,
      visitorName: visit.visitorName,
      inmateName: inmate?.fullName,
      facilityId: inmate?.facilityId,
      scheduledDate: visit.scheduledDate || visit.requestedDate,
    }).catch((e) => console.error('[MAIL] Approval email failed:', e.message));
  }

  // In-system notification for admins
  await notifyByRole({
    roles: ['administrator'],
    type: 'VISIT_APPROVED',
    title: 'Visit Approved',
    message: `${reviewerName} approved the visit request from ${visit.visitorName} for ${inmate?.fullName}.`,
    link: '/visitations',
    resourceType: 'Visitation',
    resourceId: visit._id,
  });
};

/**
 * Notify the visitor (email) when a visit is rejected.
 */
const onVisitRejected = async ({ visit, inmate }) => {
  if (visit.visitorEmail) {
    sendVisitRejectionEmail({
      to: visit.visitorEmail,
      visitorName: visit.visitorName,
      inmateName: inmate?.fullName,
      rejectionReason: visit.rejectionReason,
    }).catch((e) => console.error('[MAIL] Rejection email failed:', e.message));
  }
};

/**
 * Notify all admins + officers about release alerts (called from cron).
 */
const onReleaseAlert = async ({ inmate, daysRemaining, isOverdue }) => {
  const type = isOverdue ? 'OVERDUE_RELEASE' : 'RELEASE_ALERT';
  const title = isOverdue
    ? `🚨 Overdue Release — ${inmate.fullName}`
    : `⏰ Upcoming Release — ${inmate.fullName}`;
  const message = isOverdue
    ? `${inmate.fullName} (${inmate.prisonerPin}) is ${Math.abs(daysRemaining)} day(s) past their release date.`
    : `${inmate.fullName} (${inmate.prisonerPin}) is due for release in ${daysRemaining} day(s).`;

  await notifyByRole({
    roles: ['administrator', 'prison_officer'],
    facilityId: inmate.facilityId,
    type,
    title,
    message,
    link: `/inmates/${inmate._id}`,
    resourceType: 'Inmate',
    resourceId: inmate._id,
  });
};

/**
 * Notify admins + registrars when a new inmate is registered.
 */
const onInmateRegistered = async ({ inmate, registeredByName }) => {
  await notifyByRole({
    roles: ['administrator'],
    facilityId: inmate.facilityId,
    type: 'INMATE_REGISTERED',
    title: 'New Inmate Registered',
    message: `${registeredByName} registered ${inmate.fullName} (${inmate.prisonerPin}).`,
    link: `/inmates/${inmate._id}`,
    resourceType: 'Inmate',
    resourceId: inmate._id,
  });
};

module.exports = {
  createNotification,
  notifyByRole,
  onVisitRequestSubmitted,
  onVisitApproved,
  onVisitRejected,
  onReleaseAlert,
  onInmateRegistered,
};
