const Sentence = require('../models/Sentence');
const Inmate = require('../models/Inmate');
const { getDaysUntilRelease, isCourtDateUpcoming, calculateReleaseDate, calculateParoleEligibilityDate } = require('../utils/sentenceCalculator');

// @desc    Get all sentences for an inmate
// @route   GET /api/sentences/inmate/:inmateId
// @access  Private
const getSentenceByInmate = async (req, res) => {
  try {
    const sentences = await Sentence.find({ inmate: req.params.inmateId })
      .populate('recordedBy', 'fullName username')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: sentences });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create sentence record with full calculation
// @route   POST /api/sentences
// @access  Private/Registrar, Administrator
const createSentence = async (req, res) => {
  try {
    // Deactivate any previous active sentence for this inmate
    await Sentence.updateMany(
      { inmate: req.body.inmate, isActive: true },
      { isActive: false }
    );

    const sentence = await Sentence.create({
      ...req.body,
      recordedBy: req.user._id,
    });

    // Sync inmate legalStatus based on sentence type
    const legalStatus = sentence.sentenceType === 'remand' ? 'remand' : 'convicted';
    await Inmate.findByIdAndUpdate(req.body.inmate, { legalStatus });

    res.status(201).json({ success: true, data: sentence });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update sentence — handles remission, extension, remand credit
// @route   PUT /api/sentences/:id
// @access  Private/Registrar, Administrator
const updateSentence = async (req, res) => {
  try {
    delete req.body.recordedBy;
    delete req.body.inmate;

    // findById first so the pre('save') hook recalculates dates
    const sentence = await Sentence.findById(req.params.id);
    if (!sentence) return res.status(404).json({ success: false, message: 'Sentence not found.' });

    Object.assign(sentence, req.body);
    await sentence.save();

    // If parole eligible, update inmate legalStatus
    if (sentence.isParoleEligible) {
      await Inmate.findByIdAndUpdate(sentence.inmate, { legalStatus: 'parole_eligible' });
    }

    res.status(200).json({ success: true, data: sentence });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Calculate release date preview (no DB write — used by frontend form)
// @route   POST /api/sentences/calculate
// @access  Private
const calculatePreview = async (req, res) => {
  try {
    const {
      startDate,
      durationMonths,
      remissionMonths = 0,
      extensionMonths = 0,
      remandCreditDays = 0,
    } = req.body;

    if (!startDate || !durationMonths) {
      return res.status(400).json({ success: false, message: 'startDate and durationMonths are required.' });
    }

    const start = new Date(startDate);
    const totalMonths = Number(durationMonths) + Number(extensionMonths);

    // Convert remand credit days to months (approximate)
    const remandCreditMonths = Math.floor(Number(remandCreditDays) / 30);
    const effectiveRemission = Number(remissionMonths) + remandCreditMonths;

    const expectedReleaseDate = calculateReleaseDate(start, totalMonths, effectiveRemission);
    const paroleEligibilityDate = calculateParoleEligibilityDate(start, totalMonths);
    const daysRemaining = getDaysUntilRelease(expectedReleaseDate);
    const isParoleEligible = new Date() >= paroleEligibilityDate;

    res.status(200).json({
      success: true,
      data: {
        expectedReleaseDate,
        paroleEligibilityDate,
        daysRemaining,
        isParoleEligible,
        effectiveRemissionMonths: effectiveRemission,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a court appearance to a sentence
// @route   POST /api/sentences/:id/court-appearances
// @access  Private/Registrar, Prison Officer, Administrator
const addCourtAppearance = async (req, res) => {
  try {
    const sentence = await Sentence.findByIdAndUpdate(
      req.params.id,
      { $push: { courtAppearances: req.body } },
      { new: true, runValidators: true }
    );
    if (!sentence) return res.status(404).json({ success: false, message: 'Sentence not found.' });

    res.status(200).json({ success: true, data: sentence });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get upcoming releases, court dates, and parole alerts
// @route   GET /api/sentences/alerts
// @access  Private
const getAlerts = async (req, res) => {
  try {
    const { facilityId, withinDays = 30 } = req.query;
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() + parseInt(withinDays));

    const sentences = await Sentence.find({ isActive: true })
      .populate({
        path: 'inmate',
        match: facilityId ? { facilityId, status: 'active' } : { status: 'active' },
        select: 'fullName prisonerPin facilityId cellBlock legalStatus',
      })
      .select('expectedReleaseDate paroleEligibilityDate isParoleEligible courtAppearances inmate sentenceType');

    const valid = sentences.filter((s) => s.inmate !== null);

    const upcomingReleases = valid
      .filter(
        (s) =>
          s.expectedReleaseDate &&
          s.expectedReleaseDate <= thresholdDate &&
          s.expectedReleaseDate >= new Date()
      )
      .map((s) => ({
        inmate: s.inmate,
        expectedReleaseDate: s.expectedReleaseDate,
        daysRemaining: getDaysUntilRelease(s.expectedReleaseDate),
        sentenceType: s.sentenceType,
      }))
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    const overdueReleases = valid
      .filter(
        (s) =>
          s.expectedReleaseDate &&
          s.expectedReleaseDate < new Date()
      )
      .map((s) => ({
        inmate: s.inmate,
        expectedReleaseDate: s.expectedReleaseDate,
        daysOverdue: Math.abs(getDaysUntilRelease(s.expectedReleaseDate)),
      }));

    const upcomingCourtDates = valid.flatMap((s) =>
      (s.courtAppearances || [])
        .filter((ca) => isCourtDateUpcoming(ca.date, parseInt(withinDays)))
        .map((ca) => ({
          inmate: s.inmate,
          courtDate: ca.date,
          courtName: ca.courtName,
          purpose: ca.purpose,
        }))
    );

    const paroleEligible = valid
      .filter((s) => s.isParoleEligible)
      .map((s) => ({
        inmate: s.inmate,
        paroleEligibilityDate: s.paroleEligibilityDate,
      }));

    res.status(200).json({
      success: true,
      data: { upcomingReleases, overdueReleases, upcomingCourtDates, paroleEligible },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getSentenceByInmate,
  createSentence,
  updateSentence,
  calculatePreview,
  addCourtAppearance,
  getAlerts,
};
