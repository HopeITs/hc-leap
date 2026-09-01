export type CityOption = string;
export type GenderOption = 'Male' | 'Female';
export type ProfileStatus = 'Pending Approval' | 'Approved' | 'Rejected' | 'Draft' | 'Completed';

export interface EducationInfo {
  academicQualification?: string; // Academic Qualification (or Degree)
  fieldOfStudy?: string;          // Field of Study / Major
  academicYear?: string;          // Academic Year (or Year of Study)
  university?: string;            // University / Institution
}

export interface TrainingCourse {
  id: string;
  courseName: string;             // Course Name
  duration: string;               // Duration
  organizer: string;              // Organizing Entity (or Organizer)
  year: string;                   // Year
}

export interface WorkExperience {
  id: string;
  jobTitle: string;               // Job Title
  workplace: string;              // Workplace (or Location)
  jobDescription: string;         // Job Description
  startDate: string;              // Start Date / Period
}

export interface LeadershipExperienceItem {
  id: string;
  title: string;                  // Experience in Leadership
  description: string;            // Experience Description
  date: string;                   // Experience Date
}

export interface LeaderOfTheMonthBadge {
  id: string;
  city: CityOption;
  monthYear: string;   // e.g. "August 2026"
  isCurrent: boolean;  // True if currently active Leader of the Month
  citation?: string;   // Optional reason/citation
}

export interface StrategicAspect {
  targetAudience?: string;           // Target Audience for the Spiritual Mission: The group I seek to serve through my spiritual mission.
  practicalApplication?: string;     // Practical Application: The steps I have taken to apply my spiritual mission in reality so far.
  personalLeadershipVision?: string; // Personal Leadership Vision: The impact I desire to achieve through my leadership and service.
  strategicVision?: string;          // Alias for personalLeadershipVision
  smartGoalsPdfName?: string;        // Name of attached Personal SMART Goals PDF
  smartGoalsPdfUrl?: string;         // Base64/URL data of attached Personal SMART Goals PDF
}

export interface AcquiredExperiences {
  acquiredExperiences?: string;           // Focuses on current and future potential.
  acquiredSkillsDuringProgram?: string;   // Personal skills acquired during the program.
  preExistingPersonalSkills?: string;     // Pre-existing personal skills.
  turningPoint?: string;                  // A personal turning point during the program.
  impactfulLeadershipSituations?: string; // A leadership situation where I made an impact.
  bestMomentsDuringProgram?: string;      // Favorite moments during my time in the program.
}

export type UserRole =
  | 'master_admin'  // Master System Administrator (Program Manager) - Full access
  | 'system_admin'  // System Administrator (Center Manager) - Full access for specific centers/cities
  | 'leader'        // User (Trainee – Leader) - Modification and addition to own profile
  | 'trainer'       // Trainers and Companions - View all leaders profiles to track progress + dedicated trainer notes
  | 'volunteer'     // Organization Volunteers - Highly restricted view / read-only mode for specific accounts
  | 'guest'         // Guest - Read only with permission
  | 'admin';        // Legacy alias for master_admin

export interface PersonalLeadershipEvaluation {
  strengths?: string;               // My key strengths that help me in leadership and making an impact.
  areasForImprovement?: string;     // Aspects that need improvement and development.
  adminRecommendations?: string;     // These recommendations are provided by the administration for the purpose of development and improvement.
}

export interface PrivateAdminNotes {
  adminNotesAndEvaluation?: string; // Exclusively for management, completely hidden from the leader and trainers.
  trainersNotes?: string;           // For management and trainers only, completely hidden from the leader.
}

export interface PerformanceMetrics {
  attendanceRate?: string; // Attendance rate % (e.g., "96%")
  annualLeaves?: string;   // Annual leaves (e.g., "4 days")
  taskGrades?: string;     // Task grades (e.g., "A+ / 95%")
}

export interface TeamPerformance {
  initiativeNameAndDescription?: string; // The Initiative I am Working On
  roleInInitiative?: string;              // My Role in this Initiative
  personalImpactAdded?: string;          // What this Initiative Added to Me Personally
}

export interface PersonalIdentity {
  whoAmI?: string;                         // My definition of myself and the core traits I possess
  currentAreaOfLeadership?: string;        // The current leadership or service roles and responsibilities I hold
  leadershipEvolution?: string;            // How did I view leadership previously? And how has my understanding evolved...
  personalValuesTest?: string;             // My personal values according to the test results
  personalValuesCrossReferenced?: string;  // My personal values after cross-referencing them with the test results
  distinguishingTraits?: string;           // The leadership traits I discovered during the training
}

export interface LeaderProfile {
  revision?: number;
  id: string;
  name: string;
  surname: string;
  fatherName: string;
  motherName: string;
  birthLocation: string;
  birthDate: string; // YYYY-MM-DD format for calendar input
  gender: GenderOption;
  address: string;
  city: CityOption;
  email: string;
  photo: string;
  nationalId: string;
  mobileWhatsapp: string;
  executiveBiography?: string; // Executive Biography / Summary

  // New Profile Sections in Requested Order:
  // 1. Personal Credentials (1%) - Handled by above root fields
  // 2. Philosophy & Model (4%)
  leadershipQuote?: string;      // A verse or quote that guides my leadership journey
  leadershipRoleModel?: string;  // A leadership role model I look up to
  leadershipPhilosophy?: {
    philosophy?: string;
    model?: string;
    coreValues?: string;
    definitionOfLeadership?: string;
  };

  // 3. Education (5%)
  education?: EducationInfo;

  // 4. Work Experience (5%)
  workExperiences?: WorkExperience[];
  workExperience?: WorkExperience[]; // Alias for workExperiences

  // 5. Training and Certs (5%)
  trainingCourses?: TrainingCourse[];

  // 6. Leadership Roles (5%)
  leadershipExperiences?: LeadershipExperienceItem[];

  // 7. Personal Identity (15%)
  personalIdentity?: PersonalIdentity;

  // Personal Reflection & Personality Section (holds reflection fields and assessments)
  personalReflection?: {
    whoAmI?: string;                         // My definition of myself and the core traits I possess
    currentAreaOfLeadership?: string;        // The current leadership or service roles and responsibilities I hold
    leadershipEvolution?: string;            // How did I view leadership previously? And how has my understanding evolved...
    personalValuesTest?: string;             // My personal values according to the test results
    personalValuesCrossReferenced?: string;  // My personal values after cross-referencing them with the test results
    distinguishingTraits?: string;           // The leadership traits I discovered during the training
    personalReflectionNotes?: string;        // Closed personal reflection notes / self-reflection (5%)
    discPersonalityDescription?: string;     // A brief description of the leader's personality based on the test
    discPersonalityAnalysis?: string;        // My personal analysis of my personality type
    crystalTestPdfName?: string;             // Name of attached Crystal test PDF file
    crystalTestPdfUrl?: string;              // Base64/URL data of attached Crystal test PDF
    keyLeadershipStrengths?: string;
  };

  // 8. Spiritual Growth (15%)
  spiritualGrowth?: {
    spiritualGifts?: string;              // The gifts I believe God has granted me to serve others and build the church and community
    spiritualMission?: string;            // The spiritual mission I was able to define after completing the SHAPE training
    christianLeaderStudied?: string;      // The name of the figure I studied and what they added to me (my perspective/life)
    spiritualGrowthMapUrl?: string;       // Image URL or base64 illustrating the steps of growth in spiritual aspect
    spiritualGrowthMapName?: string;      // Name of attached growth map image
    missionStatement?: string;
    coreValues?: string;
  };

  // 9. Team Performance (15%)
  teamPerformance?: TeamPerformance;

  // 10. The Strategic Aspect (15%)
  strategicAspect?: StrategicAspect;

  // 11. Acquired Experiences (10%)
  acquiredExperiences?: AcquiredExperiences;

  // 12. Personal Reflection (closed) (5%) - Also available as dedicated closed section
  closedPersonalReflection?: {
    reflectionNotes?: string;
    mentorNotes?: string;
    dateRecorded?: string;
  };

  // 13. Self-Discovery & Assessments - Included in personalReflection (DISC & Crystal) or dedicated
  assessments?: {
    discDescription?: string;
    discAnalysis?: string;
    crystalPdfName?: string;
    crystalPdfUrl?: string;
  };

  // 14. Attendance & Performance (closed)
  performanceMetrics?: PerformanceMetrics;

  // 15. Personal Leadership Evaluation (closed)
  personalLeadershipEvaluation?: PersonalLeadershipEvaluation;

  // 16. Private Admin Notes (closed)
  privateAdminNotes?: PrivateAdminNotes;

  // Leader of the Month badges (current & past)
  leaderOfTheMonthBadges?: LeaderOfTheMonthBadge[];
  isCurrentLeaderOfTheMonth?: boolean;

  // Metadata
  fullName: string;
  role?: UserRole;
  assignedCenter?: CityOption;
  churchOrMinistry?: string;
  assignedMinistry?: string;
  assignedProfileIds?: string[];
  cohort?: string;
  group?: string;
  status: ProfileStatus;
  completionPercentage: number;
  createdAt: string;
  updatedAt: string;
}

export type ViewTab = 'home' | 'leaders' | 'lobby' | 'register' | 'wizard' | 'profile-view' | 'admin' | 'about' | 'leaders-lobby' | 'resources' | 'calendar';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time?: string;
  timeZone?: string; // IANA identifier; older program events use Asia/Damascus.
  category: 'Initiative Launch' | 'Training Session' | 'Spiritual Retreat' | 'Community Outreach' | 'Workshop' | 'Youth Seminar' | 'Leadership Forum' | 'Evaluation';
  city: CityOption | 'All Cities' | 'Online';
  location: string;
  organizerName: string;
  organizerProfileId?: string;
  initiativeId?: string;
  initiativeTitle?: string;
  status: 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';
  targetAudience?: string;
  rsvps?: string[]; // Array of names or profile IDs
}

export interface InitiativeItem {
  id: string;
  title: string;
  description: string;
  city: CityOption | 'All Cities';
  leadName: string;
  leadProfileId?: string;
  category: string;
  startDate: string;
  targetCompletionDate: string;
  status: 'Active' | 'Planning' | 'Completed' | 'On Hold';
  progressPercentage: number;
  keyObjectives: string[];
  upcomingMilestones: { title: string; date: string; completed: boolean }[];
}

export interface SitePillar {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface AboutUsDetails {
  heroTitle: string;
  heroSubtitle: string;
  programBriefTitle: string;
  programBriefText: string;
  growthTitle: string;
  growthText: string;
  philosophyQuote: string;
  platformTitle: string;
  platformText: string;
  objectiveTitle: string;
  objectiveText: string;
  pillars: SitePillar[];
}

export interface ContactUsDetails {
  title: string;
  subtitle: string;
  description: string;
  email: string;
  phoneWhatsapp: string;
  address: string;
  workingHours: string;
  chcWebsiteUrl: string;
  leapPublicUrl: string;
}

export interface HomePhoto {
  id: string;
  url: string;
  title?: string;
  caption?: string;
}

export interface LeaderOfTheMonthSelection {
  id: string;
  profileId: string;
  leaderName: string;
  city: CityOption;
  monthYear: string; // e.g., "August 2026"
  isCurrent: boolean;
  citation?: string;
}

export type AvatarStyle = 'minimal-silhouette' | 'slate-minimal' | 'modern-soft' | 'classic-outline' | 'abstract-geometric';

export interface SiteSettings {
  videoUrl: string;
  homeWelcomeTitle?: string;
  homeWelcomeSubtitle?: string;
  homeWelcomeMessage?: string;
  homeWelcomeTitleAr?: string;
  homeWelcomeSubtitleAr?: string;
  homeWelcomeMessageAr?: string;
  homePhotos?: HomePhoto[];
  currentLeadersOfTheMonth?: Record<CityOption, string>; // city -> profileId
  leaderOfTheMonthHistory?: LeaderOfTheMonthSelection[];
  aboutUs: AboutUsDetails;
  contactUs?: ContactUsDetails;
  defaultAvatarStyle?: AvatarStyle;
  leadershipGroups?: string[];
  quotes?: Array<{id:string;quote:string;quoteAr?:string;author:string;authorAr?:string;category:string;categoryAr?:string;isBiblical?:boolean}>;
}

export type VisitDuration = '1_day' | '3_days' | '1_week' | '1_month' | 'permanent';

export type VisitPassStatus = 'pending' | 'approved' | 'rejected' | 'expired' | 'revoked';

export interface ProfileVisitPass {
  id: string;
  targetProfileId: string;
  targetLeaderName?: string;
  requesterId: string;
  requesterName: string;
  requesterRole: UserRole;
  requesterEmail?: string;
  requesterPhoto?: string;
  type: 'request' | 'invitation'; // 'request' = requested by visitor, 'invitation' = invited by target leader
  status: VisitPassStatus;
  requestedAt: string;
  approvedAt?: string;
  expiresAt?: string; // ISO timestamp or undefined if permanent
  duration?: VisitDuration;
  message?: string;
}

