import { LeaderProfile } from '../types';
import { calculateProfileCompleteness } from '../utils/completeness';

const RAW_PROFILES: LeaderProfile[] = [
  {
    id: 'lead-001',
    name: 'Elias',
    surname: 'Haddad',
    fatherName: 'George',
    motherName: 'Maryam',
    birthLocation: 'Aleppo, Syria',
    birthDate: '1996-04-12',
    gender: 'Male',
    address: 'Al-Aziziyah District, Street 14, Bldg 8',
    city: 'Aleppo',
    email: 'elias.haddad@leadership.sy',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
    nationalId: '02058493021',
    mobileWhatsapp: '+963 944 123 456',

    education: {
      academicQualification: "Bachelor's Degree",
      fieldOfStudy: 'Civil & Environmental Engineering',
      academicYear: 'Graduated (Class of 2019)',
    },

    trainingCourses: [
      {
        id: 'tc-101',
        courseName: 'Strategic Leadership & Team Governance',
        duration: '45 Hours',
        organizer: 'LEAP Syrian Executive Institute',
        year: '2023',
      },
      {
        id: 'tc-102',
        courseName: 'Project Management Professional (PMP) Essentials',
        duration: '3 Months',
        organizer: 'UNDP Syria Youth Skill Lab',
        year: '2022',
      },
    ],

    workExperiences: [
      {
        id: 'wx-101',
        jobTitle: 'Senior Infrastructure Operations Lead',
        workplace: 'Aleppo Community Reconstruction Initiative, Aleppo',
        jobDescription: 'Leading a cross-functional team of 15 engineers overseeing urban restoration and local community projects.',
        startDate: 'Jan 2021 - Present',
      },
      {
        id: 'wx-102',
        jobTitle: 'Site Project Coordinator',
        workplace: 'Syria Relief & Development Office',
        jobDescription: 'Managed field logistics and stakeholder reporting for humanitarian shelter restoration programs.',
        startDate: 'Jun 2019 - Dec 2020',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-101',
        title: 'Youth Volunteer Network Director',
        description: 'Organized and mentored over 120 youth volunteers in community relief, blood drives, and youth empowerment workshops.',
        date: '2022 - Present',
      },
    ],

    leadershipQuote: 'The best of leaders are those who serve others with humility and empower their team to build a better future together.',
    leadershipRoleModel: 'Dr. Abdul-Kalam & Community Pioneer Elders',

    personalReflection: {
      whoAmI: 'I am a resilient and driven servant leader who believes that true strength lies in empathy, logical clarity, and active community building. Core traits: Integrity, Strategic Problem Solving, Compassion.',
      currentAreaOfLeadership: 'Serving as Senior Operations Lead for community restoration in Aleppo and directing a network of 120+ youth volunteers.',
      leadershipEvolution: 'Previously, I viewed leadership as positional authority and issuing commands. Over years of service, my understanding evolved into seeing leadership as empowering others, listening deeply, and cultivating collective ownership.',
      personalValuesTest: 'Integrity, Responsibility, Service, Compassion, Knowledge.',
      personalValuesCrossReferenced: 'Service to Others, Authentic Humility, Purpose-Driven Action, Faith, Continuous Growth.',
      distinguishingTraits: 'Calm under pressure, active listener, structured problem solver, empathetic conflict resolver.',
      discPersonalityDescription: 'High "D" (Dominance) with strong "C" (Conscientiousness): Goal-directed, analytical, decisive, yet deeply committed to quality and ethical standards.',
      discPersonalityAnalysis: 'My personality thrives in structured problem-solving while maintaining high standards. I actively balance my directness with active listening during group deliberations.',
      crystalTestPdfName: 'Crystal_DISC_Personality_Report_Elias.pdf',
      crystalTestPdfUrl: '',
    },

    spiritualGrowth: {
      spiritualGifts: 'Leadership, Administration, Discernment, Encouragement, and Wisdom. I use these gifts to organize youth groups and mentor community initiatives.',
      spiritualMission: 'To cultivate servant leadership in youth through authentic mentorship, spiritual discernment, and practical community restoration.',
      christianLeaderStudied: 'Nehemiah — His strategic vision, prayerful endurance, and practical approach to rebuilding community walls inspired my dedication to rebuilding hope.',
      spiritualGrowthMapName: 'Spiritual_Growth_Roadmap_Elias.jpg',
      spiritualGrowthMapUrl: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&q=80&w=800',
    },

    strategicAspect: {
      targetAudience: 'Syrian youth, young engineers, and emerging community builders seeking purpose-driven career development, spiritual grounding, and active community restoration in reconstructed urban regions.',
      practicalApplication: '1. Established bi-weekly youth leadership circles in Aleppo.\n2. Coordinated logistics workshops for local disaster relief and shelter restoration.\n3. Mentored 15 young engineering graduates in community project management.',
      personalLeadershipVision: 'To empower a new generation of resilient Syrian servant leaders who integrate professional engineering excellence, spiritual discernment, and unyielding community stewardship.',
      smartGoalsPdfName: 'Elias_Haddad_Personal_SMART_Goals_2026.pdf',
      smartGoalsPdfUrl: '',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Developed high-level strategic project management and conflict resolution frameworks. Focused on leading interdisciplinary teams and unlocking future community potential.',
      acquiredSkillsDuringProgram: 'Strategic decision-making, adaptive team management, public speaking, servant leadership, and cross-organizational logistics.',
      preExistingPersonalSkills: 'Civil engineering design, analytical problem solving, active listening, and fluency in English and Arabic.',
      turningPoint: 'During the midterm field simulation when leading a crisis management task force — I realized that true leadership is empowering team members rather than controlling outcomes.',
      impactfulLeadershipSituations: 'Organizing the Aleppo Youth Restoration Summit, where over 200 participants collaborated to restore 3 community centers.',
      bestMomentsDuringProgram: 'The late-night team reflections with fellow leaders and the graduation retreat in the mountains.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'Community Infrastructure & Youth Mentorship Initiative (CIYMI) — A collaborative program aimed at rehabilitating neighborhood gathering spaces while pairing senior engineering mentors with youth volunteers.',
      roleInInitiative: 'Team Coordinator & Project Lead — Responsible for aligning sub-teams, facilitating weekly planning sessions, managing stakeholder communications, and ensuring safety standards on-site.',
      personalImpactAdded: 'Working closely with diverse team members taught me active empathy, crisis composure, and how to harness individual strengths toward a shared vision. It deepened my commitment to servant leadership.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Strategic engineering vision, strong crisis management under pressure, and empathetic team mentoring across diverse community groups.',
      areasForImprovement: 'Delegating administrative tasks earlier and balancing immediate field operational urgencies with long-term strategic reflection.',
      adminRecommendations: 'Recommended for advanced executive mentorship tracks and international community development forums to scale regional impact.',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Management Evaluation (Q3 2026): High potential for cohort lead role. Overall performance index: 96/100. Key leadership milestone completed with distinction.',
      trainersNotes: 'Trainer Observation: Demonstrates remarkable emotional intelligence during group dynamics. Recommended focusing on public keynote skills for upcoming summit.',
    },

    performanceMetrics: {
      attendanceRate: '98%',
      annualLeaves: '3 days',
      taskGrades: 'A+ (96% Average) — Completed all quarterly leadership assignments with high distinction.',
    },

    isCurrentLeaderOfTheMonth: true,
    leaderOfTheMonthBadges: [
      {
        id: 'lotm-001',
        city: 'Aleppo',
        monthYear: 'August 2026',
        isCurrent: true,
        citation: 'Exemplary leadership in urban restoration, strategic governance, and mentoring over 120 youth volunteers.',
      },
    ],

    fullName: 'Elias Haddad',
    cohort: 'Cohort 2024',
    group: 'G01',
    status: 'Completed',
    completionPercentage: 100,
    createdAt: '2024-01-15',
    updatedAt: '2024-11-10',
  },
  {
    id: 'lead-002',
    name: 'Sarah',
    surname: 'Karam',
    fatherName: 'Khaled',
    motherName: 'Hana',
    birthLocation: 'Homs, Syria',
    birthDate: '1998-09-21',
    gender: 'Female',
    address: 'Al-Hamra Main Street, Block B',
    city: 'Homs',
    email: 'sarah.karam@leadership.sy',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
    nationalId: '04098271630',
    mobileWhatsapp: '+963 933 987 654',

    education: {
      academicQualification: "Master's Degree",
      fieldOfStudy: 'Public Health & Healthcare Management',
      academicYear: 'Class of 2021',
    },

    trainingCourses: [
      {
        id: 'tc-201',
        courseName: 'Healthcare System Crisis Response & Leadership',
        duration: '60 Hours',
        organizer: 'World Health Organization (WHO) Academy',
        year: '2023',
      },
      {
        id: 'tc-202',
        courseName: 'Advanced Health Policy & Community Advocacy',
        duration: '40 Hours',
        organizer: 'Syrian Red Crescent Leadership Institute',
        year: '2024',
      },
    ],

    workExperiences: [
      {
        id: 'wx-201',
        jobTitle: 'Health Program Manager',
        workplace: 'Homs Regional Healthcare Network, Homs',
        jobDescription: 'Coordinating emergency medical supplies distribution and staff development in community clinics.',
        startDate: 'Mar 2022 - Present',
      },
      {
        id: 'wx-202',
        jobTitle: 'Epidemiology Field Researcher',
        workplace: 'Central Health Research Center',
        jobDescription: 'Surveyed rural health infrastructure needs and compiled quarterly public health assessment reports.',
        startDate: 'Jun 2021 - Feb 2022',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-201',
        title: 'Women in Leadership Steering Committee Chair',
        description: 'Pioneered regional mentorship network connecting female medical students with senior hospital directors.',
        date: '2023 - Present',
      },
    ],

    leadershipQuote: 'Leadership is not about title or designation; it is about impact, influence, and inspiration.',
    leadershipRoleModel: 'Dr. Marie Curie & Local Health Advocates',

    personalReflection: {
      whoAmI: 'A dedicated healthcare strategist and advocate who believes that compassionate care combined with systematic leadership can transform community wellbeing.',
      currentAreaOfLeadership: 'Managing public healthcare delivery initiatives in Homs and mentoring upcoming women health leaders.',
      leadershipEvolution: 'Evolved from focusing solely on clinical outcomes to nurturing people and designing sustainable healthcare delivery systems.',
      personalValuesTest: 'Compassion, Systematic Rigor, Equity, Courage, Community.',
      personalValuesCrossReferenced: 'Servant Leadership, Health Equity, Purpose-Driven Action, Faith.',
      distinguishingTraits: 'Empathy under high stress, crisis coordination, clear communication, collaborative mindset.',
      discPersonalityDescription: 'High "I" (Influence) with strong "S" (Steadiness): Warm, persuasive, empathetic, and deeply committed to team stability.',
      discPersonalityAnalysis: 'My personality thrives in building strong relational networks and mobilizing volunteers during community health emergencies.',
    },

    spiritualGrowth: {
      spiritualGifts: 'Exhortation, Compassion, Administration, and Healing.',
      spiritualMission: 'To restore hope and health in local Syrian communities by serving as a channel of Christ\'s mercy and active care.',
      christianLeaderStudied: 'Florence Nightingale — Her blending of rigorous sanitary science, organizational reform, and deep spiritual vocation inspired my career path.',
    },

    strategicAspect: {
      targetAudience: 'Youth, female healthcare workers, and rural communities lacking access to preventative care and health education.',
      practicalApplication: '1. Established mobile health screening clinics across 5 rural districts.\n2. Launched healthcare leadership workshops for 60 medical trainees.\n3. Secured local donor partnerships for essential medicine distribution.',
      personalLeadershipVision: 'To establish a self-sustaining network of compassionate community health centers led by empowered local leaders throughout Syria.',
      smartGoalsPdfName: 'Sarah_Karam_Health_Leadership_Goals_2026.pdf',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Mastered crisis healthcare logistics, inter-agency stakeholder negotiations, and community leadership cultivation.',
      acquiredSkillsDuringProgram: 'Strategic communication, crisis management, health grant proposal drafting, team conflict resolution.',
      preExistingPersonalSkills: 'Epidemiological data analysis, clinical triage, public speaking in Arabic and English.',
      turningPoint: 'During the emergency relief mobilization in Homs when our team established a functional field clinic within 48 hours.',
      impactfulLeadershipSituations: 'Directing the Regional Healthcare Summit, securing medical equipment for 3 municipal clinics.',
      bestMomentsDuringProgram: 'The collaborative group strategy sessions where cross-disciplinary leaders shared solutions.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'Community Health Outreach & Emergency Medical Network (CHOEMN) — A collaborative program providing free preventative checkups and wellness education.',
      roleInInitiative: 'Program Director & Lead Coordinator — Responsible for clinic logistics, medical volunteer scheduling, and municipal liaison.',
      personalImpactAdded: 'Fostered a culture of psychological safety and shared leadership among 30 medical volunteers.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Crisis composure, empathetic team building, strategic public health planning.',
      areasForImprovement: 'Delegating routine administrative documentation to focus more time on long-term strategy.',
      adminRecommendations: 'Recommended for national executive leadership initiatives and international health policy forums.',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Exceptional performance throughout Cohort 2024. Consistently demonstrates top-tier initiative and collaborative empathy. Overall score: 98/100.',
      trainersNotes: 'Outstanding group motivator and strategic thinker. Possesses natural executive presence and deep empathy.',
    },

    performanceMetrics: {
      attendanceRate: '99%',
      annualLeaves: '2 days',
      taskGrades: 'A+ (98% Average) — Completed all executive leadership milestones with distinction.',
    },

    isCurrentLeaderOfTheMonth: true,
    leaderOfTheMonthBadges: [
      {
        id: 'lotm-002',
        city: 'Homs',
        monthYear: 'August 2026',
        isCurrent: true,
        citation: 'Outstanding dedication to healthcare crisis management and pioneering regional women leadership networks.',
      },
    ],

    fullName: 'Sarah Karam',
    cohort: 'Cohort 2024',
    group: 'G02',
    status: 'Completed',
    completionPercentage: 100,
    createdAt: '2024-02-01',
    updatedAt: '2024-11-12',
  },
  {
    id: 'lead-003',
    name: 'Grace',
    surname: 'Al-Khouri',
    fatherName: 'Michael',
    motherName: 'Christine',
    birthLocation: 'Damascus, Syria',
    birthDate: '1997-06-15',
    gender: 'Female',
    address: 'Bab Touma Square, Old City, Bldg 12',
    city: 'Damascus',
    email: 'grace.khouri@leadership.sy',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400',
    nationalId: '01048291039',
    mobileWhatsapp: '+963 955 321 654',

    education: {
      academicQualification: "Bachelor's Degree",
      fieldOfStudy: 'Chemical Engineering & Bio-Technology',
      academicYear: 'Class of 2020',
    },

    trainingCourses: [
      {
        id: 'tc-301',
        courseName: 'Youth Leadership & Mentorship Fellowship',
        duration: '40 Hours',
        organizer: 'Damascus Youth Empowerment Network',
        year: '2023',
      },
      {
        id: 'tc-302',
        courseName: 'Conflict Resolution & Active Dialogue',
        duration: '1 Month',
        organizer: 'Peacebuilding Initiative Syria',
        year: '2023',
      },
    ],

    workExperiences: [
      {
        id: 'wx-301',
        jobTitle: 'Quality Assurance & Process Specialist',
        workplace: 'Syrian National Pharmaceuticals, Damascus',
        jobDescription: 'Managing standards compliance and supervising laboratory safety protocols.',
        startDate: 'Sep 2020 - Present',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-301',
        title: 'Youth Mentorship Program Lead',
        description: 'Guided 45 university students through spiritual growth workshops and personal development goal setting.',
        date: '2023 - Present',
      },
    ],

    leadershipQuote: 'Leadership is the capacity to translate vision into reality with faith, humility, and grace.',
    leadershipRoleModel: 'Queen Esther & Local Community Mentors',

    personalReflection: {
      whoAmI: 'I am a passionate, detail-oriented leader driven by a desire to see young people discover their God-given potential.',
      currentAreaOfLeadership: 'Leading youth mentorship circles in Old Damascus and coordinating local educational workshops.',
      leadershipEvolution: 'I used to believe leadership required loudness and visibility. Now I know quiet persistence and active listening move mountains.',
      personalValuesTest: 'Empathy, Wisdom, Excellence, Grace, Perseverance.',
      personalValuesCrossReferenced: 'Mentorship, Integrity, Intentional Service, Spiritual Strength.',
      distinguishingTraits: 'Empathetic listener, methodical planner, inspiring communicator.',
      discPersonalityDescription: 'High "S" (Steadiness) with strong "I" (Influence): Supportive, warm, reliable, and highly collaborative.',
      discPersonalityAnalysis: 'I excel at bringing people together and creating safe spaces for group dialogue.',
    },

    spiritualGrowth: {
      spiritualGifts: 'Encouragement, Teaching, Hospitality, and Faith.',
      spiritualMission: 'To inspire and equip young women to lead with moral courage and spiritual clarity.',
      christianLeaderStudied: 'Priscilla — Her dedication to teaching and hospitality shaped my approach to mentorship.',
    },

    strategicAspect: {
      targetAudience: 'University youth, young working professionals, and youth group mentors in Damascus seeking spiritual and personal growth.',
      practicalApplication: '1. Organized monthly mentorship circles in Bab Touma.\n2. Curated a 6-week curriculum on interpersonal skills and servant leadership.\n3. Mentored 20 female undergraduate students in personal career planning.',
      personalLeadershipVision: 'To raise up emotionally grounded, morally courageous young leaders who serve their local communities with integrity and purpose.',
      smartGoalsPdfName: 'Grace_AlKhouri_Mentorship_SMART_Goals.pdf',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Enhanced active listening skills, small group facilitation techniques, and multi-generational conflict mediation.',
      acquiredSkillsDuringProgram: 'Curriculum development, emotional intelligence coaching, public speaking, group dynamics management.',
      preExistingPersonalSkills: 'Quality control auditing, chemical analysis, organizational planning, bilingual communication.',
      turningPoint: 'Facilitating a challenging group reconciliation session where open dialogue restored mutual trust among team members.',
      impactfulLeadershipSituations: 'Leading the Damascus Youth Empowerment Retreat for 45 young women.',
      bestMomentsDuringProgram: 'Small group prayer walks in Old Damascus and deep evening discussions on servant leadership.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'Damascus Youth Mentorship & Empowerment Circle — A structured peer-mentorship program pairing university mentors with high school seniors.',
      roleInInitiative: 'Program Lead & Chief Mentor — Designed the workshop modules, trained peer facilitators, and managed monthly progress evaluations.',
      personalImpactAdded: 'Created a supportive, non-judgmental community environment where young women gained confidence and strategic vision.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Exceptional relational empathy, active listening, structured workshop design.',
      areasForImprovement: 'Asserting boundaries when managing high volumes of personal mentorship requests.',
      adminRecommendations: 'Strong candidate for senior youth formation steering roles and regional retreat leadership.',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Demonstrates deep emotional maturity and consistent commitment. Outstanding feedback from mentees. Overall score: 94/100.',
      trainersNotes: 'A natural, compassionate mentor whose gentle presence builds deep psychological safety in group settings.',
    },

    performanceMetrics: {
      attendanceRate: '97%',
      annualLeaves: '4 days',
      taskGrades: 'A (94% Average) — Consistently delivers high-quality reflection papers and workshop projects.',
    },

    isCurrentLeaderOfTheMonth: false,
    leaderOfTheMonthBadges: [
      {
        id: 'lotm-003',
        city: 'Damascus',
        monthYear: 'July 2026',
        isCurrent: false,
        citation: 'Exceptional dedication to youth empowerment, mentoring undergraduate women, and fostering community dialogue in Damascus.',
      },
    ],

    fullName: 'Grace Al-Khouri',
    cohort: 'Cohort 2024',
    group: 'G03',
    status: 'Approved',
    completionPercentage: 85,
    createdAt: '2024-03-10',
    updatedAt: '2024-11-20',
  },
  {
    id: 'lead-004',
    name: 'Fadi',
    surname: 'Sayegh',
    fatherName: 'Antoine',
    motherName: 'Noura',
    birthLocation: 'Aleppo, Syria',
    birthDate: '1999-11-03',
    gender: 'Male',
    address: 'Sulaimaniyah District, Street 4, Flat 3',
    city: 'Aleppo',
    email: 'fadi.sayegh@leadership.sy',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
    nationalId: '02094830192',
    mobileWhatsapp: '+963 944 888 777',

    education: {
      academicQualification: "Bachelor's Degree",
      fieldOfStudy: 'Supply Chain & Information Systems',
      academicYear: 'Fourth Year Student',
    },

    trainingCourses: [
      {
        id: 'tc-401',
        courseName: 'Humanitarian Relief Logistics Training',
        duration: '30 Hours',
        organizer: 'Red Cross Youth Wing Aleppo',
        year: '2024',
      },
    ],

    workExperiences: [
      {
        id: 'wx-401',
        jobTitle: 'Junior Logistics Coordinator',
        workplace: 'Hope Community Distribution Center, Aleppo',
        jobDescription: 'Assisting in inventory tracking and warehouse organization for relief packages.',
        startDate: 'Feb 2023 - Present',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-401',
        title: 'Student Assembly Logistics Officer',
        description: 'Organized campus food drives and emergency winter distribution campaigns.',
        date: '2023 - 2024',
      },
    ],

    leadershipQuote: 'Building bridges of trust in times of crisis is our highest calling as servant leaders.',
    leadershipRoleModel: 'Barnabas the Encourager',

    personalReflection: {
      whoAmI: 'An energetic and action-oriented problem solver who thrives under fast-paced logistics challenges.',
      currentAreaOfLeadership: 'Managing inventory logistics for student relief drives in Aleppo.',
      leadershipEvolution: 'Learning that leading is about serving the team behind the scenes so everyone succeeds.',
      personalValuesTest: 'Reliability, Service, Action, Honesty.',
      discPersonalityDescription: 'High "D" (Dominance) with "I" (Influence): Energetic, proactive, pragmatic.',
    },

    spiritualGrowth: {
      spiritualGifts: 'Helps, Administration, and Giving.',
      spiritualMission: 'To organize practical relief efforts that demonstrate God\'s love through tangible support.',
      christianLeaderStudied: 'Barnabas — Known as the Son of Encouragement.',
    },

    strategicAspect: {
      targetAudience: 'Student volunteers, relief package recipients, and local community logistics networks in Aleppo.',
      practicalApplication: '1. Streamlined warehouse distribution process for winter aid packages.\n2. Coordinated logistics volunteers across 3 campus sites.\n3. Built transparent tracking sheets for emergency supply lines.',
      personalLeadershipVision: 'To lead efficient, compassionate logistics networks that bring timely aid and hope to every family in need.',
      smartGoalsPdfName: 'Fadi_Sayegh_Logistics_Goals.pdf',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Gained hands-on inventory system management, team coordination under pressure, and emergency response logistics.',
      acquiredSkillsDuringProgram: 'Supply chain management, data organization, team motivation, crisis communication.',
      preExistingPersonalSkills: 'Computer proficiency, analytical organization, proactive communication.',
      turningPoint: 'Organizing the winter aid supply drive where our student team distributed 500 packages in one weekend.',
      impactfulLeadershipSituations: 'Leading emergency campus drive during peak winter storm.',
      bestMomentsDuringProgram: 'The late-night team planning sessions where everyone rallied behind the common cause.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'Aleppo Campus Relief Logistics Drive — Student-led drive collecting and organizing relief items for vulnerable families.',
      roleInInitiative: 'Logistics Officer — Managed inventory categorizations, vehicle scheduling, and distribution logistics.',
      personalImpactAdded: 'Reduced package dispatch turnaround time by 40% through organized inventory sorting.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Pragmatic problem solver, high energy, strong operational logistics execution.',
      areasForImprovement: 'Developing long-term strategic policy plans alongside immediate tactical execution.',
      adminRecommendations: 'Promising young logistics coordinator; recommend for advanced operational management tracks.',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Demonstrates great enthusiasm and reliability. Shows strong potential as cohort logistics lead. Overall score: 88/100.',
      trainersNotes: 'Energetic and proactive. Always ready to jump into action and assist team members.',
    },

    performanceMetrics: {
      attendanceRate: '95%',
      annualLeaves: '5 days',
      taskGrades: 'B+ (88% Average) — Consistently punctual and thorough in practical assignments.',
    },

    fullName: 'Fadi Sayegh',
    cohort: 'Cohort 2025',
    group: 'G01',
    status: 'Pending Approval',
    completionPercentage: 45,
    createdAt: '2024-05-14',
    updatedAt: '2024-10-05',
  },
  {
    id: 'lead-005',
    name: 'Miriam',
    surname: 'Bitar',
    fatherName: 'Joseph',
    motherName: 'Lina',
    birthLocation: 'Homs, Syria',
    birthDate: '1995-03-29',
    gender: 'Female',
    address: 'Al-Zahra Quarter, Block 15, Apt 6',
    city: 'Homs',
    email: 'miriam.bitar@leadership.sy',
    photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=400',
    nationalId: '04038192048',
    mobileWhatsapp: '+963 933 112 233',

    education: {
      academicQualification: "Master's Degree",
      fieldOfStudy: 'Educational Technology & Instructional Design',
      academicYear: 'Class of 2022',
    },

    trainingCourses: [
      {
        id: 'tc-501',
        courseName: 'Digital Learning Curriculum Innovation',
        duration: '50 Hours',
        organizer: 'Syria EdTech Hub',
        year: '2023',
      },
      {
        id: 'tc-502',
        courseName: 'LEAP Executive Leadership Certification',
        duration: '6 Months',
        organizer: 'LEAP Academy',
        year: '2024',
      },
    ],

    workExperiences: [
      {
        id: 'wx-501',
        jobTitle: 'Community Education & Tech Director',
        workplace: 'Homs Digital Skills Center',
        jobDescription: 'Designing interactive coding and digital literacy programs for over 300 youth annually.',
        startDate: 'Jan 2022 - Present',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-501',
        title: 'Women in Tech Homs Chapter Lead',
        description: 'Organizing bootcamps and career mentorship sessions for female computer science graduates.',
        date: '2022 - Present',
      },
    ],

    leadershipQuote: 'Knowledge shared is hope multiplied; true education empowers generations to thrive.',
    leadershipRoleModel: 'Deborah the Prophetess & Educator Pioneers',

    personalReflection: {
      whoAmI: 'I am an innovator, educator, and community advocate passionate about leveraging technology for human upliftment.',
      currentAreaOfLeadership: 'Directing digital education programs and leading women in tech workshops in Homs.',
      leadershipEvolution: 'Shifted from viewing leadership as curriculum delivery to fostering an environment of active curiosity and confidence.',
      personalValuesTest: 'Innovation, Empowerment, Excellence, Integrity, Service.',
      discPersonalityDescription: 'High "C" (Conscientiousness) with "S" (Steadiness): Structured, thorough, thoughtful teacher.',
    },

    spiritualGrowth: {
      spiritualGifts: 'Teaching, Wisdom, Knowledge, and Faith.',
      spiritualMission: 'To unlock human potential through Christ-centered education and digital empowerment.',
      christianLeaderStudied: 'Deborah — Her wisdom, decisiveness, and inspiring faith under tough times.',
    },

    strategicAspect: {
      targetAudience: 'Youth, female computer science graduates, and local educators seeking digital literacy and leadership skills.',
      practicalApplication: '1. Designed 12-week coding bootcamps for female university graduates.\n2. Built interactive educational apps for local primary schools.\n3. Mentored 40 women in tech career transitions.',
      personalLeadershipVision: 'To bridge the digital gap in Syrian communities by training confident, innovative educators and technology leaders.',
      smartGoalsPdfName: 'Miriam_Bitar_EdTech_Goals.pdf',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Deepened mastery of instructional design, digital curriculum scaling, and female youth leadership mentorship.',
      acquiredSkillsDuringProgram: 'Instructional design, agile project management, public presentation, team coaching.',
      preExistingPersonalSkills: 'Software development, curriculum drafting, educational technology tools.',
      turningPoint: 'When the first cohort of Women in Tech bootcamps achieved a 90% graduation rate and secured local software roles.',
      impactfulLeadershipSituations: 'Directing the Homs EdTech Youth Innovation Expo.',
      bestMomentsDuringProgram: 'Designing collaborative leadership exercises with fellow educators.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'Homs Digital Literacy & Coding Guild — Initiative empowering local youth with market-ready software development and leadership skills.',
      roleInInitiative: 'Tech Director & Lead Instructor — Designed the syllabus, managed student projects, and organized career mentoring.',
      personalImpactAdded: 'Empowered over 300 students with practical tech and problem-solving skills.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Innovative curriculum design, methodical execution, inspiring mentorship.',
      areasForImprovement: 'Balancing hands-on teaching with high-level program administration.',
      adminRecommendations: 'Strong candidate for national educational policy innovation and tech mentorship initiatives.',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Consistently exceptional quality of work. Highly structured and visionary. Overall score: 96/100.',
      trainersNotes: 'A natural educator whose clarity and enthusiasm ignite passion in her students.',
    },

    performanceMetrics: {
      attendanceRate: '98%',
      annualLeaves: '3 days',
      taskGrades: 'A+ (96% Average) — Outstanding performance across all modules.',
    },

    fullName: 'Miriam Bitar',
    cohort: 'Cohort 2024',
    group: 'G02',
    status: 'Approved',
    completionPercentage: 92,
    createdAt: '2024-02-18',
    updatedAt: '2024-11-28',
  },
  {
    id: 'lead-006',
    name: 'Yousef',
    surname: 'Nseir',
    fatherName: 'Bassam',
    motherName: 'Rania',
    birthLocation: 'Damascus, Syria',
    birthDate: '1993-08-14',
    gender: 'Male',
    address: 'Kafarsouseh District, Villa Zone 2',
    city: 'Damascus',
    email: 'yousef.nseir@leadership.sy',
    photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=400',
    nationalId: '01038194820',
    mobileWhatsapp: '+963 999 555 444',

    education: {
      academicQualification: "Master's Degree",
      fieldOfStudy: 'Business Administration (MBA)',
      academicYear: 'Class of 2018',
    },

    trainingCourses: [
      {
        id: 'tc-601',
        courseName: 'Executive Social Enterprise Management',
        duration: '80 Hours',
        organizer: 'Levant Leadership Development Forum',
        year: '2021',
      },
    ],

    workExperiences: [
      {
        id: 'wx-601',
        jobTitle: 'Executive Director of Social Initiatives',
        workplace: 'Levant Hope Foundation, Damascus',
        jobDescription: 'Overseeing multi-city community development budgets, partner relations, and sustainable program scaling.',
        startDate: 'Aug 2019 - Present',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-601',
        title: 'Senior Board Member & Strategy Advisor',
        description: 'Advising youth NGOs across Damascus on organizational governance and long-term sustainability.',
        date: '2021 - Present',
      },
    ],

    leadershipQuote: 'True authority comes from selfless service, visionary stewardship, and unwavering integrity.',
    leadershipRoleModel: 'Joseph in Egypt & Modern Executive Stewards',

    personalReflection: {
      whoAmI: 'A strategic executive leader who combines rigorous organizational discipline with deep compassionate purpose.',
      currentAreaOfLeadership: 'Directing NGO operations in Damascus and advising community initiative boards.',
      leadershipEvolution: 'Realized that sustainable leadership is about building systems and empowering successor leaders rather than holding central control.',
      personalValuesTest: 'Vision, Governance, Stewardship, Humility, Excellence.',
      discPersonalityDescription: 'High "D" (Dominance) and High "C" (Conscientiousness): Strategic, authoritative, goal-focused.',
    },

    spiritualGrowth: {
      spiritualGifts: 'Leadership, Administration, Wisdom, and Discernment.',
      spiritualMission: 'To build resilient community institutions that glorify God and serve society with unyielding excellence.',
      christianLeaderStudied: 'Joseph — Strategic foresight and integrity during hardship and abundance.',
    },

    strategicAspect: {
      targetAudience: 'NGO directors, youth initiative leaders, and civic community partners across Damascus.',
      practicalApplication: '1. Structured cross-organizational governance frameworks for 6 youth programs.\n2. Facilitated strategic planning retreats for community directors.\n3. Mentored 15 rising social enterprise leaders.',
      personalLeadershipVision: 'To establish sustainable, highly transparent non-profit management practices across the region.',
      smartGoalsPdfName: 'Yousef_Nseir_Executive_Goals.pdf',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Executive financial stewardship, donor negotiations, multi-project risk mitigation.',
      acquiredSkillsDuringProgram: 'Governance strategy, financial auditing, conflict resolution, executive mentoring.',
      preExistingPersonalSkills: 'Business management, quantitative modeling, strategic planning.',
      turningPoint: 'Guiding an inter-agency coalition through a complex resource reallocation during regional emergencies.',
      impactfulLeadershipSituations: 'Keynote presentation at the Levant Social Enterprise Forum.',
      bestMomentsDuringProgram: 'Peer mentoring discussions with emerging leaders in Cohort 2024.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'Damascus Non-Profit Governance & Scaling Framework — Initiative standardizing operational procedures across regional community groups.',
      roleInInitiative: 'Executive Director & Strategic Advisor — Led framework design, financial audits, and board training.',
      personalImpactAdded: 'Enhanced operational efficiency by 35% across participating non-profit partners.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Executive composure, strategic governance, high financial and organizational acumen.',
      areasForImprovement: 'Allowing more time for unscripted creative brainstorming before enforcing structured plans.',
      adminRecommendations: 'Prime candidate for senior board leadership and institutional governance roles.',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Outstanding strategic mind. Natural executive leader who sets high benchmarks. Overall score: 99/100.',
      trainersNotes: 'Commanding presence, deep wisdom, and impeccable ethical standards.',
    },

    performanceMetrics: {
      attendanceRate: '100%',
      annualLeaves: '1 day',
      taskGrades: 'A+ (99% Average) — Flawless execution across all strategic assignments.',
    },

    fullName: 'Yousef Nseir',
    cohort: 'Cohort 2024',
    group: 'G03',
    status: 'Completed',
    completionPercentage: 100,
    createdAt: '2024-01-10',
    updatedAt: '2024-11-01',
  },
  {
    id: 'lead-007',
    name: 'Rita',
    surname: 'Mansour',
    fatherName: 'Gabriel',
    motherName: 'Salwa',
    birthLocation: 'Aleppo, Syria',
    birthDate: '1997-12-08',
    gender: 'Female',
    address: 'Midan Quarter, Church Street 5',
    city: 'Aleppo',
    email: 'rita.mansour@leadership.sy',
    photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400',
    nationalId: '02084938201',
    mobileWhatsapp: '+963 944 777 888',

    education: {
      academicQualification: "Bachelor's Degree",
      fieldOfStudy: 'Architecture & Historical Restoration',
      academicYear: 'Class of 2021',
    },

    trainingCourses: [
      {
        id: 'tc-701',
        courseName: 'Urban Heritage Conservation Workshops',
        duration: '45 Hours',
        organizer: 'Aleppo Heritage Preservation Guild',
        year: '2023',
      },
    ],

    workExperiences: [
      {
        id: 'wx-701',
        jobTitle: 'Architectural Heritage Specialist',
        workplace: 'Old City Restoration Committee, Aleppo',
        jobDescription: 'Mapping damaged historical landmarks and coordinating community-led preservation efforts.',
        startDate: 'Nov 2021 - Present',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-701',
        title: 'Arts & Culture Youth Guild Coordinator',
        description: 'Organizing art exhibitions celebrating Syrian cultural resilience and youth creativity.',
        date: '2022 - Present',
      },
    ],

    leadershipQuote: 'Rebuilding our city begins with restoring the human spirit through beauty, history, and unity.',
    leadershipRoleModel: 'Bezalel the Master Craftsman',

    personalReflection: {
      whoAmI: 'A creative, resilient artist and architect committed to breathing life into historic communities.',
      currentAreaOfLeadership: 'Leading historical heritage mapping and youth cultural art guilds in Aleppo.',
      leadershipEvolution: 'Discovered that artistic expression and urban restoration are powerful catalysts for communal healing.',
      personalValuesTest: 'Beauty, Restoration, Community, Passion, Integrity.',
      discPersonalityDescription: 'High "I" (Influence) with "S" (Steadiness): Creative, expressive, warm, team-oriented.',
    },

    spiritualGrowth: {
      spiritualGifts: 'Creativity/Craftsmanship, Encouragement, and Exhortation.',
      spiritualMission: 'To reflect God\'s beauty and restoration in urban spaces and community arts.',
      christianLeaderStudied: 'Bezalel — Filled with the Spirit of God in wisdom and craftsmanship.',
    },

    strategicAspect: {
      targetAudience: 'Youth artists, local artisans, and urban preservation advocates in Old Aleppo.',
      practicalApplication: '1. Organized community historical restoration workshops.\n2. Curated youth art exhibitions highlighting hope and heritage.\n3. Mentored 25 young architects in community-centered design.',
      personalLeadershipVision: 'To restore historical identity and community pride through architectural preservation and youth artistic expression.',
      smartGoalsPdfName: 'Rita_Mansour_Restoration_Goals.pdf',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Heritage restoration mapping, community art direction, stakeholder advocacy.',
      acquiredSkillsDuringProgram: 'Architectural drafting, community organizing, creative direction, public engagement.',
      preExistingPersonalSkills: '3D modeling, hand sketching, architectural conservation analysis.',
      turningPoint: 'Unveiling the restored community courtyard in Old Aleppo after months of collaborative effort.',
      impactfulLeadershipSituations: 'Coordinating the Aleppo Heritage Preservation Exhibition.',
      bestMomentsDuringProgram: 'Creative workshop retreats with local artists and mentors.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'Aleppo Urban Heritage & Youth Art Guild — Initiative engaging youth in restoring historic alleyways and public art spaces.',
      roleInInitiative: 'Guild Coordinator & Lead Architect — Managed mapping, community workshops, and artist showcases.',
      personalImpactAdded: 'Mobilized over 60 young volunteers to restore 4 community public spaces in Old Aleppo.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Creative vision, passion for community heritage, inspiring artistic leadership.',
      areasForImprovement: 'Strengthening formal project budgeting and administrative scheduling.',
      adminRecommendations: 'Recommended for urban cultural preservation grants and youth arts leadership programs.',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Highly creative and deeply committed to community restoration. Excellent engagement with local youth. Overall score: 91/100.',
      trainersNotes: 'Passionate and imaginative leader who brings warm creative energy to every initiative.',
    },

    performanceMetrics: {
      attendanceRate: '96%',
      annualLeaves: '4 days',
      taskGrades: 'A (91% Average) — Consistently creative and high-quality submissions.',
    },

    fullName: 'Rita Mansour',
    cohort: 'Cohort 2024',
    group: 'G04',
    status: 'Approved',
    completionPercentage: 70,
    createdAt: '2024-04-02',
    updatedAt: '2024-11-15',
  },
  {
    id: 'lead-008',
    name: 'Antoine',
    surname: 'Touma',
    fatherName: 'Sami',
    motherName: 'Nayla',
    birthLocation: 'Homs, Syria',
    birthDate: '1998-05-18',
    gender: 'Male',
    address: 'Mahattat Quarter, Main Ave 19',
    city: 'Homs',
    email: 'antoine.touma@leadership.sy',
    photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=400',
    nationalId: '04082910394',
    mobileWhatsapp: '+963 933 444 555',

    education: {
      academicQualification: "Bachelor's Degree",
      fieldOfStudy: 'Banking, Finance & Economics',
      academicYear: 'Class of 2022',
    },

    trainingCourses: [
      {
        id: 'tc-801',
        courseName: 'Micro-Finance & Small Business Incubation',
        duration: '35 Hours',
        organizer: 'Homs Economic Development Hub',
        year: '2023',
      },
    ],

    workExperiences: [
      {
        id: 'wx-801',
        jobTitle: 'Financial Analyst & Micro-Grant Advisor',
        workplace: 'Syria Micro-Grant Initiative, Homs',
        jobDescription: 'Evaluating financial feasibility of small business grants for local entrepreneurs.',
        startDate: 'Aug 2022 - Present',
      },
    ],

    leadershipExperiences: [
      {
        id: 'lx-801',
        title: 'Young Entrepreneurs Forum Coordinator',
        description: 'Hosting financial literacy workshops for 80+ aspiring youth startup founders.',
        date: '2023 - Present',
      },
    ],

    leadershipQuote: 'Stewardship of financial resources is stewardship of hope and economic dignity.',
    leadershipRoleModel: 'Parable of the Talents Steward',

    personalReflection: {
      whoAmI: 'An analytical and resourceful financial thinker dedicated to economic empowerment of local families.',
      currentAreaOfLeadership: 'Advising small business grant recipients and leading youth financial literacy seminars.',
      leadershipEvolution: 'Learned that financial leadership is not just numbers; it\'s about creating opportunities for human dignity.',
      personalValuesTest: 'Stewardship, Integrity, Transparency, Analytical Rigor.',
      discPersonalityDescription: 'High "C" (Conscientiousness) with "D" (Dominance): Analytical, precise, goal-driven.',
    },

    spiritualGrowth: {
      spiritualGifts: 'Administration, Stewardship, Wisdom, and Giving.',
      spiritualMission: 'To empower families through ethical financial stewardship and sustainable micro-enterprise.',
      christianLeaderStudied: 'Joseph of Arimathea — Strategic stewardship and honorable boldness.',
    },

    strategicAspect: {
      targetAudience: 'Aspiring young entrepreneurs, small business owners, and micro-grant applicants in Homs.',
      practicalApplication: '1. Conducted 6 financial literacy workshops for local youth.\n2. Screened and evaluated 30 micro-business grant applications.\n3. Mentored 12 startup founders in business plan drafting.',
      personalLeadershipVision: 'To foster economic self-reliance across Syrian communities through ethical micro-finance and transparent financial mentorship.',
      smartGoalsPdfName: 'Antoine_Touma_Microfinance_Goals.pdf',
    },

    acquiredExperiences: {
      acquiredExperiences: 'Financial risk assessment, micro-grant auditing, small business incubation strategy.',
      acquiredSkillsDuringProgram: 'Financial modeling, risk analysis, business mentoring, proposal auditing.',
      preExistingPersonalSkills: 'Accounting, Excel modeling, economic analysis.',
      turningPoint: 'Seeing a local family-owned artisan bakery successfully relaunch following micro-grant funding.',
      impactfulLeadershipSituations: 'Directing the Young Entrepreneurs Financial Literacy Seminar in Homs.',
      bestMomentsDuringProgram: 'Interactive business case studies with cohort peers.',
    },

    teamPerformance: {
      initiativeNameAndDescription: 'Homs Youth Micro-Enterprise & Financial Literacy Program — Initiative supporting young entrepreneurs with micro-grants and financial coaching.',
      roleInInitiative: 'Financial Analyst & Forum Coordinator — Evaluated business plans, organized workshops, and monitored grant disbursements.',
      personalImpactAdded: 'Helped 15 youth-led small businesses establish sustainable accounting systems.',
    },

    personalLeadershipEvaluation: {
      strengths: 'Analytical rigor, transparent financial auditing, dedication to economic stewardship.',
      areasForImprovement: 'Enhancing public motivational speaking alongside quantitative presentation.',
      adminRecommendations: 'Promising candidate for financial governance roles and regional micro-investment committees.',
    },

    privateAdminNotes: {
      adminNotesAndEvaluation: 'Strong analytical skills and attention to detail. Reliable and ethical team player. Overall score: 90/100.',
      trainersNotes: 'Detail-oriented and thoughtful analyst who brings structure to complex financial discussions.',
    },

    performanceMetrics: {
      attendanceRate: '96%',
      annualLeaves: '3 days',
      taskGrades: 'A- (90% Average) — Thorough and well-researched project submissions.',
    },

    fullName: 'Antoine Touma',
    cohort: 'Cohort 2025',
    group: 'G02',
    status: 'Pending Approval',
    completionPercentage: 60,
    createdAt: '2024-06-01',
    updatedAt: '2024-10-18',
  }
];

export const INITIAL_PROFILES: LeaderProfile[] = RAW_PROFILES.map((p) => ({
  ...p,
  completionPercentage: calculateProfileCompleteness(p),
}));

