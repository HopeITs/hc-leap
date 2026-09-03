import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { LeaderProfile, UserRole, SiteSettings, LeaderOfTheMonthBadge } from '../types';
import { getProfileUrl } from '../utils/slug';
import { calculateProfileCompleteness } from '../utils/completeness';
import { compressImage } from '../utils/imageCompressor';
import { LeaderBadgeIcon } from './LeaderBadgeIcon';
import { LeaderAvatar } from './GhostAvatar';
import { PrintPreviewModal } from './PrintPreviewModal';
import { useLanguage } from '../context/LanguageContext';
import {
  getRoleDefinition,
  isAnyAdmin,
  canRoleSeeAdminNotes,
  canRoleSeeTrainerNotes,
  doesRoleHaveCompletionPercentage,
  canRoleApproveAccounts,
} from '../utils/roles';
import {
  CredentialsDisplaySection,
  PhilosophyDisplaySection,
  EducationDisplaySection,
  WorkDisplaySection,
  TrainingDisplaySection,
  LeadershipRolesDisplaySection,
  PersonalIdentityDisplaySection,
  SpiritualGrowthDisplaySection,
  TeamPerformanceDisplaySection,
  StrategicAspectDisplaySection,
  AcquiredExperiencesDisplaySection,
  PersonalReflectionDisplaySection,
  AssessmentsDisplaySection,
  AttendancePerformanceDisplaySection,
  LeadershipEvaluationDisplaySection,
  PrivateAdminNotesDisplaySection,
} from './ProfileDisplaySections';
import { ProfileVisitPass, VisitDuration } from '../types';
import { canUserVisitProfile, getVisitPassForUser, formatRemainingTime } from '../utils/visitPermissions';
import { getExecutiveBiography } from '../utils/executiveBiography';
import { copyToClipboard } from '../utils/clipboard';
import { VisitAccessGate } from './VisitAccessGate';
import { InviteVisitModal } from './InviteVisitModal';
import { normalizeGroupName } from '../utils/groupUtils';

interface ProfileDisplayProps {
  profile: LeaderProfile;
  allProfiles?: LeaderProfile[];
  siteSettings?: SiteSettings;
  onSelectProfile?: (id: string) => void;
  onEditProfile: () => void;
  onBackToLobby: () => void;
  onApproveProfile?: (id: string) => void;
  isAdmin?: boolean;
  userRole?: UserRole;
  loggedInUserId?: string;
  isOwner?: boolean;
  visitPasses?: ProfileVisitPass[];
  onRequestVisit?: (targetProfileId: string, message: string) => void;
  onSendInvitation?: (recipientProfileId: string, duration: VisitDuration, message: string) => void;
  onApproveVisitRequest?: (passId: string, duration?: VisitDuration) => void;
  onRejectVisitRequest?: (passId: string) => void;
  onRevokeVisitPass?: (passId: string) => void;
  onOpenVisitHub?: () => void;
}

export const ProfileDisplay: React.FC<ProfileDisplayProps> = ({
  profile,
  allProfiles,
  siteSettings,
  onSelectProfile,
  onEditProfile,
  onBackToLobby,
  onApproveProfile,
  isAdmin = false,
  userRole,
  loggedInUserId,
  isOwner,
  visitPasses = [],
  onRequestVisit,
  onSendInvitation,
  onApproveVisitRequest,
  onRejectVisitRequest,
  onRevokeVisitPass,
  onOpenVisitHub,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [copied, setCopied] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<string>('all');

  const effectiveRole: UserRole = userRole || (isAdmin ? 'master_admin' : 'leader');
  const roleDef = getRoleDefinition(effectiveRole);
  const targetProfileRoleDef = profile.role ? getRoleDefinition(profile.role) : undefined;
  const canSeeAdminNotes = canRoleSeeAdminNotes(effectiveRole) || isAdmin;
  const canSeeTrainerNotes = canRoleSeeTrainerNotes(effectiveRole) || isAdmin;
  const isProfileOwner = isOwner !== undefined ? isOwner : (loggedInUserId ? loggedInUserId === profile.id : false);
  const isSystemAdmin = isAnyAdmin(effectiveRole) || isAdmin;
  const canSeePrivateSections = isSystemAdmin || isProfileOwner;
  const canEdit = isSystemAdmin || isProfileOwner;
  const canSeePerformanceMetrics = isSystemAdmin || isProfileOwner || effectiveRole === 'trainer';
  const showCompletionBadge = doesRoleHaveCompletionPercentage(profile.role || 'leader');

  // Visit Permissions: Admins, Trainers & Volunteers have direct access. Leaders & Guests need an approved pass.
  const hasVisitAccess = canUserVisitProfile(effectiveRole, loggedInUserId, profile.id, visitPasses);
  const activePass = getVisitPassForUser(loggedInUserId, profile.id, visitPasses);
  // Who reaches a profile without a pass. Volunteers were listed here and are not: the
  // server grants them no more than any other peer, so they hold passes like everyone
  // else and should see the active-pass banner when they do.
  const isDirectVisitor = isAnyAdmin(effectiveRole) || effectiveRole === 'trainer';
  const isVisitingWithPass = !isProfileOwner && !isDirectVisitor && activePass?.status === 'approved';

  // Count pending visit requests for this profile owner
  const pendingVisitRequestsCount = visitPasses.filter(
    (p) => p.targetProfileId === profile.id && p.type === 'request' && p.status === 'pending'
  ).length;

  // Determine if this leader is currently designated as Leader of the Month
  const isCurrentLeaderOfTheMonth = useMemo(() => {
    if (profile.isCurrentLeaderOfTheMonth) return true;
    if (profile.leaderOfTheMonthBadges?.some((b) => b.isCurrent)) return true;
    if (siteSettings?.currentLeadersOfTheMonth?.[profile.id]) return true;
    if (siteSettings?.leaderOfTheMonthHistory?.some((h) => h.profileId === profile.id && h.isCurrent)) return true;
    return false;
  }, [profile, siteSettings]);

  const activeBadgeMonth = useMemo(() => {
    const currentBadge = profile.leaderOfTheMonthBadges?.find((b) => b.isCurrent);
    if (currentBadge?.monthYear) return currentBadge.monthYear;

    const currentHistory = siteSettings?.leaderOfTheMonthHistory?.find((h) => h.profileId === profile.id && h.isCurrent);
    if (currentHistory?.monthYear) return currentHistory.monthYear;

    return 'August 2026';
  }, [profile, siteSettings]);

  const allLeaderBadges = useMemo(() => {
    // Only display one active/designated badge on the profile card
    if (isCurrentLeaderOfTheMonth) {
      return [{
        id: `lotm-curr-${profile.id}`,
        city: profile.city || 'Syria',
        monthYear: activeBadgeMonth,
        isCurrent: true,
        citation: 'Designated Leader of the Month',
      }];
    }

    if (profile.leaderOfTheMonthBadges && profile.leaderOfTheMonthBadges.length > 0) {
      return [profile.leaderOfTheMonthBadges[0]];
    }

    const historyBadge = siteSettings?.leaderOfTheMonthHistory?.find((h) => h.profileId === profile.id);
    if (historyBadge) {
      return [{
        id: historyBadge.id,
        city: historyBadge.city,
        monthYear: historyBadge.monthYear,
        isCurrent: historyBadge.isCurrent,
        citation: historyBadge.citation,
      }];
    }

    return [];
  }, [profile, siteSettings, isCurrentLeaderOfTheMonth, activeBadgeMonth]);

  // Compute other suggested leader profiles with match scoring
  const profilesPool = useMemo(() => {
    // Suggestions must come from the server-authorized directory, including an empty result.
    return allProfiles ?? [];
  }, [allProfiles]);

  const suggestedLeaders = useMemo(() => {
    const others = profilesPool.filter((p) => p.id !== profile.id);
    if (others.length === 0) return [];

    const STOP_WORDS = new Set(['and', 'the', 'for', 'with', 'that', 'this', 'from', 'your', 'have', 'more', 'about', 'team', 'work', 'some', 'into', 'their']);

    const extractKeywords = (str?: string): Set<string> => {
      if (!str) return new Set();
      const words = str
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 3 && !STOP_WORDS.has(w));
      return new Set(words);
    };

    // Keywords for current profile
    const profileKeywords = extractKeywords(
      [
        profile.education?.fieldOfStudy,
        profile.education?.academicQualification,
        profile.spiritualGrowth?.spiritualGifts,
        profile.acquiredExperiences?.preExistingPersonalSkills,
        profile.acquiredExperiences?.acquiredSkillsDuringProgram,
        profile.personalReflection?.currentAreaOfLeadership,
        profile.personalReflection?.personalValuesTest,
        profile.strategicAspect?.targetAudience,
      ]
        .filter(Boolean)
        .join(' ')
    );

    const scored = others.map((candidate) => {
      let score = 0;
      const reasons: string[] = [];

      // 1. Same Group
      if (
        candidate.group &&
        profile.group &&
        candidate.group.trim().toLowerCase() === profile.group.trim().toLowerCase()
      ) {
        score += 35;
        reasons.push(`Group ${candidate.group}`);
      }

      // 2. Same City
      if (
        candidate.city &&
        profile.city &&
        candidate.city.trim().toLowerCase() === profile.city.trim().toLowerCase()
      ) {
        score += 25;
        reasons.push(`City: ${candidate.city}`);
      }

      // 3. Same Field of Study / Education
      const pField = (profile.education?.fieldOfStudy || profile.education?.academicQualification || '').trim().toLowerCase();
      const cField = (candidate.education?.fieldOfStudy || candidate.education?.academicQualification || '').trim().toLowerCase();
      if (pField && cField && (pField.includes(cField) || cField.includes(pField) || pField === cField)) {
        score += 20;
        reasons.push(`Field: ${candidate.education?.fieldOfStudy || candidate.education?.academicQualification}`);
      }

      // 4. Shared Interests / Skills / Gifts / Values
      const candidateKeywords = extractKeywords(
        [
          candidate.education?.fieldOfStudy,
          candidate.education?.academicQualification,
          candidate.spiritualGrowth?.spiritualGifts,
          candidate.acquiredExperiences?.preExistingPersonalSkills,
          candidate.acquiredExperiences?.acquiredSkillsDuringProgram,
          candidate.personalReflection?.currentAreaOfLeadership,
          candidate.personalReflection?.personalValuesTest,
          candidate.strategicAspect?.targetAudience,
        ]
          .filter(Boolean)
          .join(' ')
      );

      let sharedCount = 0;
      profileKeywords.forEach((word) => {
        if (candidateKeywords.has(word)) sharedCount++;
      });

      if (sharedCount > 0) {
        score += Math.min(20, sharedCount * 5);
        if (!reasons.some((r) => r.startsWith('Field'))) {
          reasons.push('Shared Interests/Gifts');
        }
      }

      // 5. Same Cohort
      if (
        candidate.cohort &&
        profile.cohort &&
        candidate.cohort.trim().toLowerCase() === profile.cohort.trim().toLowerCase()
      ) {
        score += 5;
        if (reasons.length < 2) {
          reasons.push(`Cohort ${candidate.cohort}`);
        }
      }

      if (reasons.length === 0) {
        reasons.push('Leader Member');
      }

      return { leader: candidate, score, reasons };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 5);
  }, [profilesPool, profile]);

  // Compute Executive Biography synthesis from all profile sections
  const generatedBiography = useMemo(() => {
    return getExecutiveBiography(profile, isAr ? 'ar' : 'en');
  }, [profile, isAr]);

  const SECTIONS = useMemo(() => [
    { id: 'all', label: isAr ? 'عرض الملف الكامل' : 'Full Overview', percentage: null, icon: 'article' },
    { id: 'credentials', label: isAr ? '١. البيانات الشخصية' : '1. Personal Credentials', percentage: '1%', icon: 'account_circle' },
    { id: 'philosophy', label: isAr ? '٢. الفلسفة والقدوة' : '2. Philosophy & Model', percentage: '4%', icon: 'format_quote' },
    { id: 'education', label: isAr ? '٣. المؤهل العلمي' : '3. Education', percentage: '5%', icon: 'school' },
    { id: 'work', label: isAr ? '٤. الخبرات المهنية' : '4. Work Experience', percentage: '5%', icon: 'work' },
    { id: 'training', label: isAr ? '٥. التدريب والشهادات' : '5. Training and Certs', percentage: '5%', icon: 'workspace_premium' },
    { id: 'leadership', label: isAr ? '٦. الأدوار القيادية' : '6. Leadership Roles', percentage: '5%', icon: 'groups' },
    { id: 'identity', label: isAr ? '٧. الهوية الشخصية' : '7. Personal Identity', percentage: '15%', icon: 'badge' },
    { id: 'spiritual', label: isAr ? '٨. النمو الروحي' : '8. Spiritual Growth', percentage: '15%', icon: 'auto_awesome' },
    { id: 'team', label: isAr ? '٩. أداء الفريق' : '9. Team Performance', percentage: '15%', icon: 'diversity_3' },
    { id: 'strategic', label: isAr ? '١٠. الجانب الاستراتيجي' : '10. The Strategic Aspect', percentage: '15%', icon: 'ads_click' },
    { id: 'acquired', label: isAr ? '١١. الخبرات المكتسبة' : '11. Acquired Experiences', percentage: '10%', icon: 'stars' },
    ...(canSeePrivateSections ? [{ id: 'reflection', label: isAr ? '١٢. التأمل الشخصي (مغلق)' : '12. Personal Reflection (closed)', percentage: '5%', isPrivate: true, icon: 'psychology' }] : []),
    { id: 'assessments', label: isAr ? '١٣. اكتشاف الذات والتقييمات' : '13. Self-Discovery & Assessments', percentage: null, icon: 'analytics' },
    ...(canSeePerformanceMetrics ? [{ id: 'performance', label: isAr ? '١٤. الحضور والأداء (مغلق)' : '14. Attendance & Performance (closed)', percentage: null, icon: 'fact_check', isPrivate: true }] : []),
    ...(canSeePrivateSections ? [{ id: 'evaluation', label: isAr ? '١٥. التقييم القيادي الشخصي (مغلق)' : '15. Personal Leadership Evaluation (closed)', percentage: null, icon: 'verified_user', isPrivate: true }] : []),
    ...(canSeeTrainerNotes ? [{ id: 'admin-notes', label: isAr ? '١٦. ملاحظات الإدارة السرية (مغلق)' : '16. Private Admin Notes (closed)', percentage: null, icon: 'lock_person', isPrivate: true }] : []),
  ], [isAr, canSeePrivateSections, canSeePerformanceMetrics, canSeeTrainerNotes]);

  // Reset active tab if current tab is restricted
  useEffect(() => {
    const isTabValid = SECTIONS.some((s) => s.id === activeTab);
    if (!isTabValid) {
      setActiveTab('all');
    }
  }, [SECTIONS, activeTab]);

  const handlePrint = () => {
    setIsPrintModalOpen(true);
  };

  const shareableUrl = getProfileUrl(profile);

  const handleCopyLink = async () => {
    try {
      const ok = await copyToClipboard(shareableUrl);
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Gracefully ignore clipboard failures
    }
  };

  const completenessPercentage = calculateProfileCompleteness(profile);

  // If visitor does not have visit permission, display the Visit Access Gate screen
  if (!hasVisitAccess) {
    const loggedInProfile = allProfiles?.find((p) => p.id === loggedInUserId) || null;
    return (
      <VisitAccessGate
        targetProfile={profile}
        loggedInProfile={loggedInProfile}
        userRole={effectiveRole}
        pendingPass={activePass}
        onRequestVisit={(targetId, msg) => {
          if (onRequestVisit) onRequestVisit(targetId, msg);
        }}
        onBackToLobby={onBackToLobby}
      />
    );
  }

  const name = profile.name || profile.fullName?.split(' ')[0] || '';
  const surname = profile.surname || profile.fullName?.split(' ').slice(1).join(' ') || '';
  const fullName = profile.fullName || `${name} ${surname}`.trim();

  return (
    <div className="w-full bg-[#F4FAFC] text-[#073D55] min-h-screen pb-20 animate-fade-in font-['Be_Vietnam_Pro']">
      
      {/* Top Utility Toolbar */}
      <div className="bg-[#073D55] text-white border-b border-[#3AA5AF]/30 py-2.5 px-4 md:px-8 print:hidden">
        <div className="max-w-[1280px] 2xl:max-w-[1600px] mx-auto flex justify-between items-center gap-2">
          <button
            onClick={onBackToLobby}
            className="text-xs font-bold text-[#C0C0C0] hover:text-[#3AA5AF] transition-colors flex items-center gap-1 uppercase tracking-wider"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-sm">arrow_back</span>
            <span>{isAr ? 'الدليل' : 'Directory'}</span>
          </button>

          <div className="flex items-center gap-2">
            {/* Owner Actions: Invite other leaders and manage requests */}
            {isProfileOwner && (
              <>
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(true)}
                  className="px-3 py-1.5 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] font-black text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                  title={isAr ? 'دعوة قادة ومسؤولين لزيارة ملفي' : 'Invite leaders & admins to visit my profile'}
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">person_add</span>
                  <span className="hidden sm:inline">{isAr ? 'دعوة لزيارة ملفي' : 'Invite to Visit'}</span>
                </button>

                {pendingVisitRequestsCount > 0 && onOpenVisitHub && (
                  <button
                    type="button"
                    onClick={onOpenVisitHub}
                    className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-[#073D55] font-black text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer animate-pulse"
                    title={isAr ? 'طلبات زيارة واردة بانتظار موافقتك' : 'Pending visit requests awaiting your approval'}
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">mark_email_unread</span>
                    <span>{pendingVisitRequestsCount} {isAr ? 'طلب زيارة' : 'Requests'}</span>
                  </button>
                )}
              </>
            )}

            <button
              onClick={handleCopyLink}
              className={`w-9 h-9 rounded-lg transition-colors flex items-center justify-center shadow-xs border ${
                copied
                  ? 'bg-emerald-500 text-white border-emerald-400'
                  : 'bg-[#052b3c] text-[#3AA5AF] border-[#3AA5AF]/35 hover:bg-[#3AA5AF] hover:text-[#073D55]'
              }`}
              title={copied ? 'Link Copied!' : 'Copy Direct Link'}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-lg">
                {copied ? 'check' : 'link'}
              </span>
            </button>

            <button aria-label={isAr ? 'تصدير وطباعة الملف' : 'Export & Print Profile'}
              onClick={handlePrint}
              className="w-9 h-9 bg-[#052b3c] text-[#3AA5AF] border border-[#3AA5AF]/35 hover:bg-[#3AA5AF] hover:text-[#073D55] rounded-lg transition-colors flex items-center justify-center shadow-xs cursor-pointer"
              title={isAr ? 'تصدير وطباعة الملف' : 'Export & Print Profile'}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-lg">ios_share</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <main className="max-w-[1440px] 2xl:max-w-[1600px] mx-auto px-4 md:px-8 pt-6 md:pt-10">
        
        {/* Active Visit Pass Notice (Shown when visiting someone else's profile via an approved pass) */}
        {isVisitingWithPass && (
          <div className="bg-emerald-50 border-2 border-emerald-400 p-4 md:p-5 rounded-2xl mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-emerald-950 shadow-sm animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-2xl font-bold">verified_user</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-emerald-950 font-['Cinzel'] uppercase">
                    {isAr ? 'تصريح زيارة معتمد وساري' : 'Active Approved Visit Pass'}
                  </h4>
                  <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 text-[10px] font-black rounded uppercase tracking-wider">
                    {formatRemainingTime(activePass?.expiresAt, isAr)}
                  </span>
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  {isAr
                    ? `تم منحك تصريح تصفح هذا الملف القيادي من قِبل القائد ${fullName}.`
                    : `You were granted access to view this leadership profile by ${fullName}.`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Pending Approval Notice (Shown to Admins and the Profile Owner only) */}
        {profile.status === 'Pending Approval' && (isAnyAdmin(effectiveRole) || isAdmin || isProfileOwner) && (
          <div className="bg-amber-50 border-2 border-amber-400 p-4 md:p-5 rounded-2xl mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-amber-900 shadow-sm">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="material-symbols-outlined text-amber-600 text-3xl shrink-0">pending_actions</span>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-amber-950 font-['Cinzel'] uppercase">
                    {isAr ? 'التسجيل بانتظار موافقة المسؤول' : 'Registration Pending Admin Approval'}
                  </h4>
                  <span className="px-2 py-0.5 bg-amber-200 text-amber-900 text-[10px] font-black rounded uppercase tracking-wider">
                    {isAr ? 'قيد المراجعة' : 'Awaiting Review'}
                  </span>
                </div>
                <p className="text-xs text-amber-800 mt-0.5">
                  {isAr
                    ? 'تم تقديم التسجيل بنجاح. يجب على المسؤول اعتماد الحساب قبل نشر هذا الملف الشخصي في الدليل العام للقادة.'
                    : 'Your registration has been submitted successfully. An administrator must approve your account credentials before this leader profile is published to the public directory.'}
                </p>
              </div>
            </div>
            {onApproveProfile && (isAnyAdmin(effectiveRole) || isAdmin) && (
              <button
                onClick={() => onApproveProfile(profile.id)}
                className="w-full md:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm transition-colors shrink-0 flex items-center justify-center gap-1.5"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-sm">check_circle</span>
                <span>{isAr ? 'موافقة وتفعيل القائد' : 'Approve Leader'}</span>
              </button>
            )}
          </div>
        )}

        {/* 3-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          
          {/* LEFT COLUMN: Fixed Personal Credentials Sidebar */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-2xl border border-[#073D55]/10 shadow-lg overflow-hidden relative">
              <div className="h-2 bg-gradient-to-r from-[#073D55] via-[#3AA5AF] to-[#073D55]" />
              
              {/* Leader of the Month Badge at Top Left Edge */}
              {(isCurrentLeaderOfTheMonth || allLeaderBadges.length > 0) && (
                <div className="absolute top-0 left-5 z-10 flex flex-row gap-2">
                  {allLeaderBadges.map((badge) => (
                    <div
                      key={badge.id || badge.monthYear}
                      title={`${badge.isCurrent ? 'Current Leader of the Month' : 'Past Leader of the Month'} (${badge.monthYear})`}
                      className="cursor-pointer hover:scale-110 transition-transform"
                    >
                      <LeaderBadgeIcon className="w-10 h-22 drop-shadow-md shrink-0" />
                    </div>
                  ))}
                </div>
              )}
              
              <div className="p-6 space-y-6">
                {/* Profile Photo & Name Header */}
                <div className="flex flex-col items-center text-center space-y-3 pb-6 border-b border-[#073D55]/10 pt-2">

                  <div className="relative w-36 h-36 md:w-40 md:h-40 aspect-square rounded-2xl p-0.5 bg-gradient-to-br from-[#3AA5AF] to-white border border-[#3AA5AF]/30 shadow-md shrink-0">
                    <div className="w-full h-full rounded-[14px] bg-gradient-to-br from-[#3AA5AF] to-white overflow-hidden">
                      <LeaderAvatar
                        photo={profile.photo}
                        gender={profile.gender}
                        alt={fullName}
                        className="w-full h-full rounded-[14px]"
                        imgClassName="w-full h-full object-cover object-top contrast-[1.04] saturate-[1.05] brightness-[1.02] bg-gradient-to-br from-[#3AA5AF] to-white"
                      />
                    </div>
                    {isCurrentLeaderOfTheMonth && (
                      <div className="absolute -bottom-1 -right-1 bg-amber-400 text-[#073D55] w-7 h-7 rounded-full shadow-md border-2 border-white flex items-center justify-center font-black" title="Leader of the Month">
                        ⭐
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 w-full">
                    <h1 className="text-2xl font-extrabold text-[#073D55] font-['Cinzel'] tracking-tight">
                      {fullName}
                    </h1>

                    <p className="text-xs text-[#778C8E] font-semibold flex items-center justify-center gap-1.5 font-mono">
                      <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">groups</span>
                      <span>
                        {profile.group
                          ? isAr
                            ? `المجموعة ${normalizeGroupName(profile.group)}`
                            : normalizeGroupName(profile.group)
                          : 'LEAP Leader'}
                      </span>
                    </p>

                    {/* Role Badge if assigned */}
                    {targetProfileRoleDef && (
                      <div className="pt-0.5 flex justify-center">
                        <span
                          className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full border flex items-center gap-1 shadow-2xs"
                          style={{
                            backgroundColor: targetProfileRoleDef.bgColor,
                            color: targetProfileRoleDef.color,
                            borderColor: targetProfileRoleDef.borderColor,
                          }}
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-xs">{targetProfileRoleDef.icon}</span>
                          <span>{isAr ? targetProfileRoleDef.badgeAr : targetProfileRoleDef.badgeEn}</span>
                        </span>
                      </div>
                    )}

                    {isCurrentLeaderOfTheMonth && (
                      <div className="pt-1 flex justify-center">
                        <span className="px-3 py-1 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-[#073D55] text-[10px] font-black uppercase tracking-wider rounded-full shadow-xs flex items-center gap-1.5 border border-amber-500">
                          <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#073D55]">workspace_premium</span>
                          <span>{isAr ? `قائد الشهر (${activeBadgeMonth})` : `Leader of the Month (${activeBadgeMonth})`}</span>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Personal Credentials */}
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">badge</span>
                    <span>Personal Credentials</span>
                  </h2>

                  <div className="space-y-3.5 text-xs text-[#073D55]">
                    {/* Full Name */}
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F4FAFC] text-[#3AA5AF] border border-[#073D55]/10 flex items-center justify-center shrink-0 mt-0.5">
                        <span aria-hidden="true" className="material-symbols-outlined text-base">person</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Full Name & Surname</span>
                        <span className="font-bold text-[#073D55]">{fullName}</span>
                      </div>
                    </div>

                    {/* Gender */}
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F4FAFC] text-[#3AA5AF] border border-[#073D55]/10 flex items-center justify-center shrink-0 mt-0.5">
                        <span aria-hidden="true" className="material-symbols-outlined text-base">
                          {profile.gender === 'Female' ? 'female' : 'male'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Gender</span>
                        <span className="font-bold text-[#073D55]">{profile.gender || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Birth Date */}
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F4FAFC] text-[#3AA5AF] border border-[#073D55]/10 flex items-center justify-center shrink-0 mt-0.5">
                        <span aria-hidden="true" className="material-symbols-outlined text-base">cake</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Birth Date</span>
                        <span className="font-bold text-[#073D55]">{profile.birthDate || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Email */}
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F4FAFC] text-[#3AA5AF] border border-[#073D55]/10 flex items-center justify-center shrink-0 mt-0.5">
                        <span aria-hidden="true" className="material-symbols-outlined text-base">mail</span>
                      </div>
                      <div className="min-w-0 break-all">
                        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Email Address</span>
                        <span className="font-bold text-[#073D55]">{profile.email || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Mobile WhatsApp */}
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F4FAFC] text-[#3AA5AF] border border-[#073D55]/10 flex items-center justify-center shrink-0 mt-0.5">
                        <span aria-hidden="true" className="material-symbols-outlined text-base">call</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Mobile / WhatsApp</span>
                        <span className="font-bold font-mono text-[#073D55]">{profile.mobileWhatsapp || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Group & Cohort */}
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F4FAFC] text-[#3AA5AF] border border-[#073D55]/10 flex items-center justify-center shrink-0 mt-0.5">
                        <span aria-hidden="true" className="material-symbols-outlined text-base">groups</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Group & Cohort</span>
                        <span className="font-bold text-[#073D55]">
                          {profile.group ? `Group ${profile.group}` : 'N/A'} {profile.cohort ? `• ${profile.cohort}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Edit Profile Action - strictly available to profile owner and admins */}
                  {canEdit ? (
                    <div className="pt-4 border-t border-[#073D55]/10">
                      <button
                        onClick={onEditProfile}
                        className="w-full px-4 py-2.5 bg-[#073D55] hover:bg-[#0A5676] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">edit</span>
                        <span>{isAr ? 'تعديل الملف الشخصي' : 'Edit Profile'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-[#073D55]/10">
                      <div className="px-3 py-2 bg-[#F4FAFC] rounded-xl border border-[#073D55]/10 flex items-center justify-center gap-2 text-xs text-[#778C8E]">
                        <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#778C8E]">lock</span>
                        <span>{isAr ? 'الملف للعرض فقط' : 'Read-Only Profile'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* MIDDLE COLUMN: Executive Biography, Profile Section Tabs & Active Content */}
          <div className="lg:col-span-6 space-y-6">
            
            {/* TOP CARD: Executive Biography & Synthesis (Generated from all profile sections) */}
            <div className="bg-gradient-to-br from-white via-[#F4FAFC]/90 to-[#E6F4F6]/60 rounded-2xl border border-[#073D55]/15 shadow-lg p-5 md:p-6 space-y-4 relative overflow-hidden">
              {/* Top Accent Stripe */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#073D55] via-[#3AA5AF] to-[#073D55]" />

              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#073D55]/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#3AA5AF]/10 border border-[#3AA5AF]/30 flex items-center justify-center text-[#3AA5AF]">
                    <span aria-hidden="true" className="material-symbols-outlined text-lg">auto_awesome</span>
                  </div>
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-[#073D55] font-['Cinzel']">
                      Executive Biography
                    </h2>
                    <p className="text-[10px] text-[#778C8E] font-medium">
                      Synthesized conclusion across all profile sections
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#3AA5AF]/10 text-[#073D55] border border-[#3AA5AF]/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3AA5AF] animate-pulse" />
                  <span>Profile Overview</span>
                </span>
              </div>

              {/* Biography Narrative Text */}
              <div className="relative pl-3.5 border-l-2 border-[#3AA5AF] py-0.5">
                <p className="text-xs sm:text-sm text-[#073D55] leading-relaxed sm:leading-loose font-medium text-justify">
                  {generatedBiography}
                </p>
              </div>

              {/* Quick Highlight Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#073D55]/10">
                {/* Field/Edu */}
                {(profile.education?.academicQualification || profile.education?.fieldOfStudy) && (
                  <div className="p-2.5 bg-white/80 rounded-xl border border-[#073D55]/10 flex items-center gap-2 text-xs">
                    <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF] shrink-0">school</span>
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold text-[#778C8E] uppercase block">Education</span>
                      <span className="font-bold text-[#073D55] truncate block">
                        {[profile.education?.academicQualification, profile.education?.fieldOfStudy].filter(Boolean).join(' - ')}
                      </span>
                    </div>
                  </div>
                )}

                {/* Current Work */}
                {Boolean((profile.workExperiences && profile.workExperiences.length > 0) || (profile.workExperience && profile.workExperience.length > 0)) && (
                  <div className="p-2.5 bg-white/80 rounded-xl border border-[#073D55]/10 flex items-center gap-2 text-xs">
                    <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF] shrink-0">work</span>
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold text-[#778C8E] uppercase block">Current Role</span>
                      <span className="font-bold text-[#073D55] truncate block">
                        {[(profile.workExperiences || profile.workExperience)?.[0]?.jobTitle, (profile.workExperiences || profile.workExperience)?.[0]?.workplace].filter(Boolean).join(' @ ')}
                      </span>
                    </div>
                  </div>
                )}

                {/* Values / Gifts */}
                {(profile.leadershipPhilosophy?.coreValues || profile.spiritualGrowth?.spiritualGifts || profile.personalReflection?.keyLeadershipStrengths) && (
                  <div className="p-2.5 bg-white/80 rounded-xl border border-[#073D55]/10 flex items-center gap-2 text-xs">
                    <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF] shrink-0">psychology</span>
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold text-[#778C8E] uppercase block">Core Strengths & Values</span>
                      <span className="font-bold text-[#073D55] truncate block">
                        {profile.leadershipPhilosophy?.coreValues || profile.spiritualGrowth?.spiritualGifts || profile.personalReflection?.keyLeadershipStrengths}
                      </span>
                    </div>
                  </div>
                )}

                {/* Initiative */}
                {(profile.teamPerformance?.initiativeNameAndDescription || profile.teamPerformance?.roleInInitiative) && (
                  <div className="p-2.5 bg-white/80 rounded-xl border border-[#073D55]/10 flex items-center gap-2 text-xs">
                    <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF] shrink-0">rocket_launch</span>
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold text-[#778C8E] uppercase block">Active Initiative</span>
                      <span className="font-bold text-[#073D55] truncate block">
                        {profile.teamPerformance?.initiativeNameAndDescription || profile.teamPerformance?.roleInInitiative}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Top Navigation Tabs */}
            <div className="bg-white rounded-2xl border border-[#073D55]/10 shadow-lg p-4 md:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#073D55]/10">
                <span className="text-xs font-bold uppercase tracking-wider text-[#778C8E] flex items-center gap-1.5 font-['Cinzel']">
                  <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">menu_book</span>
                  <span>Profile Sections</span>
                </span>

                {/* Profile Completeness Progress */}
                <div className="flex items-center gap-2 sm:justify-end">
                  <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider">
                    Completeness:
                  </span>
                  <div className="w-24 sm:w-28 bg-[#F4FAFC] border border-[#073D55]/15 h-2.5 rounded-full overflow-hidden shrink-0">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        completenessPercentage === 100
                          ? 'bg-emerald-500'
                          : completenessPercentage >= 70
                          ? 'bg-[#3AA5AF]'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${completenessPercentage}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${
                      completenessPercentage === 100
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : completenessPercentage >= 70
                        ? 'bg-[#E6F4F6] text-[#073D55] border-[#3AA5AF]/40'
                        : 'bg-amber-50 text-amber-800 border-amber-300'
                    }`}
                  >
                    {completenessPercentage}%
                  </span>
                </div>
              </div>

              {/* Profile Sections Tab Strip - Horizontal Scroll on Mobile */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 scrollbar-thin scrollbar-thumb-[#3AA5AF]/30 no-scrollbar sm:flex-wrap">
                {SECTIONS.map((sec) => {
                  const isActive = activeTab === sec.id;
                  return (
                    <button
                      key={sec.id}
                      onClick={() => setActiveTab(sec.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer shrink-0 whitespace-nowrap min-h-[38px] ${
                        isActive
                          ? 'bg-[#073D55] text-white border-[#073D55] shadow-sm'
                          : 'bg-[#F4FAFC] text-[#073D55] border-[#073D55]/10 hover:bg-[#E6F4F6] hover:border-[#3AA5AF]/40'
                      }`}
                    >
                      <span aria-hidden="true" className={`material-symbols-outlined text-base ${isActive ? 'text-[#3AA5AF]' : 'text-[#778C8E]'}`}>
                        {sec.icon}
                      </span>
                      <span>{sec.label}</span>
                      {sec.isPrivate && (
                        <span aria-hidden="true" className={`material-symbols-outlined text-xs ml-0.5 ${isActive ? 'text-amber-300' : 'text-amber-600'}`} title="Private Section">
                          lock
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Resume Details Sections Card */}
            <div className="bg-white rounded-2xl border border-[#073D55]/10 shadow-lg p-6 md:p-8 space-y-8">
              {/*
                * Plainly keyed, with no AnimatePresence — the same defect the profile
                * wizard had. `mode="wait"` holds the incoming child until the outgoing
                * one finishes exiting, that exit never completed, and the section tabs
                * therefore did nothing: clicking "3. Education" left the previous view
                * on screen. Content must not depend on an animation finishing.
                */}
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="space-y-8"
              >
                  {/* 1. Personal Credentials (1%) */}
                  {(activeTab === 'all' || activeTab === 'credentials') && (
                    <CredentialsDisplaySection profile={profile} />
                  )}

                  {/* 2. Philosophy & Model (4%) */}
                  {(activeTab === 'all' || activeTab === 'philosophy') && (
                    <PhilosophyDisplaySection profile={profile} />
                  )}

                  {/* 3. Education (5%) */}
                  {(activeTab === 'all' || activeTab === 'education') && (
                    <EducationDisplaySection profile={profile} />
                  )}

                  {/* 4. Work Experience (5%) */}
                  {(activeTab === 'all' || activeTab === 'work') && (
                    <WorkDisplaySection profile={profile} />
                  )}

                  {/* 5. Training and Certs (5%) */}
                  {(activeTab === 'all' || activeTab === 'training') && (
                    <TrainingDisplaySection profile={profile} />
                  )}

                  {/* 6. Leadership Roles (5%) */}
                  {(activeTab === 'all' || activeTab === 'leadership') && (
                    <LeadershipRolesDisplaySection profile={profile} />
                  )}

                  {/* 7. Personal Identity (15%) */}
                  {(activeTab === 'all' || activeTab === 'identity') && (
                    <PersonalIdentityDisplaySection profile={profile} />
                  )}

                  {/* 8. Spiritual Growth (15%) */}
                  {(activeTab === 'all' || activeTab === 'spiritual') && (
                    <SpiritualGrowthDisplaySection profile={profile} />
                  )}

                  {/* 9. Team Performance (15%) */}
                  {(activeTab === 'all' || activeTab === 'team') && (
                    <TeamPerformanceDisplaySection profile={profile} />
                  )}

                  {/* 10. The Strategic Aspect (15%) */}
                  {(activeTab === 'all' || activeTab === 'strategic') && (
                    <StrategicAspectDisplaySection profile={profile} />
                  )}

                  {/* 11. Acquired Experiences (10%) */}
                  {(activeTab === 'all' || activeTab === 'acquired') && (
                    <AcquiredExperiencesDisplaySection profile={profile} />
                  )}

                  {/* 12. Personal Reflection (closed) (5%) - Visible ONLY to Admins & Profile Owner */}
                  {canSeePrivateSections && (activeTab === 'all' || activeTab === 'reflection') && (
                    <PersonalReflectionDisplaySection profile={profile} />
                  )}

                  {/* 13. Self-Discovery & Assessments */}
                  {(activeTab === 'all' || activeTab === 'assessments') && (
                    <AssessmentsDisplaySection profile={profile} />
                  )}

                  {/* 14. Attendance & Performance (closed) */}
                  {canSeePerformanceMetrics && (activeTab === 'all' || activeTab === 'performance') && (
                    <AttendancePerformanceDisplaySection profile={profile} />
                  )}

                  {/* 15. Personal Leadership Evaluation (closed) - Visible ONLY to Admins & Profile Owner */}
                  {canSeePrivateSections && (activeTab === 'all' || activeTab === 'evaluation') && (
                    <LeadershipEvaluationDisplaySection profile={profile} />
                  )}

                  {/* 16. Private Admin Notes (closed) */}
                  {canSeeTrainerNotes && (activeTab === 'all' || activeTab === 'admin-notes') && (
                    <PrivateAdminNotesDisplaySection
                      profile={profile}
                      canSeeAdminNotes={canSeeAdminNotes}
                      canSeeTrainerNotes={canSeeTrainerNotes}
                    />
                  )}
              </motion.div>
            </div>

          </div>

          {/* RIGHT COLUMN: Other Leader Profile Suggestions Sidebar */}
          <div className="lg:col-span-3 space-y-6 lg:sticky lg:top-6">
            <div className="bg-white rounded-2xl border border-[#073D55]/10 shadow-lg p-4 md:p-5 space-y-4">
              {/* Section Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#073D55]/10">
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-lg text-[#3AA5AF]">person_search</span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#073D55] font-['Cinzel']">
                    Other Leaders
                  </h3>
                </div>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
                  Suggestions
                </span>
              </div>

              {/* Suggestions List */}
              <div className="space-y-3">
                {suggestedLeaders.length > 0 ? (
                  suggestedLeaders.map(({ leader: other, reasons }) => {
                    const otherName = other.fullName || `${other.name || ''} ${other.surname || ''}`.trim();
                    const comp = calculateProfileCompleteness(other);

                    const isOtherLotm = Boolean(
                      other.isCurrentLeaderOfTheMonth ||
                      other.leaderOfTheMonthBadges?.some((b) => b.isCurrent) ||
                      siteSettings?.currentLeadersOfTheMonth?.[other.id] ||
                      siteSettings?.leaderOfTheMonthHistory?.some((h) => h.profileId === other.id && h.isCurrent)
                    );

                    return (
                      <div
                        key={other.id}
                        onClick={() => {
                          if (onSelectProfile) {
                            onSelectProfile(other.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className="group p-3 rounded-xl border border-[#073D55]/10 hover:border-[#3AA5AF] bg-[#F4FAFC]/60 hover:bg-[#F4FAFC] transition-all cursor-pointer space-y-2 shadow-2xs hover:shadow-md"
                      >
                        <div className="flex items-center gap-3">
                          {/* Photo */}
                          <div className="relative shrink-0">
                            <LeaderAvatar
                              photo={other.photo}
                              gender={other.gender}
                              alt={otherName}
                              className="w-11 h-11 rounded-xl"
                              imgClassName="w-11 h-11 rounded-xl object-cover border border-[#3AA5AF]/40 group-hover:scale-105 transition-transform bg-gradient-to-br from-[#3AA5AF] to-white"
                            />
                            {isOtherLotm && (
                              <span
                                className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 text-amber-950 rounded-full flex items-center justify-center text-[9px] font-black shadow-xs"
                                title="Leader of the Month"
                              >
                                ★
                              </span>
                            )}
                          </div>

                          {/* Info */}
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-[#073D55] group-hover:text-[#3AA5AF] transition-colors truncate">
                              {otherName}
                            </h4>
                            <p className="text-[10px] font-medium text-[#778C8E] truncate">
                              {other.city ? `${other.city}` : 'Leader'} {other.group ? `• Group ${other.group}` : ''}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="text-[9px] font-bold text-[#778C8E]">Complete:</span>
                              <div className="w-12 bg-white border border-[#073D55]/15 h-1.5 rounded-full overflow-hidden shrink-0">
                                <div
                                  className={`h-full rounded-full ${
                                    comp === 100
                                      ? 'bg-emerald-500'
                                      : comp >= 70
                                      ? 'bg-[#3AA5AF]'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${comp}%` }}
                                />
                              </div>
                              <span className="text-[9px] font-mono font-bold text-[#073D55]">{comp}%</span>
                            </div>
                          </div>

                          {/* Chevron Icon */}
                          <span aria-hidden="true" className="material-symbols-outlined text-base text-[#778C8E] group-hover:text-[#3AA5AF] group-hover:translate-x-0.5 transition-all shrink-0">
                            chevron_right
                          </span>
                        </div>

                        {/* Match Reason Badges */}
                        {reasons && reasons.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1.5 border-t border-[#073D55]/5">
                            {reasons.slice(0, 2).map((reason, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E6F4F6] text-[#073D55] text-[9px] font-bold border border-[#3AA5AF]/30"
                              >
                                <span className="w-1 h-1 rounded-full bg-[#3AA5AF]" />
                                <span className="truncate max-w-[130px]">{reason}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-[#778C8E] text-center py-4">No other leader profiles found.</p>
                )}
              </div>

              {/* View All Button */}
              <div className="pt-2 border-t border-[#073D55]/10">
                <button
                  onClick={onBackToLobby}
                  className="w-full py-2 px-3 bg-[#F4FAFC] hover:bg-[#E6F4F6] text-[#073D55] hover:text-[#3AA5AF] border border-[#073D55]/15 hover:border-[#3AA5AF]/40 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">groups</span>
                  <span>View Other Leaders</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Print Preview & Section Selector Modal */}
      <PrintPreviewModal
        profile={profile}
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        canSeePrivateNotes={canSeeAdminNotes}
        canSeePrivateSections={canSeePrivateSections}
      />

      {/* Invite Leaders / Admins to Visit Profile Modal */}
      {isProfileOwner && (
        <InviteVisitModal
          isOpen={isInviteModalOpen}
          onClose={() => setIsInviteModalOpen(false)}
          currentLeaderProfile={profile}
          allProfiles={allProfiles || []}
          existingPasses={visitPasses}
          onSendInvitation={(recipientId, duration, message) => {
            if (onSendInvitation) {
              onSendInvitation(recipientId, duration, message);
            }
          }}
        />
      )}
    </div>
  );
};

