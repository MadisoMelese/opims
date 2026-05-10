const cron = require('node-cron');
const Sentence = require('../models/Sentence');
const { getDaysUntilRelease } = require('../utils/sentenceCalculator');
const { onReleaseAlert } = require('../utils/notificationService');

/**
 * Runs daily at 06:00 AM server time.
 * Finds all active sentences whose expected release date falls within 30 days
 * and logs a structured alert. In production this would trigger push
 * notifications, emails, or write to a Notification collection.
 */
const runReleaseCheck = async () => {
  try {
    const now = new Date();
    const threshold = new Date();
    threshold.setDate(threshold.getDate() + 30);

    const sentences = await Sentence.find({
      isActive: true,
      expectedReleaseDate: { $gte: now, $lte: threshold },
    }).populate('inmate', 'fullName prisonerPin facilityId status');

    const alerts = sentences
      .filter((s) => s.inmate && s.inmate.status === 'active')
      .map((s) => ({
        prisonerPin: s.inmate.prisonerPin,
        fullName: s.inmate.fullName,
        facilityId: s.inmate.facilityId,
        expectedReleaseDate: s.expectedReleaseDate,
        daysRemaining: getDaysUntilRelease(s.expectedReleaseDate),
        isParoleEligible: s.isParoleEligible,
      }));

    if (alerts.length > 0) {
      console.log(`[CRON] Release Alert — ${new Date().toISOString()}`);
      console.log(`[CRON] ${alerts.length} inmate(s) releasing within 30 days:`);
      for (const a of alerts) {
        console.log(`  • ${a.fullName} (${a.prisonerPin}) — ${a.daysRemaining} day(s) remaining`
          + (a.isParoleEligible ? ' [PAROLE ELIGIBLE]' : ''));
        // Fire in-system notification
        await onReleaseAlert({ inmate: sentences.find(s => s.inmate?.prisonerPin === a.prisonerPin)?.inmate, daysRemaining: a.daysRemaining, isOverdue: false });
      }
    } else {
      console.log(`[CRON] Release check complete — no upcoming releases within 30 days.`);
    }

    // Overdue releases
    const overdue = await Sentence.find({
      isActive: true,
      expectedReleaseDate: { $lt: now },
    }).populate('inmate', 'fullName prisonerPin facilityId status _id');

    const overdueAlerts = overdue.filter((s) => s.inmate && s.inmate.status === 'active');
    if (overdueAlerts.length > 0) {
      console.warn(`[CRON] ⚠️  OVERDUE RELEASES — ${overdueAlerts.length} inmate(s) past release date:`);
      for (const s of overdueAlerts) {
        const days = Math.abs(getDaysUntilRelease(s.expectedReleaseDate));
        console.warn(`  🚨 ${s.inmate.fullName} (${s.inmate.prisonerPin}) — ${days} day(s) overdue`);
        await onReleaseAlert({ inmate: s.inmate, daysRemaining: -days, isOverdue: true });
      }
    }
  } catch (err) {
    console.error('[CRON] Release alert job failed:', err.message);
  }
};

const startReleaseAlertCron = () => {
  // Run every day at 06:00 AM
  cron.schedule('0 6 * * *', runReleaseCheck, {
    timezone: 'Africa/Addis_Ababa',
  });
  console.log('[CRON] Release alert job scheduled — runs daily at 06:00 AM (EAT)');

  // Also run once immediately on startup so you see output right away in dev
  if (process.env.NODE_ENV === 'development') {
    runReleaseCheck();
  }
};

module.exports = { startReleaseAlertCron, runReleaseCheck };
