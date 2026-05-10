/**
 * Nodemailer transporter and email helpers.
 *
 * Gmail setup:
 *   1. Enable 2-Step Verification on your Google account
 *   2. Go to Google Account → Security → App Passwords
 *   3. Generate a 16-char app password (no spaces) and set as SMTP_PASS
 */

const nodemailer = require('nodemailer');

// ─── Lazy transporter — created on first use, after dotenv has loaded ─────────

let _transporter = null;

const getTransporter = () => {
  if (_transporter) return _transporter;

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    // dotenv not yet loaded or credentials genuinely missing
    return null;
  }

  _transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST || 'smtp.gmail.com',
    port:   parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth:   { user, pass },
    connectionTimeout: 15000,
    greetingTimeout:   10000,
    socketTimeout:     30000,
  });

  // Verify in background — non-fatal, just for logging
  _transporter.verify()
    .then(() => console.log('[MAIL] SMTP ready ✓'))
    .catch((err) => {
      console.warn('[MAIL] SMTP verify warning:', err.message);
      _transporter = null; // reset so next call retries
    });

  return _transporter;
};

// ─── Core send ────────────────────────────────────────────────────────────────

/**
 * Send an email. Returns the nodemailer info object or null if SMTP is disabled.
 * Throws on send failure so callers can decide whether to surface the error.
 */
const sendMail = async ({ to, subject, html, text }) => {
  const transporter = getTransporter();

  if (!transporter) {
    console.warn(`[MAIL] No SMTP config — skipping "${subject}" to ${to}`);
    return null;
  }

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || '"OPIMS Ethiopia" <noreply@opims.gov.et>',
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]+>/g, ''),
  });

  console.log(`[MAIL] Sent "${subject}" → ${to} (${info.messageId})`);
  return info;
};

// ─── HTML layout ──────────────────────────────────────────────────────────────

const layout = (body) => `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/>
<style>
  body{font-family:Arial,sans-serif;background:#f4f6f9;margin:0;padding:0}
  .w{max-width:560px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}
  .h{background:#1e3a5f;padding:24px 32px}
  .h h1{color:#fff;margin:0;font-size:20px;letter-spacing:1px}
  .h p{color:#93c5fd;margin:4px 0 0;font-size:12px}
  .b{padding:28px 32px;color:#374151;font-size:14px;line-height:1.6}
  .otp{background:#eff6ff;border:2px dashed #3b82f6;border-radius:8px;text-align:center;padding:24px;margin:20px 0}
  .otp-code{font-size:40px;font-weight:900;letter-spacing:12px;color:#1d4ed8;font-family:monospace}
  .ok{display:inline-block;padding:4px 12px;border-radius:20px;background:#d1fae5;color:#065f46;font-size:12px;font-weight:600}
  .no{display:inline-block;padding:4px 12px;border-radius:20px;background:#fee2e2;color:#991b1b;font-size:12px;font-weight:600}
  .btn{display:inline-block;background:#1d4ed8;color:#fff!important;padding:10px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;margin-top:12px}
  table{width:100%;border-collapse:collapse;margin:16px 0;font-size:13px}
  td{padding:6px 0}td:first-child{color:#6b7280;width:40%}
  .f{background:#f9fafb;padding:16px 32px;font-size:11px;color:#9ca3af;border-top:1px solid #e5e7eb}
</style>
</head>
<body>
<div class="w">
  <div class="h"><h1>🛡 OPIMS</h1><p>Ethiopian Federal Prison Commission</p></div>
  <div class="b">${body}</div>
  <div class="f">Automated message — do not reply. © ${new Date().getFullYear()} Ethiopian Federal Prison Commission</div>
</div>
</body></html>`;

// ─── Templates ────────────────────────────────────────────────────────────────

const sendOtpEmail = ({ to, name, otp, expiresMinutes = 10 }) =>
  sendMail({
    to,
    subject: 'OPIMS — Password Reset OTP',
    html: layout(`
      <p>Hello <strong>${name}</strong>,</p>
      <p>Use the one-time code below to reset your OPIMS password:</p>
      <div class="otp">
        <div class="otp-code">${otp}</div>
        <p style="margin:10px 0 0;font-size:12px;color:#6b7280">
          Valid for <strong>${expiresMinutes} minutes</strong> &nbsp;·&nbsp; Do not share this code
        </p>
      </div>
      <p>If you did not request this, ignore this email — your password will not change.</p>
      <p style="color:#ef4444;font-size:12px">⚠️ OPIMS staff will never ask for your OTP.</p>
    `),
  });

const sendVisitRequestConfirmation = ({ to, visitorName, inmateName, facilityId, requestedDate, referenceId }) =>
  sendMail({
    to,
    subject: 'OPIMS — Visit Request Received',
    html: layout(`
      <p>Dear <strong>${visitorName}</strong>,</p>
      <p>Your visit request is <strong>pending review</strong> by the prison officer.</p>
      <table>
        <tr><td>Reference ID</td><td style="font-family:monospace;font-weight:700;color:#1d4ed8">${referenceId}</td></tr>
        <tr><td>Inmate</td><td>${inmateName}</td></tr>
        <tr><td>Facility</td><td>${facilityId}</td></tr>
        <tr><td>Requested Date</td><td>${new Date(requestedDate).toLocaleString()}</td></tr>
      </table>
      <div style="background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:12px;font-size:12px;color:#92400e">
        <strong>Save your Reference ID:</strong> <code>${referenceId}</code><br/>
        Use it to check your request status at the visitor portal.
      </div>
      <p style="margin-top:16px">You will receive another email once reviewed.</p>
    `),
  });

const sendVisitApprovalEmail = ({ to, visitorName, inmateName, facilityId, scheduledDate }) =>
  sendMail({
    to,
    subject: 'OPIMS — Visit Request Approved ✓',
    html: layout(`
      <p>Dear <strong>${visitorName}</strong>,</p>
      <p>Your visit request has been <span class="ok">✓ Approved</span></p>
      <table>
        <tr><td>Inmate</td><td>${inmateName}</td></tr>
        <tr><td>Facility</td><td>${facilityId}</td></tr>
        <tr><td>Scheduled Date</td><td><strong>${new Date(scheduledDate).toLocaleString()}</strong></td></tr>
      </table>
      <div style="background:#d1fae5;border:1px solid #6ee7b7;border-radius:8px;padding:12px;font-size:12px;color:#065f46">
        Please arrive on time with your <strong>original ID document</strong>.
      </div>
    `),
  });

const sendVisitRejectionEmail = ({ to, visitorName, inmateName, rejectionReason }) =>
  sendMail({
    to,
    subject: 'OPIMS — Visit Request Update',
    html: layout(`
      <p>Dear <strong>${visitorName}</strong>,</p>
      <p>Your visit request for <strong>${inmateName}</strong> has been <span class="no">✗ Rejected</span>.</p>
      ${rejectionReason ? `<div style="background:#fee2e2;border:1px solid #fca5a5;border-radius:8px;padding:12px;margin:16px 0;font-size:13px;color:#991b1b"><strong>Reason:</strong> ${rejectionReason}</div>` : ''}
      <p>Contact the prison facility directly if you believe this is incorrect.</p>
    `),
  });

const sendStaffNotificationEmail = ({ to, staffName, title, body }) =>
  sendMail({
    to,
    subject: `OPIMS — ${title}`,
    html: layout(`
      <p>Hello <strong>${staffName}</strong>,</p>
      <h3 style="color:#1e3a5f;margin:0 0 12px">${title}</h3>
      <p>${body}</p>
      <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/dashboard" class="btn">Open Dashboard</a>
    `),
  });

module.exports = {
  sendMail,
  sendOtpEmail,
  sendVisitRequestConfirmation,
  sendVisitApprovalEmail,
  sendVisitRejectionEmail,
  sendStaffNotificationEmail,
};
