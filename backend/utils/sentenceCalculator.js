/**
 * Calculates sentence-related dates and eligibility.
 * All calculations respect remissions and extensions stored on the sentence record.
 */

/**
 * Calculate the expected release date based on sentence start, duration, and any remission.
 * @param {Date} startDate - The date the sentence began
 * @param {number} durationMonths - Total sentence duration in months
 * @param {number} remissionMonths - Months deducted for good behavior (default 0)
 * @returns {Date} Expected release date
 */
const calculateReleaseDate = (startDate, durationMonths, remissionMonths = 0) => {
  const effectiveDuration = durationMonths - remissionMonths;
  const releaseDate = new Date(startDate);
  releaseDate.setMonth(releaseDate.getMonth() + effectiveDuration);
  return releaseDate;
};

/**
 * Calculate parole eligibility date.
 * Ethiopian law typically allows parole consideration after serving 2/3 of the sentence.
 * @param {Date} startDate - The date the sentence began
 * @param {number} durationMonths - Total sentence duration in months
 * @returns {Date} Parole eligibility date
 */
const calculateParoleEligibilityDate = (startDate, durationMonths) => {
  const twoThirdsMonths = Math.ceil((durationMonths * 2) / 3);
  const paroleDate = new Date(startDate);
  paroleDate.setMonth(paroleDate.getMonth() + twoThirdsMonths);
  return paroleDate;
};

/**
 * Check if an inmate is currently eligible for parole.
 * @param {Date} paroleEligibilityDate
 * @returns {boolean}
 */
const isParoleEligible = (paroleEligibilityDate) => {
  return new Date() >= new Date(paroleEligibilityDate);
};

/**
 * Get the number of days remaining until release.
 * @param {Date} releaseDate
 * @returns {number} Days remaining (negative means overdue)
 */
const getDaysUntilRelease = (releaseDate) => {
  const today = new Date();
  const release = new Date(releaseDate);
  const diffMs = release - today;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

/**
 * Check if a court date is upcoming within a given number of days.
 * @param {Date} courtDate
 * @param {number} withinDays - Alert threshold (default 7 days)
 * @returns {boolean}
 */
const isCourtDateUpcoming = (courtDate, withinDays = 7) => {
  const today = new Date();
  const court = new Date(courtDate);
  const diffDays = Math.ceil((court - today) / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= withinDays;
};

module.exports = {
  calculateReleaseDate,
  calculateParoleEligibilityDate,
  isParoleEligible,
  getDaysUntilRelease,
  isCourtDateUpcoming,
};
