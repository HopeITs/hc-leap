import { LeaderProfile } from '../types';
import { calculateProfileCompleteness } from '../utils/completeness';
import { DEFAULT_OWNER_ACCOUNT } from './ownerAccount';

const RAW_PROFILES: LeaderProfile[] = [
  {
    id: 'lead-owner-hcct',
    name: 'HCCT',
    surname: 'Executive',
    fullName: 'HCCT Hope Center (Aleppo)',
    fatherName: 'Hope Center',
    motherName: 'Community Mission',
    birthLocation: 'Aleppo, Syria',
    birthDate: '1990-01-01',
    gender: 'Male',
    address: 'Al-Aziziyah, Christian Hope Center, Aleppo',
    city: 'Aleppo',
    email: DEFAULT_OWNER_ACCOUNT.email, // ct.aleppo1@gmail.com
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
    nationalId: '02010099881',
    mobileWhatsapp: '+963 944 100 200',
    role: 'master_admin',
    status: 'Approved',
    cohort: 'Executive Cohort',
    group: 'G01',
    completionPercentage: 100,
    createdAt: '2024-01-01',
    updatedAt: '2026-08-26',

    education: {
      academicQualification: "Executive Master's Degree",
      fieldOfStudy: 'Institutional Governance & Community Development',
      academicYear: 'Graduated with Highest Honors',
      university: 'University of Aleppo',
    },

    trainingCourses: [
      {
        id: 'tc-hcct-01',
        courseName: 'Executive Leadership & Strategic Institutional Governance',
        duration: '120 Hours',
        organizer: 'LEAP Executive Leadership Board',
        year: '2023',
      },
      {
        id: 'tc-hcct-02',
        courseName: 'Advanced Community Development & Humanitarian Administration',
        duration: '6 Months',
        organizer: 'Christian Hope Center Development Institute',
        year: '2022',
      },
    ],

    workExperiences: [
      {
        id: 'wx-hcct-01',
        jobTitle: 'Program Director & Center Executive Administrator',
        workplace: 'Christian Hope Center (HCCT), Aleppo',
        jobDescription: 'Directing overarching community initiatives, youth leadership development programs, center governance, and regional impact.',
        startDate: '2018 - Present',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-hcct-01',
        title: 'Master Administrator & Executive Leadership Director',
        description: 'Leading the LEAP program vision, coordinating multi-center collaboration, and mentoring emerging Syrian Christian leaders across regions.',
        date: '2020 - Present',
      },
    ],

    leadershipQuote: 'The highest calling of leadership is to serve with unwavering integrity, empower others to realize their God-given potential, and build communities that flourish.',
    leadershipRoleModel: 'Christ as the Servant Leader & Community Builders who dedicated their lives to restoring hope in Syria.',

    personalReflection: {
      whoAmI: 'Program Director and steward of the LEAP Leadership Development platform at Christian Hope Center Aleppo. Committed to servant leadership, institutional transparency, and nurturing a resilient generation of community pioneers.',
      currentAreaOfLeadership: 'Executive administration, center management, program oversight, and community impact leadership across Aleppo and regional partner centers.',
      leadershipEvolution: 'Leadership began as organizational responsibility and evolved into transformational servant stewardship: listening deeply, equipping the team, and cultivating collective ownership.',
      personalValuesTest: 'Integrity, Compassion, Wisdom, Strategic Responsibility, Service.',
      personalValuesCrossReferenced: 'Authentic Stewardship, Empowering Others, Faith-Rooted Action, Continuous Excellence.',
      distinguishingTraits: 'Strategic clarity, empathetic communication, composed crisis management, and institutional vision.',
      discPersonalityDescription: 'High "D" (Decisive & Visionary) with strong "I" (Inspiring) and "C" (Conscientious): Strategic, goal-oriented, deeply collaborative, and principled.',
      discPersonalityAnalysis: 'Thrives in guiding complex community initiatives, setting clear strategic direction, and fostering a collaborative culture where every leader can grow.',
      crystalTestPdfName: 'HCCT_Executive_Leadership_Profile.pdf',
      crystalTestPdfUrl: '',
    },

    spiritualGrowth: {
      spiritualGifts: 'Leadership, Administration, Discernment, Wisdom, Encouragement, and Faith.',
      spiritualMission: 'To cultivate servant leadership in youth and community pioneers through authentic mentorship, spiritual discernment, and practical restoration of hope.',
      christianLeaderStudied: 'Nehemiah — A model of strategic prayer, executive perseverance, community mobilization, and faithful rebuilding.',
      spiritualGrowthMapName: 'Spiritual_Growth_Roadmap_HCCT.jpg',
      spiritualGrowthMapUrl: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&q=80&w=800',
      missionStatement: 'Guiding Christian leaders across Syria to embody transformational faith and practical excellence.',
      coreValues: 'Faith, Integrity, Excellence, Community Flourishing, Servant Leadership.',
    },

    strategicAspect: {
      targetAudience: 'Christian youth, emerging leaders, program coordinators, and community builders seeking purpose-driven development and societal impact.',
      practicalApplication: '1. Overseeing LEAP leadership cohorts and mentorship hubs.\n2. Coordinating community development and youth restoration projects in Aleppo.\n3. Mentoring next-generation leaders in strategic project governance.',
      personalLeadershipVision: 'To establish an enduring platform that empowers thousands of Syrian Christian leaders to excel professionally, grow spiritually, and rebuild their communities with hope.',
      smartGoalsPdfName: 'HCCT_Strategic_Leadership_Goals_2026.pdf',
      smartGoalsPdfUrl: '',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Extensive background in executive community leadership, NGO governance, crisis management, and cross-center strategic coordination.',
      acquiredSkillsDuringProgram: 'Executive leadership coaching, institutional resilience, transformational mentoring, and digital platform administration.',
      preExistingPersonalSkills: 'Strategic planning, team governance, public communication, bilingual administration (Arabic / English).',
      turningPoint: 'Witnessing the resilience of young leaders stepping up during community recovery initiatives and discovering their capacity to lead transformative change.',
      impactfulLeadershipSituations: 'Directing community relief and leadership summits uniting hundreds of volunteers and leaders across Aleppo.',
      bestMomentsDuringProgram: 'Celebrating the graduation of empowered cohorts and seeing leaders launch impactful community initiatives.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'LEAP Leadership Empowerment & Achievement Program — An integrated ecosystem for leadership development, spiritual formation, and community impact.',
      roleInInitiative: 'Master Administrator & Executive Sponsor — Aligning strategy, overseeing curriculum, and supporting center leaders.',
      personalImpactAdded: 'Deepened my conviction that empowering servant leaders is the most sustainable investment for long-term community renewal.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Executive vision, organizational integrity, empathetic listening, and strategic leadership development.',
      areasForImprovement: 'Expanding decentralized delegation and scaling digital tools for broader regional reach.',
      adminRecommendations: 'Full executive ownership and platform administrative privileges (ct.aleppo1@gmail.com).',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Default Owner Account (ct.aleppo1@gmail.com / HCCT). Master administrator privileges with complete access to all system modules, configurations, and leader evaluations.',
      trainersNotes: 'Executive platform director and program leader.',
    },

    performanceMetrics: {
      attendanceRate: '100%',
      annualLeaves: '0 days',
      taskGrades: 'Executive Master Standard (100%)',
    },
  },
];

export const INITIAL_PROFILES: LeaderProfile[] = RAW_PROFILES.map((p) => ({
  ...p,
  completionPercentage: calculateProfileCompleteness(p),
}));
