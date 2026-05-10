/**
 * OPIMS Database Seeder
 * Creates demo users, sample inmates, sentences, visitations, and medical records.
 *
 * Usage:
 *   node seeders/seed.js          — seed the database
 *   node seeders/seed.js --clear  — wipe all collections first, then seed
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const dns = require('node:dns/promises');
dns.setServers(['8.8.8.8', '1.1.1.1']);

dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');
const Inmate = require('../models/Inmate');
const Sentence = require('../models/Sentence');
const Visitation = require('../models/Visitation');
const MedicalRecord = require('../models/MedicalRecord');
const AuditLog = require('../models/AuditLog');
const { generatePIN } = require('../utils/pinGenerator');

// ─── Demo Users ────────────────────────────────────────────────────────────────

const DEMO_USERS = [
  {
    fullName: 'Abebe Girma',
    username: 'admin',
    email: 'admin@opims.gov.et',
    password: 'Admin@1234',
    role: 'administrator',
    facilityId: 'FAC-001',
    preferredLanguage: 'en',
  },
  {
    fullName: 'Tigist Haile',
    username: 'registrar1',
    email: 'registrar1@opims.gov.et',
    password: 'Registrar@1234',
    role: 'registrar',
    facilityId: 'FAC-001',
    preferredLanguage: 'am',
  },
  {
    fullName: 'Dawit Bekele',
    username: 'officer1',
    email: 'officer1@opims.gov.et',
    password: 'Officer@1234',
    role: 'prison_officer',
    facilityId: 'FAC-001',
    preferredLanguage: 'en',
  },
  {
    fullName: 'Meron Tadesse',
    username: 'medical1',
    email: 'medical1@opims.gov.et',
    password: 'Medical@1234',
    role: 'medical_staff',
    facilityId: 'FAC-001',
    preferredLanguage: 'en',
  },
  {
    fullName: 'Yonas Alemu',
    username: 'officer2',
    email: 'officer2@opims.gov.et',
    password: 'Officer@5678',
    role: 'prison_officer',
    facilityId: 'FAC-002',
    preferredLanguage: 'am',
  },
  {
    fullName: 'Hiwot Tesfaye',
    username: 'registrar2',
    email: 'registrar2@opims.gov.et',
    password: 'Registrar@5678',
    role: 'registrar',
    facilityId: 'FAC-002',
    preferredLanguage: 'en',
  },
];

// ─── Sample Inmates ────────────────────────────────────────────────────────────

const buildInmates = (registrarId) => [
  {
    fullName: 'Kebede Worku',
    dateOfBirth: new Date('1985-03-12'),
    gender: 'male',
    nationality: 'Ethiopian',
    address: { region: 'Oromia', zone: 'West Hararghe', woreda: 'Chiro', kebele: '03' },
    offenseType: 'Robbery',
    offenseDescription: 'Armed robbery of a commercial establishment',
    courtName: 'Oromia High Court',
    courtWarrantNumber: 'OHC-2022-4471',
    facilityId: 'FAC-001',
    cellBlock: 'Block-A',
    cellNumber: 'A-12',
    securityLevel: 'medium',
    status: 'active',
    admissionDate: new Date('2022-06-15'),
    registeredBy: registrarId,
  },
  {
    fullName: 'Almaz Desta',
    dateOfBirth: new Date('1992-07-28'),
    gender: 'female',
    nationality: 'Ethiopian',
    address: { region: 'Amhara', zone: 'South Gondar', woreda: 'Debre Tabor', kebele: '07' },
    offenseType: 'Fraud',
    offenseDescription: 'Financial fraud involving forged documents',
    courtName: 'Amhara Regional Court',
    courtWarrantNumber: 'ARC-2023-1102',
    facilityId: 'FAC-001',
    cellBlock: 'Block-C',
    cellNumber: 'C-04',
    securityLevel: 'minimum',
    status: 'active',
    admissionDate: new Date('2023-01-20'),
    registeredBy: registrarId,
  },
  {
    fullName: 'Tesfaye Mulugeta',
    dateOfBirth: new Date('1978-11-05'),
    gender: 'male',
    nationality: 'Ethiopian',
    address: { region: 'Addis Ababa', zone: 'Kirkos', woreda: 'Kirkos', kebele: '11' },
    offenseType: 'Drug Trafficking',
    offenseDescription: 'Trafficking of controlled substances across regional borders',
    courtName: 'Federal High Court',
    courtWarrantNumber: 'FHC-2021-8834',
    facilityId: 'FAC-001',
    cellBlock: 'Block-B',
    cellNumber: 'B-07',
    securityLevel: 'maximum',
    status: 'active',
    admissionDate: new Date('2021-09-03'),
    registeredBy: registrarId,
  },
  {
    fullName: 'Biruk Assefa',
    dateOfBirth: new Date('1990-02-14'),
    gender: 'male',
    nationality: 'Ethiopian',
    address: { region: 'Sidama', zone: 'Hawassa', woreda: 'Hawassa Zuria', kebele: '02' },
    offenseType: 'Assault',
    offenseDescription: 'Aggravated assault causing grievous bodily harm',
    courtName: 'Sidama Zone Court',
    courtWarrantNumber: 'SZC-2023-0567',
    facilityId: 'FAC-001',
    cellBlock: 'Block-A',
    cellNumber: 'A-19',
    securityLevel: 'medium',
    status: 'active',
    admissionDate: new Date('2023-04-10'),
    registeredBy: registrarId,
  },
  {
    fullName: 'Selam Girma',
    dateOfBirth: new Date('1988-09-22'),
    gender: 'female',
    nationality: 'Ethiopian',
    address: { region: 'Tigray', zone: 'Central Tigray', woreda: 'Mekelle', kebele: '05' },
    offenseType: 'Embezzlement',
    offenseDescription: 'Misappropriation of public funds',
    courtName: 'Tigray High Court',
    courtWarrantNumber: 'THC-2022-3390',
    facilityId: 'FAC-002',
    cellBlock: 'Block-D',
    cellNumber: 'D-02',
    securityLevel: 'minimum',
    status: 'active',
    admissionDate: new Date('2022-11-08'),
    registeredBy: registrarId,
  },
  {
    fullName: 'Hailu Gebre',
    dateOfBirth: new Date('1975-06-30'),
    gender: 'male',
    nationality: 'Ethiopian',
    address: { region: 'Oromia', zone: 'East Shewa', woreda: 'Adama', kebele: '09' },
    offenseType: 'Murder',
    offenseDescription: 'Convicted of second-degree murder',
    courtName: 'Federal Supreme Court',
    courtWarrantNumber: 'FSC-2019-0021',
    facilityId: 'FAC-001',
    cellBlock: 'Block-B',
    cellNumber: 'B-01',
    securityLevel: 'maximum',
    status: 'active',
    admissionDate: new Date('2019-03-17'),
    registeredBy: registrarId,
  },
  {
    fullName: 'Liya Solomon',
    dateOfBirth: new Date('1995-12-01'),
    gender: 'female',
    nationality: 'Ethiopian',
    address: { region: 'Addis Ababa', zone: 'Bole', woreda: 'Bole', kebele: '14' },
    offenseType: 'Theft',
    offenseDescription: 'Repeated theft from commercial premises',
    courtName: 'Addis Ababa City Court',
    courtWarrantNumber: 'AAC-2024-0088',
    facilityId: 'FAC-001',
    cellBlock: 'Block-C',
    cellNumber: 'C-11',
    securityLevel: 'minimum',
    status: 'active',
    admissionDate: new Date('2024-02-05'),
    registeredBy: registrarId,
  },
  {
    fullName: 'Getachew Tadesse',
    dateOfBirth: new Date('1982-04-18'),
    gender: 'male',
    nationality: 'Ethiopian',
    address: { region: 'Amhara', zone: 'North Wollo', woreda: 'Dessie', kebele: '06' },
    offenseType: 'Corruption',
    offenseDescription: 'Bribery and abuse of public office',
    courtName: 'Federal Ethics and Anti-Corruption Commission Court',
    courtWarrantNumber: 'FEACC-2023-0445',
    facilityId: 'FAC-002',
    cellBlock: 'Block-A',
    cellNumber: 'A-03',
    securityLevel: 'medium',
    status: 'released',
    admissionDate: new Date('2023-05-22'),
    releaseDate: new Date('2024-11-22'),
    registeredBy: registrarId,
  },
];

// ─── Sentence builder ──────────────────────────────────────────────────────────

const buildSentences = (inmates, registrarId) => [
  {
    inmate: inmates[0]._id, // Kebede — Robbery
    sentenceType: 'imprisonment',
    durationMonths: 60,
    startDate: new Date('2022-06-15'),
    warrantNumber: 'OHC-2022-4471',
    issuingCourt: 'Oromia High Court',
    recordedBy: registrarId,
  },
  {
    inmate: inmates[1]._id, // Almaz — Fraud
    sentenceType: 'imprisonment',
    durationMonths: 36,
    startDate: new Date('2023-01-20'),
    warrantNumber: 'ARC-2023-1102',
    issuingCourt: 'Amhara Regional Court',
    recordedBy: registrarId,
  },
  {
    inmate: inmates[2]._id, // Tesfaye — Drug Trafficking
    sentenceType: 'imprisonment',
    durationMonths: 120,
    startDate: new Date('2021-09-03'),
    warrantNumber: 'FHC-2021-8834',
    issuingCourt: 'Federal High Court',
    recordedBy: registrarId,
  },
  {
    inmate: inmates[3]._id, // Biruk — Assault
    sentenceType: 'imprisonment',
    durationMonths: 24,
    startDate: new Date('2023-04-10'),
    warrantNumber: 'SZC-2023-0567',
    issuingCourt: 'Sidama Zone Court',
    recordedBy: registrarId,
  },
  {
    inmate: inmates[4]._id, // Selam — Embezzlement
    sentenceType: 'imprisonment',
    durationMonths: 48,
    startDate: new Date('2022-11-08'),
    warrantNumber: 'THC-2022-3390',
    issuingCourt: 'Tigray High Court',
    recordedBy: registrarId,
  },
  {
    inmate: inmates[5]._id, // Hailu — Murder
    sentenceType: 'imprisonment',
    durationMonths: 240,
    startDate: new Date('2019-03-17'),
    warrantNumber: 'FSC-2019-0021',
    issuingCourt: 'Federal Supreme Court',
    recordedBy: registrarId,
  },
  {
    inmate: inmates[6]._id, // Liya — Theft (short sentence, upcoming release)
    sentenceType: 'imprisonment',
    durationMonths: 6,
    startDate: new Date('2024-02-05'),
    warrantNumber: 'AAC-2024-0088',
    issuingCourt: 'Addis Ababa City Court',
    recordedBy: registrarId,
  },
  {
    inmate: inmates[7]._id, // Getachew — Corruption (already released)
    sentenceType: 'imprisonment',
    durationMonths: 18,
    startDate: new Date('2023-05-22'),
    isActive: false,
    warrantNumber: 'FEACC-2023-0445',
    issuingCourt: 'FEACC Court',
    recordedBy: registrarId,
  },
];

// ─── Visitation builder ────────────────────────────────────────────────────────

const buildVisitations = (inmates, officerId) => [
  {
    inmate: inmates[0]._id,
    visitorName: 'Chaltu Worku',
    visitorIdNumber: 'ET-ID-112233',
    visitorIdType: 'national_id',
    visitorPhone: '+251911223344',
    relationshipToInmate: 'family',
    requestedDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
    scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    status: 'approved',
    reviewedBy: officerId,
    reviewedAt: new Date(),
    duration: 30,
  },
  {
    inmate: inmates[1]._id,
    visitorName: 'Abebe Desta',
    visitorIdNumber: 'ET-ID-445566',
    visitorIdType: 'national_id',
    visitorPhone: '+251922334455',
    relationshipToInmate: 'family',
    requestedDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    status: 'pending',
    duration: 30,
  },
  {
    inmate: inmates[2]._id,
    visitorName: 'Ato Lemma Kebede',
    visitorIdNumber: 'ET-PASS-778899',
    visitorIdType: 'passport',
    visitorPhone: '+251933445566',
    relationshipToInmate: 'legal_counsel',
    requestedDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    status: 'approved',
    reviewedBy: officerId,
    reviewedAt: new Date(),
    duration: 60,
  },
  {
    inmate: inmates[3]._id,
    visitorName: 'Tigist Assefa',
    visitorIdNumber: 'ET-ID-334455',
    visitorIdType: 'national_id',
    visitorPhone: '+251944556677',
    relationshipToInmate: 'family',
    requestedDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // past
    scheduledDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    status: 'completed',
    reviewedBy: officerId,
    reviewedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    actualCheckInTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    actualCheckOutTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000),
    duration: 30,
  },
  {
    inmate: inmates[0]._id,
    visitorName: 'Dereje Worku',
    visitorIdNumber: 'ET-ID-667788',
    visitorIdType: 'national_id',
    visitorPhone: '+251955667788',
    relationshipToInmate: 'family',
    requestedDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    status: 'rejected',
    reviewedBy: officerId,
    reviewedAt: new Date(),
    rejectionReason: 'Visitor is on the restricted list pending security review.',
    duration: 30,
  },
];

// ─── Medical record builder ────────────────────────────────────────────────────

const buildMedicalRecords = (inmates, medicalStaffId) => [
  {
    inmate: inmates[0]._id,
    bloodType: 'O+',
    allergies: ['Penicillin'],
    chronicConditions: ['Hypertension'],
    mentalHealthStatus: 'stable',
    lastExaminedBy: medicalStaffId,
    lastExaminedAt: new Date('2024-03-10'),
    treatments: [
      {
        date: new Date('2024-03-10'),
        description: 'Routine blood pressure check and medication refill',
        prescribedBy: 'Dr. Meron Tadesse',
        medications: ['Amlodipine 5mg'],
        followUpDate: new Date('2024-06-10'),
      },
    ],
    rehabilitationPrograms: [
      {
        programName: 'Vocational Carpentry Training',
        startDate: new Date('2023-01-01'),
        status: 'enrolled',
      },
    ],
  },
  {
    inmate: inmates[1]._id,
    bloodType: 'A+',
    allergies: [],
    chronicConditions: [],
    mentalHealthStatus: 'stable',
    lastExaminedBy: medicalStaffId,
    lastExaminedAt: new Date('2024-04-05'),
    treatments: [
      {
        date: new Date('2024-04-05'),
        description: 'General health screening on admission',
        prescribedBy: 'Dr. Meron Tadesse',
        medications: [],
      },
    ],
    rehabilitationPrograms: [
      {
        programName: 'Financial Literacy Program',
        startDate: new Date('2023-03-01'),
        status: 'completed',
        endDate: new Date('2023-09-01'),
      },
    ],
  },
  {
    inmate: inmates[2]._id,
    bloodType: 'B+',
    allergies: ['Sulfa drugs'],
    chronicConditions: ['Type 2 Diabetes', 'Hypertension'],
    mentalHealthStatus: 'under_observation',
    lastExaminedBy: medicalStaffId,
    lastExaminedAt: new Date('2024-05-01'),
    treatments: [
      {
        date: new Date('2024-05-01'),
        description: 'Diabetes management and insulin dosage review',
        prescribedBy: 'Dr. Meron Tadesse',
        medications: ['Metformin 500mg', 'Insulin Glargine'],
        followUpDate: new Date('2024-08-01'),
      },
    ],
    hospitalReferrals: [
      {
        referralDate: new Date('2023-11-15'),
        hospitalName: 'St. Paul Hospital Millennium Medical College',
        reason: 'Diabetic foot ulcer treatment',
        returnDate: new Date('2023-11-22'),
        outcome: 'Wound healed. Continued outpatient monitoring recommended.',
      },
    ],
  },
  {
    inmate: inmates[3]._id,
    bloodType: 'AB-',
    allergies: [],
    chronicConditions: [],
    mentalHealthStatus: 'requires_treatment',
    lastExaminedBy: medicalStaffId,
    lastExaminedAt: new Date('2024-04-20'),
    treatments: [
      {
        date: new Date('2024-04-20'),
        description: 'Psychiatric evaluation — anxiety and aggression management',
        prescribedBy: 'Dr. Meron Tadesse',
        medications: ['Sertraline 50mg'],
        followUpDate: new Date('2024-07-20'),
      },
    ],
    rehabilitationPrograms: [
      {
        programName: 'Anger Management Counseling',
        startDate: new Date('2023-06-01'),
        status: 'enrolled',
      },
    ],
  },
  {
    inmate: inmates[4]._id,
    bloodType: 'O-',
    allergies: [],
    chronicConditions: [],
    mentalHealthStatus: 'stable',
    lastExaminedBy: medicalStaffId,
    lastExaminedAt: new Date('2024-03-28'),
    treatments: [],
    rehabilitationPrograms: [
      {
        programName: 'Basic Computer Skills',
        startDate: new Date('2023-02-01'),
        status: 'completed',
        endDate: new Date('2023-08-01'),
      },
    ],
  },
];

// ─── Main seeder ───────────────────────────────────────────────────────────────

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    const shouldClear = process.argv.includes('--clear');

    if (shouldClear) {
      console.log('🗑️  Clearing existing data...');
      await Promise.all([
        User.deleteMany({}),
        Inmate.deleteMany({}),
        Sentence.deleteMany({}),
        Visitation.deleteMany({}),
        MedicalRecord.deleteMany({}),
        AuditLog.deleteMany({}),
      ]);
      console.log('✅ Collections cleared');
    }

    // ── 1. Create users ──────────────────────────────────────────────────────
    console.log('👤 Seeding users...');
    const createdUsers = await User.insertMany(
      await Promise.all(
        DEMO_USERS.map(async (u) => {
          const bcrypt = require('bcryptjs');
          const salt = await bcrypt.genSalt(12);
          const hashed = await bcrypt.hash(u.password, salt);
          return { ...u, password: hashed };
        })
      )
    );

    const adminUser = createdUsers.find((u) => u.role === 'administrator');
    const registrarUser = createdUsers.find((u) => u.role === 'registrar');
    const officerUser = createdUsers.find((u) => u.role === 'prison_officer');
    const medicalUser = createdUsers.find((u) => u.role === 'medical_staff');

    console.log(`   Created ${createdUsers.length} users`);

    // ── 2. Create inmates ────────────────────────────────────────────────────
    console.log('🔒 Seeding inmates...');
    const inmateData = buildInmates(registrarUser._id);

    // Assign PINs and insert one at a time so generatePIN() always sees the
    // previously inserted record and increments correctly.
    const createdInmates = [];
    for (const inmate of inmateData) {
      const pin = await generatePIN();
      const created = await Inmate.create({ ...inmate, prisonerPin: pin });
      createdInmates.push(created);
    }
    console.log(`   Created ${createdInmates.length} inmates`);

    // ── 3. Create sentences ──────────────────────────────────────────────────
    console.log('⚖️  Seeding sentences...');
    const sentenceData = buildSentences(createdInmates, registrarUser._id);

    // Use save() so the pre('save') hook calculates release/parole dates
    const createdSentences = await Promise.all(
      sentenceData.map((s) => new Sentence(s).save())
    );
    console.log(`   Created ${createdSentences.length} sentences`);

    // ── 4. Create visitations ────────────────────────────────────────────────
    console.log('🏠 Seeding visitations...');
    const visitData = buildVisitations(createdInmates, officerUser._id);
    const createdVisits = await Visitation.insertMany(visitData);
    console.log(`   Created ${createdVisits.length} visitations`);

    // ── 5. Create medical records ────────────────────────────────────────────
    console.log('🏥 Seeding medical records...');

    // First, create empty records for all inmates (as the app does on registration)
    await MedicalRecord.insertMany(
      createdInmates.map((i) => ({ inmate: i._id }))
    );

    // Then update the ones that have detailed data
    const medicalData = buildMedicalRecords(createdInmates, medicalUser._id);
    await Promise.all(
      medicalData.map((record) =>
        MedicalRecord.findOneAndUpdate(
          { inmate: record.inmate },
          record,
          { new: true, runValidators: true }
        )
      )
    );
    console.log(`   Created/updated ${medicalData.length} medical records`);

    // ── Summary ──────────────────────────────────────────────────────────────
    console.log('\n🎉 Seeding complete!\n');
    console.log('─────────────────────────────────────────────────────');
    console.log('  DEMO LOGIN CREDENTIALS');
    console.log('─────────────────────────────────────────────────────');
    console.log('  Role              Username       Password');
    console.log('─────────────────────────────────────────────────────');
    DEMO_USERS.forEach((u) => {
      const role = u.role.padEnd(18);
      const uname = u.username.padEnd(15);
      console.log(`  ${role}${uname}${u.password}`);
    });
    console.log('─────────────────────────────────────────────────────\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seed();
