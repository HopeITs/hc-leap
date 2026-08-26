import { LeaderProfile } from '../types';
import { doesRoleHaveCompletionPercentage } from './roles';

export interface SectionCompletenessItem {
  id: string;
  order: number;
  label: string;
  labelEn: string;
  labelAr: string;
  weight: number; // percentage points (sum = 100)
  earned: number;
  isComplete: boolean;
  isClosed?: boolean;
  icon: string;
}

export function getProfileCompletenessBreakdown(profile: LeaderProfile): SectionCompletenessItem[] {
  if (!profile) return [];

  const p = profile as Record<string, any>;

  // 1. Personal Credentials (1%)
  const hasCredentials = Boolean(
    ((profile.photo && profile.photo.trim().length > 0) || (p.photoUrl && String(p.photoUrl).trim().length > 0)) &&
    profile.name &&
    profile.surname &&
    (profile.email || profile.mobileWhatsapp || profile.gender || profile.birthDate)
  );
  const earnedCredentials = hasCredentials ? 1 : (profile.name || profile.fullName ? 0.5 : 0);

  // 2. Philosophy & model (4%)
  const lp = p.leadershipPhilosophy;
  const hasQuote = Boolean(profile.leadershipQuote && profile.leadershipQuote.trim().length > 0);
  const hasModel = Boolean(profile.leadershipRoleModel && profile.leadershipRoleModel.trim().length > 0);
  const hasLp = Boolean(lp && (lp.philosophy || lp.model));
  let earnedPhilosophy = 0;
  if (hasQuote && hasModel) earnedPhilosophy = 4;
  else if (hasQuote || hasModel || hasLp) earnedPhilosophy = 2;

  // 3. Education (5%)
  const hasEdu = Boolean(
    (profile.education && (profile.education.academicQualification || profile.education.fieldOfStudy)) ||
    (p.educationList && p.educationList.length > 0)
  );
  const earnedEdu = hasEdu ? 5 : 0;

  // 4. Work experience (5%)
  const hasWork = Boolean(
    (profile.workExperiences && profile.workExperiences.length > 0) ||
    (p.workExperienceList && p.workExperienceList.length > 0)
  );
  const earnedWork = hasWork ? 5 : 0;

  // 5. Training and certs (5%)
  const hasTraining = Boolean(
    (profile.trainingCourses && profile.trainingCourses.length > 0) ||
    (p.trainingCertsList && p.trainingCertsList.length > 0)
  );
  const earnedTraining = hasTraining ? 5 : 0;

  // 6. Leadership roles (5%)
  const hasRoles = Boolean(
    (profile.leadershipExperiences && profile.leadershipExperiences.length > 0) ||
    (p.leadershipRolesList && p.leadershipRolesList.length > 0)
  );
  const earnedRoles = hasRoles ? 5 : 0;

  // 7. Personal Identity (15%)
  const pi = profile.personalIdentity || (profile.personalReflection as Record<string, any> | undefined);
  let earnedIdentity = 0;
  if (pi) {
    let fieldsCount = 0;
    if (pi.whoAmI && String(pi.whoAmI).trim().length > 0) fieldsCount++;
    if (pi.currentAreaOfLeadership && String(pi.currentAreaOfLeadership).trim().length > 0) fieldsCount++;
    if (pi.leadershipEvolution && String(pi.leadershipEvolution).trim().length > 0) fieldsCount++;
    if (pi.personalValuesTest && String(pi.personalValuesTest).trim().length > 0) fieldsCount++;
    if (pi.personalValuesCrossReferenced && String(pi.personalValuesCrossReferenced).trim().length > 0) fieldsCount++;
    if (pi.distinguishingTraits && String(pi.distinguishingTraits).trim().length > 0) fieldsCount++;

    if (fieldsCount >= 5) earnedIdentity = 15;
    else if (fieldsCount >= 3) earnedIdentity = 10;
    else if (fieldsCount >= 1) earnedIdentity = 5;
  }

  // 8. Spiritual growth (15%)
  const sg = profile.spiritualGrowth as Record<string, any> | undefined;
  let earnedSpiritual = 0;
  if (sg) {
    let count = 0;
    if (sg.spiritualGifts && String(sg.spiritualGifts).trim().length > 0) count++;
    if (sg.spiritualMission && String(sg.spiritualMission).trim().length > 0) count++;
    if (sg.christianLeaderStudied && String(sg.christianLeaderStudied).trim().length > 0) count++;
    if (sg.spiritualGrowthMapUrl || sg.spiritualGrowthMapName || sg.missionStatement) count++;

    if (count >= 3) earnedSpiritual = 15;
    else if (count >= 2) earnedSpiritual = 10;
    else if (count >= 1) earnedSpiritual = 5;
  }

  // 9. Team performance (15%)
  const tp = profile.teamPerformance;
  let earnedTeam = 0;
  if (tp) {
    let count = 0;
    if (tp.initiativeNameAndDescription && String(tp.initiativeNameAndDescription).trim().length > 0) count++;
    if (tp.roleInInitiative && String(tp.roleInInitiative).trim().length > 0) count++;
    if (tp.personalImpactAdded && String(tp.personalImpactAdded).trim().length > 0) count++;

    if (count >= 3) earnedTeam = 15;
    else if (count >= 2) earnedTeam = 10;
    else if (count >= 1) earnedTeam = 5;
  }

  // 10. The strategic aspect (15%)
  const sa = profile.strategicAspect;
  let earnedStrategic = 0;
  if (sa) {
    let count = 0;
    if (sa.targetAudience && String(sa.targetAudience).trim().length > 0) count++;
    if (sa.practicalApplication && String(sa.practicalApplication).trim().length > 0) count++;
    if (sa.personalLeadershipVision && String(sa.personalLeadershipVision).trim().length > 0) count++;
    if (sa.smartGoalsPdfName || sa.smartGoalsPdfUrl) count++;

    if (count >= 3) earnedStrategic = 15;
    else if (count >= 2) earnedStrategic = 10;
    else if (count >= 1) earnedStrategic = 5;
  }

  // 11. Acquired experiences (10%)
  const ae = profile.acquiredExperiences;
  let earnedAcquired = 0;
  if (ae) {
    let count = 0;
    if (ae.acquiredExperiences && String(ae.acquiredExperiences).trim().length > 0) count++;
    if (ae.acquiredSkillsDuringProgram && String(ae.acquiredSkillsDuringProgram).trim().length > 0) count++;
    if (ae.preExistingPersonalSkills && String(ae.preExistingPersonalSkills).trim().length > 0) count++;
    if (ae.turningPoint && String(ae.turningPoint).trim().length > 0) count++;
    if (ae.impactfulLeadershipSituations && String(ae.impactfulLeadershipSituations).trim().length > 0) count++;
    if (ae.bestMomentsDuringProgram && String(ae.bestMomentsDuringProgram).trim().length > 0) count++;

    if (count >= 4) earnedAcquired = 10;
    else if (count >= 2) earnedAcquired = 6;
    else if (count >= 1) earnedAcquired = 3;
  }

  // 12. Personal reflection (closed) (5%)
  const pr = profile.personalReflection as Record<string, any> | undefined;
  const cpr = profile.closedPersonalReflection;
  const hasClosedReflection = Boolean(
    (pr && (pr.personalReflectionNotes || pr.reflectionClosed || pr.whoAmI || pr.leadershipEvolution)) ||
    (cpr && cpr.reflectionNotes)
  );
  const earnedReflection = hasClosedReflection ? 5 : 0;

  return [
    {
      id: 'credentials',
      order: 1,
      label: 'Personal Credentials',
      labelEn: '1. Personal Credentials',
      labelAr: '١. البيانات الشخصية',
      weight: 1,
      earned: earnedCredentials,
      isComplete: earnedCredentials >= 1,
      icon: 'account_circle',
    },
    {
      id: 'philosophy',
      order: 2,
      label: 'Philosophy & Model',
      labelEn: '2. Philosophy & Model',
      labelAr: '٢. الفلسفة والقدوة القيادية',
      weight: 4,
      earned: earnedPhilosophy,
      isComplete: earnedPhilosophy >= 4,
      icon: 'format_quote',
    },
    {
      id: 'education',
      order: 3,
      label: 'Education',
      labelEn: '3. Educational Background',
      labelAr: '٣. المؤهل العلمي',
      weight: 5,
      earned: earnedEdu,
      isComplete: earnedEdu >= 5,
      icon: 'school',
    },
    {
      id: 'work',
      order: 4,
      label: 'Work Experience',
      labelEn: '4. Work Experience',
      labelAr: '٤. الخبرات المهنية',
      weight: 5,
      earned: earnedWork,
      isComplete: earnedWork >= 5,
      icon: 'work',
    },
    {
      id: 'training',
      order: 5,
      label: 'Training and Certs',
      labelEn: '5. Training & Certs',
      labelAr: '٥. التدريب والشهادات',
      weight: 5,
      earned: earnedTraining,
      isComplete: earnedTraining >= 5,
      icon: 'workspace_premium',
    },
    {
      id: 'leadership',
      order: 6,
      label: 'Leadership Roles',
      labelEn: '6. Leadership Roles',
      labelAr: '٦. الأدوار القيادية',
      weight: 5,
      earned: earnedRoles,
      isComplete: earnedRoles >= 5,
      icon: 'groups',
    },
    {
      id: 'identity',
      order: 7,
      label: 'Personal Identity',
      labelEn: '7. Personal Identity',
      labelAr: '٧. الهوية الشخصية',
      weight: 15,
      earned: earnedIdentity,
      isComplete: earnedIdentity >= 15,
      icon: 'badge',
    },
    {
      id: 'spiritual',
      order: 8,
      label: 'Spiritual Growth',
      labelEn: '8. Spiritual Growth',
      labelAr: '٨. النمو والتنشئة الروحية',
      weight: 15,
      earned: earnedSpiritual,
      isComplete: earnedSpiritual >= 15,
      icon: 'auto_awesome',
    },
    {
      id: 'team',
      order: 9,
      label: 'Team Performance',
      labelEn: '9. Team Performance',
      labelAr: '٩. أداء الفريق والمبادرة',
      weight: 15,
      earned: earnedTeam,
      isComplete: earnedTeam >= 15,
      icon: 'diversity_3',
    },
    {
      id: 'strategic',
      order: 10,
      label: 'The Strategic Aspect',
      labelEn: '10. The Strategic Aspect',
      labelAr: '١٠. الجانب الاستراتيجي والرؤية',
      weight: 15,
      earned: earnedStrategic,
      isComplete: earnedStrategic >= 15,
      icon: 'ads_click',
    },
    {
      id: 'acquired',
      order: 11,
      label: 'Acquired Experiences',
      labelEn: '11. Acquired Experiences',
      labelAr: '١١. الخبرات والمهارات المكتسبة',
      weight: 10,
      earned: earnedAcquired,
      isComplete: earnedAcquired >= 10,
      icon: 'stars',
    },
    {
      id: 'reflection',
      order: 12,
      label: 'Personal Reflection (closed)',
      labelEn: '12. Personal Reflection (closed)',
      labelAr: '١٢. التأمل الشخصي (مغلق)',
      weight: 5,
      earned: earnedReflection,
      isComplete: earnedReflection >= 5,
      isClosed: true,
      icon: 'psychology',
    },
  ];
}

export function calculateProfileCompleteness(profile: LeaderProfile): number {
  if (!profile) return 0;
  if (profile.role && !doesRoleHaveCompletionPercentage(profile.role)) {
    return 0;
  }
  const breakdown = getProfileCompletenessBreakdown(profile);
  const totalEarned = breakdown.reduce((sum, item) => sum + item.earned, 0);
  return Math.min(100, Math.max(0, Math.round(totalEarned)));
}
