import React, { useState, useEffect } from 'react';
import { LeaderProfile, SiteSettings, CityOption, UserRole, ContactUsDetails, AvatarStyle } from '../types';
import { formatYouTubeEmbedUrl, DEFAULT_SITE_SETTINGS } from '../data/defaultSettings';
import { LeaderBadgeIcon } from './LeaderBadgeIcon';
import { LeaderAvatar, GhostAvatar, AVATAR_STYLE_OPTIONS, getActiveAvatarStyle, setActiveAvatarStyle } from './GhostAvatar';
import { useLanguage } from '../context/LanguageContext';
import {
  ALL_USER_ROLES,
  getRoleDefinition,
  isMasterAdmin,
  isCenterAdmin,
  isAnyAdmin,
} from '../utils/roles';
import { DEFAULT_OWNER_ACCOUNT, DEFAULT_OWNER_PROFILE } from '../data/ownerAccount';
import { normalizeGroupName, migrateGroupList, sortGroupNames } from '../utils/groupUtils';
import { compressImage } from '../utils/imageCompressor';
import type { DirectoryPage, DirectoryQuery } from '../utils/profileApi';
import { DirectoryPagination } from './DirectoryPagination';
import { useAdminQuotes } from './useAdminQuotes';

const AdminDashboard = React.lazy(() => import('./AdminDashboard').then(module => ({ default: module.AdminDashboard })));
const ChessGameLounge = React.lazy(() => import('./chess/ChessGameLounge').then(module => ({ default: module.ChessGameLounge })));

interface AdminApprovalViewProps {
  currentUserId: string;
  profiles: LeaderProfile[];
  directoryPage: DirectoryPage;
  directoryLoading: boolean;
  directoryError: string | null;
  onDirectoryQuery: (query?: DirectoryQuery) => Promise<DirectoryPage>;
  siteSettings: SiteSettings;
  onApproveProfile: (id: string) => void;
  onRejectProfile: (id: string) => void;
  onSelectProfile: (id: string) => void;
  onUpdateProfileGroup: (id: string, group: string) => void;
  onUpdateSiteSettings: (newSettings: SiteSettings) => void;
  onUpdateUserRole?: (profileId: string, newRole: UserRole) => Promise<void>;
  onDesignateLeaderOfTheMonth?: (city: CityOption, profileId: string, monthYear: string, citation?: string) => void;
  onBackToLobby: () => void;
  userRole?: UserRole;
}

type AdminMainTab = 'statistics' | 'leaders-mgmt' | 'pages-content' | 'chess-arena';
type LeadersSubTab = 'approvals' | 'roles' | 'groups';
type ContentSubTab = 'home-content' | 'quotes' | 'video' | 'about-us' | 'contact-us' | 'avatar-styles';

export const AdminApprovalView: React.FC<AdminApprovalViewProps> = ({
  currentUserId,
  profiles,
  directoryPage,
  directoryLoading,
  directoryError,
  onDirectoryQuery,
  siteSettings,
  onApproveProfile,
  onRejectProfile,
  onSelectProfile,
  onUpdateProfileGroup,
  onUpdateSiteSettings,
  onUpdateUserRole,
  onDesignateLeaderOfTheMonth,
  onBackToLobby,
  userRole = 'master_admin',
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const currentRoleDef = getRoleDefinition(userRole);
  
  // Reorganized Tab States
  const [mainTab, setMainTab] = useState<AdminMainTab>('statistics');
  const [leadersSubTab, setLeadersSubTab] = useState<LeadersSubTab>('approvals');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('home-content');

  const {
    quotesList,
    newQuoteText, setNewQuoteText,
    newQuoteAuthor, setNewQuoteAuthor,
    newQuoteCategory, setNewQuoteCategory,
    newQuoteIsBiblical, setNewQuoteIsBiblical,
    editingQuote, setEditingQuote,
    quoteToDelete, setQuoteToDelete,
    showResetQuotesConfirm, setShowResetQuotesConfirm,
    quotesSavedNotice,
    quoteSearch, setQuoteSearch,
    handleAddQuote,
    handleUpdateQuote,
    confirmDeleteQuote,
    confirmResetQuotesToDefault,
  } = useAdminQuotes({ siteSettings, onUpdateSiteSettings });

  // Super Admin Role Management & Promotion State
  const isSuperAdmin = isMasterAdmin(userRole) || userRole === 'master_admin' || userRole === 'admin';
  const [roleSearchTerm, setRoleSearchTerm] = useState('');
  const [roleFilterTab, setRoleFilterTab] = useState<'all' | 'admins' | 'leaders' | 'trainers' | 'volunteers'>('all');
  const [roleUpdateNotice, setRoleUpdateNotice] = useState<string | null>(null);

  useEffect(() => {
    if (mainTab !== 'leaders-mgmt') return;
    const timeout = window.setTimeout(() => {
      const role = leadersSubTab === 'roles'
        ? roleFilterTab === 'leaders' ? 'leader'
        : roleFilterTab === 'trainers' ? 'trainer'
        : undefined
        : undefined;
      void onDirectoryQuery({
        offset: 0,
        status: leadersSubTab === 'approvals' ? 'Pending Approval' : undefined,
        role,
        roleGroup: leadersSubTab === 'roles' && roleFilterTab === 'admins' ? 'admins'
          : leadersSubTab === 'roles' && roleFilterTab === 'volunteers' ? 'volunteers' : undefined,
        q: leadersSubTab === 'roles' ? roleSearchTerm.trim() || undefined : undefined,
      }).catch(() => {});
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [mainTab, leadersSubTab, roleFilterTab, roleSearchTerm, onDirectoryQuery]);

  const handlePromoteUser = async (profileId: string, newRole: UserRole) => {
    if (!onUpdateUserRole) return;
    const target = profiles.find((p) => p.id === profileId);
    const targetName = target?.fullName || `${target?.name} ${target?.surname}`.trim() || 'User';
    const roleDef = getRoleDefinition(newRole);

    try { await onUpdateUserRole(profileId, newRole); }
    catch (error) { setRoleUpdateNotice(error instanceof Error ? error.message : 'The role was not updated.'); return; }

    const roleTitle = isAr ? roleDef.titleAr : roleDef.titleEn;
    setRoleUpdateNotice(
      isAr
        ? `تم تحديث وتعيين دور "${targetName}" بنجاح إلى: [${roleTitle}]`
        : `Successfully updated ${targetName}'s role to [${roleTitle}]`
    );
    setTimeout(() => setRoleUpdateNotice(null), 4500);
  };

  const pendingProfiles = profiles.filter((p) => p.status === 'Pending Approval');
  const loadDirectoryOffset = (offset: number) => {
    const role = leadersSubTab === 'roles'
      ? roleFilterTab === 'leaders' ? 'leader'
      : roleFilterTab === 'trainers' ? 'trainer'
      : undefined
      : undefined;
    return onDirectoryQuery({
      offset,
      status: leadersSubTab === 'approvals' ? 'Pending Approval' : undefined,
      role,
      roleGroup: leadersSubTab === 'roles' && roleFilterTab === 'admins' ? 'admins'
        : leadersSubTab === 'roles' && roleFilterTab === 'volunteers' ? 'volunteers' : undefined,
      q: leadersSubTab === 'roles' ? roleSearchTerm.trim() || undefined : undefined,
    });
  };

  // Home Page Welcome Settings State
  const [welcomeTitle, setWelcomeTitle] = useState(siteSettings.homeWelcomeTitle || '');
  const [welcomeSubtitle, setWelcomeSubtitle] = useState(siteSettings.homeWelcomeSubtitle || '');
  const [welcomeMessage, setWelcomeMessage] = useState(siteSettings.homeWelcomeMessage || '');
  const [welcomeTitleAr, setWelcomeTitleAr] = useState(siteSettings.homeWelcomeTitleAr || '');
  const [welcomeSubtitleAr, setWelcomeSubtitleAr] = useState(siteSettings.homeWelcomeSubtitleAr || '');
  const [welcomeMessageAr, setWelcomeMessageAr] = useState(siteSettings.homeWelcomeMessageAr || '');
  const [welcomeSavedNotice, setWelcomeSavedNotice] = useState(false);

  // Leader of the Month Form State
  const [selectedLotmLeaderId, setSelectedLotmLeaderId] = useState('');
  const [lotmMonthYear, setLotmMonthYear] = useState('August 2026');
  const [lotmCitation, setLotmCitation] = useState('');
  const [lotmSavedNotice, setLotmSavedNotice] = useState(false);

  // Home Photos State
  const [photosList, setPhotosList] = useState(siteSettings.homePhotos || []);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoTitle, setNewPhotoTitle] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');

  // Keep local forms in sync if siteSettings changes
  useEffect(() => {
    setWelcomeTitle(siteSettings.homeWelcomeTitle || '');
    setWelcomeSubtitle(siteSettings.homeWelcomeSubtitle || '');
    setWelcomeMessage(siteSettings.homeWelcomeMessage || '');
    setWelcomeTitleAr(siteSettings.homeWelcomeTitleAr || '');
    setWelcomeSubtitleAr(siteSettings.homeWelcomeSubtitleAr || '');
    setWelcomeMessageAr(siteSettings.homeWelcomeMessageAr || '');
    setPhotosList(siteSettings.homePhotos || []);
    if(siteSettings.leadershipGroups!==undefined)setGroups(siteSettings.leadershipGroups);
  }, [siteSettings]);

  // Group Management State
  const [groups, setGroups] = useState<string[]>(() => siteSettings.leadershipGroups??migrateGroupList(profiles.map(p=>p.group).filter(Boolean) as string[]));

  const [newGroupName, setNewGroupName] = useState('');
  const [groupFeedbackNotice, setGroupFeedbackNotice] = useState<string | null>(null);

  // Video Settings Local Form State
  const [videoInput, setVideoInput] = useState(siteSettings.videoUrl);
  const [videoSavedNotice, setVideoSavedNotice] = useState(false);

  // About Us Settings Local Form State
  const [aboutUsForm, setAboutUsForm] = useState(siteSettings.aboutUs);
  const [aboutUsSavedNotice, setAboutUsSavedNotice] = useState(false);

  // Contact Us Settings Local Form State
  const [contactUsForm, setContactUsForm] = useState<ContactUsDetails>(
    () => siteSettings.contactUs || DEFAULT_SITE_SETTINGS.contactUs!
  );
  const [contactUsSavedNotice, setContactUsSavedNotice] = useState(false);

  // Default Avatar Style Form State
  const [selectedAvatarStyle, setSelectedAvatarStyle] = useState<AvatarStyle>(
    () => siteSettings.defaultAvatarStyle || getActiveAvatarStyle()
  );
  const [avatarStyleSavedNotice, setAvatarStyleSavedNotice] = useState(false);

  // Keep local form in sync if siteSettings changes externally
  useEffect(() => {
    setVideoInput(siteSettings.videoUrl);
    setAboutUsForm(siteSettings.aboutUs);
    if (siteSettings.contactUs) {
      setContactUsForm(siteSettings.contactUs);
    }
  }, [siteSettings]);

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const rawInput = newGroupName.trim();
    if (!rawInput) return;

    const normalized = normalizeGroupName(rawInput);
    if (!normalized) return;

    if (groups.includes(normalized)) {
      const msg = isAr
        ? `المجموعة "${normalized}" موجودة مسبقاً (تمت مطابقة الصيغة المعيارية G00).`
        : `Group "${normalized}" already exists (standardized to G00 format).`;
      setGroupFeedbackNotice(msg);
      setTimeout(() => setGroupFeedbackNotice(null), 4000);
      return;
    }

    const updated = migrateGroupList([...groups, normalized]);
    setGroups(updated);
    onUpdateSiteSettings({...siteSettings,leadershipGroups:updated});
    setNewGroupName('');
    const successMsg = isAr
      ? `تم إنشاء المجموعة المعيارية "${normalized}" بنجاح!`
      : `Created standardized group "${normalized}" successfully!`;
    setGroupFeedbackNotice(successMsg);
    setTimeout(() => setGroupFeedbackNotice(null), 3500);
  };

  const handleDeleteGroup = (groupToDelete: string) => {
    const normalizedToDelete = normalizeGroupName(groupToDelete);
    if (confirm(`Are you sure you want to delete group "${normalizedToDelete}"? Leaders in this group will become unassigned.`)) {
      const updated=groups.filter((g) => g !== normalizedToDelete);setGroups(updated);onUpdateSiteSettings({...siteSettings,leadershipGroups:updated});
      profiles.forEach((p) => {
        if (normalizeGroupName(p.group) === normalizedToDelete) {
          onUpdateProfileGroup(p.id, '');
        }
      });
    }
  };

  const handleSaveVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatYouTubeEmbedUrl(videoInput);
    onUpdateSiteSettings({
      ...siteSettings,
      videoUrl: formatted,
    });
    setVideoInput(formatted);
    setVideoSavedNotice(true);
    setTimeout(() => setVideoSavedNotice(false), 3000);
  };

  const handleSaveAboutUs = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSiteSettings({
      ...siteSettings,
      aboutUs: aboutUsForm,
    });
    setAboutUsSavedNotice(true);
    setTimeout(() => setAboutUsSavedNotice(false), 3000);
  };

  const handleSaveContactUs = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSiteSettings({
      ...siteSettings,
      contactUs: contactUsForm,
    });
    setContactUsSavedNotice(true);
    setTimeout(() => setContactUsSavedNotice(false), 3000);
  };

  const handleSaveAvatarStyle = (style: AvatarStyle) => {
    setSelectedAvatarStyle(style);
    setActiveAvatarStyle(style);
    onUpdateSiteSettings({
      ...siteSettings,
      defaultAvatarStyle: style,
    });
    setAvatarStyleSavedNotice(true);
    setTimeout(() => setAvatarStyleSavedNotice(false), 3000);
  };

  const handlePillarChange = (index: number, field: 'title' | 'description' | 'icon', value: string) => {
    const updatedPillars = [...aboutUsForm.pillars];
    updatedPillars[index] = { ...updatedPillars[index], [field]: value };
    setAboutUsForm({ ...aboutUsForm, pillars: updatedPillars });
  };

  const handleSaveWelcomeMessage = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSiteSettings({
      ...siteSettings,
      homeWelcomeTitle: welcomeTitle,
      homeWelcomeSubtitle: welcomeSubtitle,
      homeWelcomeMessage: welcomeMessage,
      homeWelcomeTitleAr: welcomeTitleAr,
      homeWelcomeSubtitleAr: welcomeSubtitleAr,
      homeWelcomeMessageAr: welcomeMessageAr,
    });
    setWelcomeSavedNotice(true);
    setTimeout(() => setWelcomeSavedNotice(false), 3000);
  };

  const handleToggleLeaderOfTheMonth = (
    profileId: string,
    enable: boolean,
    monthYear: string = lotmMonthYear || 'August 2026',
    citation: string = lotmCitation || 'Designated Leader of the Month'
  ) => {
    const selectedLeader = profiles.find((p) => p.id === profileId);
    if (!selectedLeader) return;

    const leaderCity =
      selectedLeader.city && selectedLeader.city !== 'Syria'
        ? selectedLeader.city
        : 'Aleppo';

    if (onDesignateLeaderOfTheMonth) {
      if (enable) {
        onDesignateLeaderOfTheMonth(leaderCity, selectedLeader.id, monthYear, citation);
      }
    }

    const updatedCurrent = { ...(siteSettings.currentLeadersOfTheMonth || {}) };
    // Clean up any ID keys and 'Syria' key
    delete updatedCurrent['Syria'];
    delete updatedCurrent['syria'];
    Object.keys(updatedCurrent).forEach((k) => {
      if (k.startsWith('lead-') || k.startsWith('leap-') || k === selectedLeader.id) {
        delete updatedCurrent[k];
      }
    });

    let updatedHistory = [...(siteSettings.leaderOfTheMonthHistory || [])].map((h) => {
      if (h.city === 'Syria' || h.city === 'syria') {
        const found = profiles.find((prof) => prof.id === h.profileId);
        return { ...h, city: found?.city && found.city !== 'Syria' ? found.city : 'Aleppo' };
      }
      return h;
    });

    if (enable) {
      updatedCurrent[leaderCity] = selectedLeader.id;
      selectedLeader.isCurrentLeaderOfTheMonth = true;

      const newHistoryItem = {
        id: `lotm-${Date.now()}`,
        profileId: selectedLeader.id,
        leaderName: selectedLeader.fullName || `${selectedLeader.name} ${selectedLeader.surname}`.trim(),
        city: leaderCity,
        monthYear: monthYear || 'August 2026',
        isCurrent: true,
        citation: citation || 'Designated Leader of the Month',
      };

      updatedHistory = [
        newHistoryItem,
        ...updatedHistory.map((h) =>
          h.profileId === selectedLeader.id || h.city === leaderCity ? { ...h, isCurrent: false } : h
        ),
      ];

      const currentBadges = selectedLeader.leaderOfTheMonthBadges || [];
      selectedLeader.leaderOfTheMonthBadges = [
        {
          id: newHistoryItem.id,
          city: leaderCity,
          monthYear: newHistoryItem.monthYear,
          isCurrent: true,
          citation: newHistoryItem.citation,
        },
        ...currentBadges.map((b) => ({ ...b, isCurrent: false })),
      ];
    } else {
      if (updatedCurrent[leaderCity] === selectedLeader.id) {
        delete updatedCurrent[leaderCity];
      }
      delete updatedCurrent[selectedLeader.id];
      selectedLeader.isCurrentLeaderOfTheMonth = false;
      if (selectedLeader.leaderOfTheMonthBadges) {
        selectedLeader.leaderOfTheMonthBadges = selectedLeader.leaderOfTheMonthBadges.map((b) => ({
          ...b,
          isCurrent: false,
        }));
      }
      updatedHistory = updatedHistory.map((h) =>
        h.profileId === selectedLeader.id ? { ...h, isCurrent: false } : h
      );
    }

    onUpdateSiteSettings({
      ...siteSettings,
      currentLeadersOfTheMonth: updatedCurrent,
      leaderOfTheMonthHistory: updatedHistory,
    });

    setLotmSavedNotice(true);
    setTimeout(() => setLotmSavedNotice(false), 3000);
  };

  const handleAddPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhotoUrl.trim()) {
      alert('Please enter an image URL or upload an image file.');
      return;
    }
    const newPhoto = {
      id: `hp-${Date.now()}`,
      url: newPhotoUrl.trim(),
      title: newPhotoTitle.trim() || 'LEAP Highlight',
      caption: newPhotoCaption.trim() || '',
    };
    const updatedPhotos = [...photosList, newPhoto];
    setPhotosList(updatedPhotos);
    onUpdateSiteSettings({
      ...siteSettings,
      homePhotos: updatedPhotos,
    });
    setNewPhotoUrl('');
    setNewPhotoTitle('');
    setNewPhotoCaption('');
  };

  const handleDeletePhoto = (photoId: string) => {
    if (confirm('Delete this photo from the home page gallery?')) {
      const updatedPhotos = photosList.filter((p) => p.id !== photoId);
      setPhotosList(updatedPhotos);
      onUpdateSiteSettings({
        ...siteSettings,
        homePhotos: updatedPhotos,
      });
    }
  };

  const handlePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedBase64 = await compressImage(file, 900, 600, 0.75);
        if (compressedBase64) {
          setNewPhotoUrl(compressedBase64);
          if (!newPhotoTitle) {
            setNewPhotoTitle(file.name.replace(/\.[^/.]+$/, ''));
          }
        }
      } catch (err) {
        console.warn('Failed to compress home photo:', err);
      }
    }
  };

  return (
    <div className="max-w-[1280px] 2xl:max-w-[1600px] mx-auto px-4 md:px-8 py-8 animate-fade-in font-['Be_Vietnam_Pro']">
      {/* Navigation Back Bar */}
      <div className="mb-6 flex justify-between items-center">
        <button
          onClick={onBackToLobby}
          className="text-xs uppercase font-bold text-[#3AA5AF] hover:underline flex items-center gap-1"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-sm">arrow_back</span>
          <span>Back to Leader Directory</span>
        </button>
        <span className="text-xs bg-[#073D55] text-amber-300 px-3 py-1 rounded-full font-bold uppercase tracking-wider flex items-center gap-1.5 border border-amber-400/30">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          <span>Admin Access Active</span>
        </span>
      </div>

      {/* Header Banner */}
      <div className="relative bg-[#073D55] text-white p-6 md:p-8 rounded-2xl border-b-4 border-amber-400 overflow-hidden mb-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 min-h-[160px]">
        {/* Background Decorative Graphic */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none hidden md:flex items-center justify-center">
          <span aria-hidden="true" className="material-symbols-outlined text-[180px] text-amber-400">admin_panel_settings</span>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
              <span aria-hidden="true" className="material-symbols-outlined text-xs">verified</span>
              <span>{isAr ? 'الصلاحيات مُدارة من الخادم' : 'Permissions are managed by the server'}</span>
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight font-['Cinzel'] tracking-tight flex items-center gap-2">
            <span>Admin Management Suite</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-medium mt-2">
            Centralized hub to manage leader approvals, group assignments, active user roles, homepage video embeds, visual analytics dashboard, and About Us platform details.
          </p>
        </div>

        {/* Role Selector Card inside Admin Panel Header */}
        <div className="relative z-10 bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/20 space-y-2 shrink-0">
          <div className="text-[10px] font-bold uppercase text-amber-300 tracking-wider flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span aria-hidden="true" className="material-symbols-outlined text-sm text-amber-400">admin_panel_settings</span>
              <span>{isAr ? 'الدور الإداري النشط:' : 'Active Role (Permissions):'}</span>
            </div>
            <span
              className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border"
              style={{
                backgroundColor: currentRoleDef.bgColor,
                color: currentRoleDef.color,
                borderColor: currentRoleDef.borderColor,
              }}
            >
              {isAr ? currentRoleDef.badgeAr : currentRoleDef.badgeEn}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#031E2A] p-1.5 rounded-lg border border-[#3AA5AF]/40 max-w-md">
            {ALL_USER_ROLES.map((roleKey) => {
              const rDef = getRoleDefinition(roleKey);
              const isSelected = userRole === roleKey || (userRole === 'admin' && roleKey === 'master_admin');
              return (
                <button
                  key={roleKey}
                  type="button"
                  aria-disabled="true"
                  className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase transition-all flex items-center gap-1 cursor-pointer ${
                    isSelected
                      ? 'shadow-xs font-black'
                      : 'text-slate-300 hover:text-white bg-white/5 hover:bg-white/10'
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: rDef.color,
                          color: '#FFFFFF',
                        }
                      : {}
                  }
                  title={isAr ? rDef.titleAr : rDef.titleEn}
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-xs">{rDef.icon}</span>
                  <span>{isAr ? rDef.shortTitleAr : rDef.shortTitleEn}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* PRIMARY ADMIN NAVIGATION TABS (4 Core Groups) */}
      <div className="bg-white p-2.5 rounded-2xl border border-[#073D55]/15 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-4">
        {/* Group 1: Statistics */}
        <button
          type="button"
          onClick={() => setMainTab('statistics')}
          className={`py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-3 transition-all cursor-pointer ${
            mainTab === 'statistics'
              ? 'bg-[#073D55] text-white shadow-md'
              : 'text-[#073D55] hover:bg-[#F4FAFC]'
          }`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-2xl text-[#3AA5AF]">query_stats</span>
          <div className="text-left rtl:text-right">
            <div className="font-black text-[13px]">{isAr ? 'الإحصائيات والتحليلات' : 'Statistics & Insights'}</div>
            <div className={`text-[10px] font-medium normal-case ${mainTab === 'statistics' ? 'text-teal-200' : 'text-slate-500'}`}>
              {isAr ? 'لوحة البيانات والمؤشرات' : 'Visual metrics & analytics'}
            </div>
          </div>
        </button>

        {/* Group 2: Approvals, Roles & Groups */}
        <button
          type="button"
          onClick={() => setMainTab('leaders-mgmt')}
          className={`py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-3 transition-all cursor-pointer ${
            mainTab === 'leaders-mgmt'
              ? 'bg-[#073D55] text-white shadow-md'
              : 'text-[#073D55] hover:bg-[#F4FAFC]'
          }`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-2xl text-amber-400">admin_panel_settings</span>
          <div className="text-left rtl:text-right flex-1">
            <div className="font-black text-[13px] flex items-center gap-1.5">
              <span>{isAr ? 'الاعتمادات والأدوار' : 'Approvals & Roles'}</span>
              {directoryPage.summary.statusCounts.pending > 0 && (
                <span className="bg-amber-400 text-[#073D55] text-[10px] px-2 py-0.2 rounded-full font-black animate-pulse">
                  {directoryPage.summary.statusCounts.pending}
                </span>
              )}
            </div>
            <div className={`text-[10px] font-medium normal-case ${mainTab === 'leaders-mgmt' ? 'text-teal-200' : 'text-slate-500'}`}>
              {isAr ? 'اعتمادات القادة والمجموعات' : 'Approvals & Cohort Groups'}
            </div>
          </div>
        </button>

        {/* Group 3: Pages Content */}
        <button
          type="button"
          onClick={() => setMainTab('pages-content')}
          className={`py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-3 transition-all cursor-pointer ${
            mainTab === 'pages-content'
              ? 'bg-[#073D55] text-white shadow-md'
              : 'text-[#073D55] hover:bg-[#F4FAFC]'
          }`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-2xl text-teal-300">auto_stories</span>
          <div className="text-left rtl:text-right">
            <div className="font-black text-[13px]">{isAr ? 'محتوى الصفحات' : 'Pages Content'}</div>
            <div className={`text-[10px] font-medium normal-case ${mainTab === 'pages-content' ? 'text-teal-200' : 'text-slate-500'}`}>
              {isAr ? 'الرئيسية، الأقوال والفيديو' : 'Home, Quotes, Video & About'}
            </div>
          </div>
        </button>

        {/* Group 4: Chess Arena & Test Bench */}
        <button
          type="button"
          onClick={() => setMainTab('chess-arena')}
          className={`py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-3 transition-all cursor-pointer border ${
            mainTab === 'chess-arena'
              ? 'bg-[#073D55] text-white shadow-md border-amber-400/50'
              : 'text-[#073D55] hover:bg-[#F4FAFC] border-amber-300/30 bg-amber-50/20'
          }`}
        >
          <span aria-hidden="true" className="material-symbols-outlined text-2xl text-amber-400">sports_esports</span>
          <div className="text-left rtl:text-right">
            <div className="font-black text-[13px] flex items-center gap-1.5">
              <span>{isAr ? 'بهو الشطرنج (اختبار)' : 'Chess Lounge (Test)'}</span>
              <span className="px-1.5 py-0.2 bg-amber-400 text-[#073D55] text-[9px] font-black rounded uppercase">
                {isAr ? 'حي' : 'Live'}
              </span>
            </div>
            <div className={`text-[10px] font-medium normal-case ${mainTab === 'chess-arena' ? 'text-teal-200' : 'text-amber-800'}`}>
              {isAr ? 'رقعة الشطرنج والتحديات' : 'Interactive Arena Sandbox'}
            </div>
          </div>
        </button>
      </div>

      {/* SECONDARY SUB-NAVIGATION FOR LEADERS & ROLES GROUP */}
      {mainTab === 'leaders-mgmt' && (
        <div className="flex flex-wrap items-center gap-2 mb-3 bg-white p-2 rounded-xl border border-[#073D55]/15 shadow-2xs animate-fade-in">
          <span className="text-[11px] font-black text-[#073D55]/70 px-3 uppercase tracking-wider">
            {isAr ? 'القسم الإداري:' : 'Section:'}
          </span>
          <button
            type="button"
            onClick={() => setLeadersSubTab('approvals')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              leadersSubTab === 'approvals'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">how_to_reg</span>
            <span>{isAr ? 'اعتمادات القادة' : 'Leader Approvals'}</span>
            {directoryPage.summary.statusCounts.pending > 0 && (
              <span className="bg-amber-400 text-[#073D55] text-[10px] px-2 py-0.2 rounded-full font-black">
                {directoryPage.summary.statusCounts.pending}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setLeadersSubTab('roles')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              leadersSubTab === 'roles'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">admin_panel_settings</span>
            <span>{isAr ? 'الأدوار والصلاحيات (RBAC)' : 'Role & Access (RBAC)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLeadersSubTab('groups')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              leadersSubTab === 'groups'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">groups</span>
            <span>{isAr ? `المجموعات (${groups.length})` : `Groups (${groups.length})`}</span>
          </button>
        </div>
      )}

      {mainTab === 'leaders-mgmt' && (
        <div className="mb-6">
          <DirectoryPagination
            page={directoryPage}
            visibleCount={profiles.length}
            loading={directoryLoading}
            error={directoryError}
            isArabic={isAr}
            ariaLabel={isAr ? 'صفحات إدارة القادة' : 'Leader management pages'}
            onChange={(offset) => void loadDirectoryOffset(offset)}
          />
        </div>
      )}

      {/* SECONDARY SUB-NAVIGATION FOR PAGES CONTENT GROUP */}
      {mainTab === 'pages-content' && (
        <div className="flex flex-wrap items-center gap-2 mb-6 bg-white p-2 rounded-xl border border-[#073D55]/15 shadow-2xs animate-fade-in">
          <span className="text-[11px] font-black text-[#073D55]/70 px-3 uppercase tracking-wider">
            {isAr ? 'الصفحة / المحتوى:' : 'Page / Content:'}
          </span>
          <button
            type="button"
            onClick={() => setContentSubTab('home-content')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              contentSubTab === 'home-content'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">workspace_premium</span>
            <span>{isAr ? 'محتوى الرئيسية' : 'Home Content'}</span>
          </button>

          <button
            type="button"
            onClick={() => setContentSubTab('quotes')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              contentSubTab === 'quotes'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">format_quote</span>
            <span>{isAr ? `مكتبة الأقوال (${quotesList.length})` : `Quotes Library (${quotesList.length})`}</span>
          </button>

          <button
            type="button"
            onClick={() => setContentSubTab('video')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              contentSubTab === 'video'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">movie</span>
            <span>{isAr ? 'فيديو البرنامج' : 'Embedded Video'}</span>
          </button>

          <button
            type="button"
            onClick={() => setContentSubTab('about-us')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              contentSubTab === 'about-us'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">edit_note</span>
            <span>{isAr ? 'عن البرنامج' : 'About Us Page'}</span>
          </button>

          <button
            type="button"
            onClick={() => setContentSubTab('contact-us')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              contentSubTab === 'contact-us'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">contact_support</span>
            <span>{isAr ? 'اتصل بنا والروابط' : 'Contact Us & Links'}</span>
          </button>

          <button
            type="button"
            onClick={() => setContentSubTab('avatar-styles')}
            className={`py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
              contentSubTab === 'avatar-styles'
                ? 'bg-[#3AA5AF] text-[#073D55] font-black shadow-xs'
                : 'text-[#073D55] hover:bg-[#F4FAFC]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base">face</span>
            <span>{isAr ? 'خيارات الرمز الافتراضي' : 'Default Avatar Options'}</span>
          </button>
        </div>
      )}

      {/* GROUP 2 - SUB-TAB: ROLE & ACCESS MANAGEMENT */}
      {mainTab === 'leaders-mgmt' && leadersSubTab === 'roles' && (
        <div className="space-y-8 animate-fade-in">
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-[#073D55]/15 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-amber-500 text-2xl">admin_panel_settings</span>
                  <span>{isAr ? 'نظام الصلاحيات وتوزيع الأدوار (6 مستويات)' : '6-Tier Role-Based Access Control (RBAC)'}</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-1">
                  {isAr
                    ? 'اختر الدور النشط لاختبار صلاحيات الوصول الخاصة بكل رتبة وظيفية ومعاينة الشاشات كما يراها المستخدم'
                    : 'Select your active role to preview access rights, confidential notes, attendance controls, and profile completeness rules.'}
                </p>
              </div>

              <div className="px-4 py-2 bg-slate-100 rounded-xl border border-slate-200 text-xs font-bold text-[#073D55] flex items-center gap-2 self-start md:self-auto shadow-2xs">
                <span>{isAr ? 'الدور الفعال حالياً:' : 'Active Role:'}</span>
                <span
                  className="uppercase px-2.5 py-0.5 rounded font-black text-[11px] border"
                  style={{
                    backgroundColor: currentRoleDef.bgColor,
                    color: currentRoleDef.color,
                    borderColor: currentRoleDef.borderColor,
                  }}
                >
                  {isAr ? currentRoleDef.badgeAr : currentRoleDef.badgeEn}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
              {ALL_USER_ROLES.map((roleKey) => {
                const rDef = getRoleDefinition(roleKey);
                const isSelected = userRole === roleKey || (userRole === 'admin' && roleKey === 'master_admin');

                return (
                  <div
                    key={roleKey}
                    aria-disabled="true"
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-4 ${
                      isSelected
                        ? 'border-[#073D55] bg-teal-50/40 shadow-lg ring-2 ring-[#3AA5AF]/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 shadow-xs'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-xs"
                          style={{ backgroundColor: rDef.bgColor, color: rDef.color }}
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-2xl">{rDef.icon}</span>
                        </div>
                        <span
                          className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border"
                          style={{
                            backgroundColor: rDef.bgColor,
                            color: rDef.color,
                            borderColor: rDef.borderColor,
                          }}
                        >
                          {isAr ? rDef.badgeAr : rDef.badgeEn}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-bold text-sm text-[#073D55]">
                          {isAr ? rDef.titleAr : rDef.titleEn}
                        </h3>
                        <p className="text-[11px] text-[#778C8E] mt-1 leading-relaxed">
                          {isAr ? rDef.descriptionAr : rDef.descriptionEn}
                        </p>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-100 text-[11px] font-semibold text-[#073D55]">
                        <div className="flex items-center gap-2">
                          <span aria-hidden="true" className={`material-symbols-outlined text-sm ${rDef.canAdjustAttendance ? 'text-emerald-600' : 'text-slate-300'}`}>
                            {rDef.canAdjustAttendance ? 'check_circle' : 'cancel'}
                          </span>
                          <span className={rDef.canAdjustAttendance ? '' : 'text-slate-400 line-through'}>
                            {isAr ? 'تعديل الحضور والغياب' : 'Adjust Attendance'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span aria-hidden="true" className={`material-symbols-outlined text-sm ${rDef.canEditAdminNotes ? 'text-emerald-600' : 'text-slate-300'}`}>
                            {rDef.canEditAdminNotes ? 'check_circle' : 'cancel'}
                          </span>
                          <span className={rDef.canEditAdminNotes ? '' : 'text-slate-400 line-through'}>
                            {isAr ? 'الملاحظات السرية للإدارة' : 'Confidential Admin Notes'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span aria-hidden="true" className={`material-symbols-outlined text-sm ${rDef.canSeeTrainerNotes ? 'text-emerald-600' : 'text-slate-300'}`}>
                            {rDef.canSeeTrainerNotes ? 'check_circle' : 'cancel'}
                          </span>
                          <span className={rDef.canSeeTrainerNotes ? '' : 'text-slate-400 line-through'}>
                            {isAr ? 'ملاحظات المدربين والمرافقين' : 'Trainer Notes'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span aria-hidden="true" className={`material-symbols-outlined text-sm ${rDef.canApproveAccounts ? 'text-emerald-600' : 'text-slate-300'}`}>
                            {rDef.canApproveAccounts ? 'check_circle' : 'cancel'}
                          </span>
                          <span className={rDef.canApproveAccounts ? '' : 'text-slate-400 line-through'}>
                            {isAr ? 'اعتماد الحسابات وقبول القادة' : 'Approve Accounts'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span aria-hidden="true" className={`material-symbols-outlined text-sm ${rDef.requiresFullProfile ? 'text-[#3AA5AF]' : 'text-slate-400'}`}>
                            {rDef.requiresFullProfile ? 'fact_check' : 'person'}
                          </span>
                          <span className={rDef.requiresFullProfile ? 'text-[#073D55] font-bold' : 'text-slate-500'}>
                            {rDef.requiresFullProfile
                              ? (isAr ? 'الملف الكامل (16 قسماً + % الإنجاز)' : 'Full 16 Sections + Completion %')
                              : (isAr ? 'المعلومات الشخصية فقط (بدون نسبة)' : 'Personal Info Only (No %)')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();

                      }}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-[#073D55] text-white font-black shadow-xs'
                          : 'bg-slate-100 text-[#073D55] hover:bg-slate-200'
                      }`}
                    >
                      {isSelected
                        ? (isAr ? '✓ الدور المفعّل حالياً' : '✓ Active Role')
                        : (isAr ? `تفعيل دور ${rDef.shortTitleAr}` : `Role: ${rDef.shortTitleEn}`)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SUPER ADMIN ROLE PROMOTION CONSOLE */}
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-[#073D55]/15 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600">
                    <span aria-hidden="true" className="material-symbols-outlined text-xl">workspace_premium</span>
                  </span>
                  <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55]">
                    {isAr ? 'لوحة ترقية وتعيين مدراء النظام (Super Admin Promotion)' : 'Super Admin Role & Admin Promotion Console'}
                  </h2>
                </div>
                <p className="text-xs text-[#778C8E] mt-1">
                  {isAr
                    ? 'يحق للمسؤول العام (Super Admin) ترقية أي مستخدم أو قائد إلى رتبة مسؤول نظام أو مسؤول فرع وتعيين الصلاحيات الإدارية الكاملة.'
                    : 'Super Admins can promote users to System Admin / Center Admin, assign specific leadership roles, and manage access levels.'}
                </p>
              </div>

              {!isSuperAdmin && (
                <div className="px-3.5 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-bold flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">lock</span>
                  <span>{isAr ? 'متاح فقط للمسؤول العام' : 'Super Admin Only'}</span>
                </div>
              )}
            </div>

            {/* Notification Toast */}
            {roleUpdateNotice && (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-xs font-bold flex items-center justify-between shadow-xs animate-fade-in">
                <div className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-emerald-600 text-base">verified</span>
                  <span>{roleUpdateNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRoleUpdateNotice(null)}
                  className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
            )}

            {/* Summary Statistics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {(() => {
                // Counted by the server across the whole visible roster. Tallying the
                // loaded page instead made these tiles shrink as an administrator paged
                // or searched, which read as people disappearing from the programme.
                const roleCounts = directoryPage.summary.roleCounts;
                const superAdminsCount = roleCounts.master_admin;
                const centerAdminsCount = roleCounts.system_admin;
                const trainersCount = roleCounts.trainer;
                const leadersCount = roleCounts.leader;
                const othersCount = roleCounts.volunteer + roleCounts.guest;

                return (
                  <>
                    <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl">
                      <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                        {isAr ? 'المسؤول العام' : 'Super Admins'}
                      </div>
                      <div className="text-xl font-black text-amber-900 mt-0.5">{superAdminsCount}</div>
                    </div>

                    <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl">
                      <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">
                        {isAr ? 'مدراء المراكز' : 'Center Admins'}
                      </div>
                      <div className="text-xl font-black text-blue-900 mt-0.5">{centerAdminsCount}</div>
                    </div>

                    <div className="p-3 bg-teal-50/60 border border-teal-200 rounded-xl">
                      <div className="text-[10px] font-bold text-teal-800 uppercase tracking-wider">
                        {isAr ? 'المدربون' : 'Trainers'}
                      </div>
                      <div className="text-xl font-black text-teal-900 mt-0.5">{trainersCount}</div>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <div className="text-[10px] font-bold text-[#073D55] uppercase tracking-wider">
                        {isAr ? 'القادة' : 'Leaders'}
                      </div>
                      <div className="text-xl font-black text-[#073D55] mt-0.5">{leadersCount}</div>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl col-span-2 sm:col-span-1">
                      <div className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider">
                        {isAr ? 'متطوعون وزوار' : 'Volunteers / Guests'}
                      </div>
                      <div className="text-xl font-black text-[#778C8E] mt-0.5">{othersCount}</div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                {(['all', 'admins', 'leaders', 'trainers', 'volunteers'] as const).map((tabKey) => {
                  const isActive = roleFilterTab === tabKey;
                  const labels = {
                    all: isAr ? 'الكل' : 'All Users',
                    admins: isAr ? 'المدراء' : 'Admins',
                    leaders: isAr ? 'القادة' : 'Leaders',
                    trainers: isAr ? 'المدربون' : 'Trainers',
                    volunteers: isAr ? 'المتطوعون' : 'Volunteers',
                  };

                  return (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => setRoleFilterTab(tabKey)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#073D55] text-white shadow-2xs'
                          : 'bg-slate-100 text-[#073D55] hover:bg-slate-200'
                      }`}
                    >
                      {labels[tabKey]}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64">
                <span aria-hidden="true" className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                  search
                </span>
                <input
                  type="text"
                  value={roleSearchTerm}
                  onChange={(e) => setRoleSearchTerm(e.target.value)}
                  placeholder={isAr ? 'بحث بالاسم أو البريد أو المدينة...' : 'Search by name, email, city...'}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>
            </div>

            {/* User Account Promotion Cards List */}
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {(() => {
                const filtered = profiles.filter((p) => {
                  const currentRole = p.role || 'leader';

                  // Tab Filter
                  if (roleFilterTab === 'admins' && !(currentRole === 'master_admin' || currentRole === 'system_admin')) {
                    return false;
                  }
                  if (roleFilterTab === 'leaders' && currentRole !== 'leader') {
                    return false;
                  }
                  if (roleFilterTab === 'trainers' && currentRole !== 'trainer') {
                    return false;
                  }
                  if (roleFilterTab === 'volunteers' && !(currentRole === 'volunteer' || currentRole === 'guest')) {
                    return false;
                  }

                  // Search Filter
                  if (roleSearchTerm.trim()) {
                    const q = roleSearchTerm.toLowerCase();
                    const name = (p.fullName || `${p.name || ''} ${p.surname || ''}`).toLowerCase();
                    const email = (p.email || '').toLowerCase();
                    const city = (p.city || '').toLowerCase();
                    const natId = (p.nationalId || '').toLowerCase();
                    return name.includes(q) || email.includes(q) || city.includes(q) || natId.includes(q);
                  }

                  return true;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="p-8 text-center text-slate-400 text-xs font-semibold">
                      {isAr ? 'لا يوجد مستخدمون مطابقون لمعايير البحث' : 'No users match the search criteria.'}
                    </div>
                  );
                }

                return filtered.map((p) => {
                  const currentRole = p.role || 'leader';
                  const rDef = getRoleDefinition(currentRole);
                  const fullName = p.fullName || `${p.name || ''} ${p.surname || ''}`.trim() || 'Leader';
                  const isOwner = p.id === 'lead-owner-hcct';
                  const isUserAdmin = currentRole === 'master_admin' || currentRole === 'system_admin';

                  return (
                    <div
                      key={p.id}
                      className="p-4 bg-white hover:bg-slate-50/80 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      {/* User Info */}
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl p-0.5 bg-gradient-to-br from-[#3AA5AF] to-white border border-[#3AA5AF]/30 shadow-2xs shrink-0 overflow-hidden relative">
                          <LeaderAvatar
                            photo={p.photo}
                            gender={p.gender}
                            alt={fullName}
                            className="w-full h-full rounded-[9px]"
                            imgClassName="w-full h-full rounded-[9px] object-cover object-top"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#073D55] truncate">{fullName}</span>
                            {isOwner && (
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded text-[9px] font-black uppercase flex items-center gap-1 shrink-0">
                                👑 {isAr ? 'المالك الرئيسي' : 'System Owner'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#778C8E] flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                            <span>{p.email || 'No email'}</span>
                            <span>•</span>
                            <span className="font-semibold text-[#073D55]">{p.city || 'No City'}</span>
                            {p.group && (
                              <>
                                <span>•</span>
                                <span className="font-mono text-[#3AA5AF] font-bold">{p.group}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Role Promotion Actions */}
                      <div className="flex items-center gap-3 self-end md:self-auto shrink-0">
                        {/* Current Role Badge */}
                        <div
                          className="px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 border"
                          style={{
                            backgroundColor: rDef.bgColor,
                            color: rDef.color,
                            borderColor: rDef.borderColor,
                          }}
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-sm">{rDef.icon}</span>
                          <span>{isAr ? rDef.badgeAr : rDef.badgeEn}</span>
                        </div>

                        {/* Super Admin Promotion Controls */}
                        {isSuperAdmin && !isOwner ? (
                          <div className="flex items-center gap-2">
                            {/* Role Select Dropdown */}
                            <select
                              value={currentRole}
                              onChange={(e) => handlePromoteUser(p.id, e.target.value as UserRole)}
                              className="text-xs font-bold text-[#073D55] bg-slate-50 border border-[#073D55]/20 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#3AA5AF] cursor-pointer"
                            >
                              <option value="master_admin">⭐ {isAr ? 'المسؤول العام (Super Admin)' : 'Master Admin (Super Admin)'}</option>
                              <option value="system_admin">🛡️ {isAr ? 'مدير نظام / مركز (Admin)' : 'System Admin (Center Admin)'}</option>
                              <option value="trainer">🎓 {isAr ? 'مدرب ومرافق (Trainer)' : 'Trainer / Facilitator'}</option>
                              <option value="leader">🎖️ {isAr ? 'قائد معتمد (Leader)' : 'Leader'}</option>
                              <option value="volunteer">🤝 {isAr ? 'متطوع (Volunteer)' : 'Volunteer'}</option>
                              <option value="guest">👤 {isAr ? 'زائر (Guest)' : 'Guest'}</option>
                            </select>

                            {/* Quick Action Button */}
                            {!isUserAdmin ? (
                              <button
                                type="button"
                                onClick={() => handlePromoteUser(p.id, 'system_admin')}
                                className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-black uppercase rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
                                title={isAr ? 'ترقية مباشرة إلى مسؤول نظام' : 'Promote to Admin'}
                              >
                                <span aria-hidden="true" className="material-symbols-outlined text-sm">upgrade</span>
                                <span>{isAr ? 'ترقية لمدير' : 'Promote to Admin'}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handlePromoteUser(p.id, 'leader')}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-bold rounded-lg border border-slate-200 hover:border-rose-300 flex items-center gap-1 transition-all cursor-pointer"
                                title={isAr ? 'تخفيض إلى قائد' : 'Demote to Leader'}
                              >
                                <span aria-hidden="true" className="material-symbols-outlined text-sm">remove_moderator</span>
                                <span>{isAr ? 'إلغاء الإدارة' : 'Demote'}</span>
                              </button>
                            )}
                          </div>
                        ) : isOwner ? (
                          <div className="text-[11px] text-slate-400 font-semibold px-2 py-1 bg-slate-50 rounded-lg border border-slate-200">
                            {isAr ? 'حساب محمي وغير قابل للتعديل' : 'Protected Account'}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: LEADERSHIP QUOTES MANAGEMENT */}
      {mainTab === 'pages-content' && contentSubTab === 'quotes' && (
        <div className="space-y-8 animate-fade-in">
          {/* Header */}
          <div className="bg-white p-6 rounded-2xl border border-[#073D55]/15 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">format_quote</span>
                <span>Manage Leadership & Scripture Quotes</span>
              </h2>
              <p className="text-xs text-[#778C8E] mt-1">
                Add, edit, or remove quotes displayed in the homepage reflections slider.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowResetQuotesConfirm(true)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-[#073D55] border border-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base text-amber-600">restart_alt</span>
                <span>Restore Default Quotes</span>
              </button>
            </div>
          </div>

          {quotesSavedNotice && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center gap-2 text-emerald-800 text-xs font-bold animate-fade-in">
              <span aria-hidden="true" className="material-symbols-outlined text-emerald-600">check_circle</span>
              <span>Quotes library updated! Changes are live on the homepage slider.</span>
            </div>
          )}

          {/* CONFIRM DELETE MODAL */}
          {quoteToDelete && (
            <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4 animate-scale-up">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                  <span aria-hidden="true" className="material-symbols-outlined text-2xl">delete_forever</span>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-base">
                    Delete Quote?
                  </h3>
                  <p className="text-xs text-slate-600 font-serif italic line-clamp-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    "{quoteToDelete.quote}"
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Are you sure you want to remove this quote by <span className="font-bold text-[#073D55]">{quoteToDelete.author}</span> from the leadership quotes library?
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setQuoteToDelete(null)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmDeleteQuote}
                    className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">delete</span>
                    <span>Confirm Delete</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CONFIRM RESET DEFAULT QUOTES MODAL */}
          {showResetQuotesConfirm && (
            <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-amber-200 space-y-4 animate-scale-up">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                  <span aria-hidden="true" className="material-symbols-outlined text-2xl">restart_alt</span>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-base">
                    Restore Default Quotes?
                  </h3>
                  <p className="text-xs text-slate-600">
                    This will replace your custom edits and reset the quotes library back to the original default collection (13 quotes).
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowResetQuotesConfirm(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmResetQuotesToDefault}
                    className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#073D55] bg-amber-400 hover:bg-amber-300 rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">restart_alt</span>
                    <span>Restore Defaults</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ADD NEW QUOTE FORM */}
          <div className="bg-white p-6 rounded-2xl border border-[#073D55]/15 shadow-sm space-y-4">
            <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] flex items-center gap-2 border-b border-slate-100 pb-3">
              <span aria-hidden="true" className="material-symbols-outlined text-amber-500">add_circle</span>
              <span>Add New Quote</span>
            </h3>

            <form onSubmit={handleAddQuote} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#073D55] mb-1">
                  Quote Text <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={newQuoteText}
                  onChange={(e) => setNewQuoteText(e.target.value)}
                  placeholder="e.g., A leader is one who knows the way, goes the way, and shows the way."
                  className="w-full p-3 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#073D55] mb-1">
                    Author / Citation <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newQuoteAuthor}
                    onChange={(e) => setNewQuoteAuthor(e.target.value)}
                    placeholder="e.g., John C. Maxwell or (Mark 10:43-44, NIV)"
                    className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#073D55] mb-1">
                    Category Tag
                  </label>
                  <input
                    type="text"
                    value={newQuoteCategory}
                    onChange={(e) => setNewQuoteCategory(e.target.value)}
                    placeholder="e.g., Servant Leadership"
                    className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#073D55] bg-[#F8FCFD] p-2.5 border border-[#073D55]/20 rounded-xl w-full">
                    <input
                      type="checkbox"
                      checked={newQuoteIsBiblical}
                      onChange={(e) => setNewQuoteIsBiblical(e.target.checked)}
                      className="w-4 h-4 text-[#3AA5AF] rounded border-slate-300 focus:ring-[#3AA5AF]"
                    />
                    <span>Biblical Scripture Quote (✝)</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">add</span>
                  <span>Add Quote to Library</span>
                </button>
              </div>
            </form>
          </div>

          {/* EDIT QUOTE MODAL IF EDITING */}
          {editingQuote && (
            <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#073D55]/10 space-y-4 animate-scale-up">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-base flex items-center gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">edit</span>
                    <span>Edit Quote</span>
                  </h3>
                  <button
                    onClick={() => setEditingQuote(null)}
                    className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer p-1"
                  >
                    &times;
                  </button>
                </div>

                <form onSubmit={handleUpdateQuote} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">
                      Quote Text <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={editingQuote.quote}
                      onChange={(e) => setEditingQuote({ ...editingQuote, quote: e.target.value })}
                      className="w-full p-3 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#073D55] mb-1">
                        Author / Citation <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={editingQuote.author}
                        onChange={(e) => setEditingQuote({ ...editingQuote, author: e.target.value })}
                        className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#073D55] mb-1">
                        Category Tag
                      </label>
                      <input
                        type="text"
                        value={editingQuote.category}
                        onChange={(e) => setEditingQuote({ ...editingQuote, category: e.target.value })}
                        className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#073D55] bg-[#F8FCFD] p-2.5 border border-[#073D55]/20 rounded-xl">
                    <input
                      type="checkbox"
                      checked={!!editingQuote.isBiblical}
                      onChange={(e) => setEditingQuote({ ...editingQuote, isBiblical: e.target.checked })}
                      className="w-4 h-4 text-[#3AA5AF] rounded border-slate-300 focus:ring-[#3AA5AF]"
                    />
                    <span>Biblical Scripture Quote (✝)</span>
                  </label>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setQuoteToDelete(editingQuote);
                      }}
                      className="px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-base">delete</span>
                      <span>Delete</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingQuote(null)}
                        className="px-4 py-2 text-xs text-slate-500 hover:text-slate-700 font-bold cursor-pointer rounded-xl hover:bg-slate-100 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-[#3AA5AF] hover:bg-[#48b9c4] text-[#073D55] text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer font-bold shadow-xs transition-all flex items-center gap-1.5"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                        <span>Save Changes</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* EXISTING QUOTES LIST */}
          <div className="bg-white p-6 rounded-2xl border border-[#073D55]/15 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">format_list_bulleted</span>
                <span>Active Quotes Library ({quotesList.length})</span>
              </h3>

              <div className="w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Search quotes or authors..."
                  value={quoteSearch}
                  onChange={(e) => setQuoteSearch(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quotesList
                .filter(
                  (q) =>
                    q.quote.toLowerCase().includes(quoteSearch.toLowerCase()) ||
                    q.author.toLowerCase().includes(quoteSearch.toLowerCase()) ||
                    q.category.toLowerCase().includes(quoteSearch.toLowerCase())
                )
                .map((q) => (
                  <div
                    key={q.id}
                    className="p-4 bg-[#F8FCFD] border border-[#073D55]/15 rounded-2xl flex flex-col justify-between space-y-3 relative hover:border-[#3AA5AF] transition-all shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                            q.isBiblical
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-[#3AA5AF]/15 text-[#073D55] border-[#3AA5AF]/30'
                          }`}
                        >
                          {q.isBiblical ? '✝ ' : ''}
                          {q.category}
                        </span>

                        {/* Always visible, crisp action buttons */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingQuote(q)}
                            className="px-2.5 py-1 bg-white hover:bg-[#073D55] text-[#073D55] hover:text-white border border-[#073D55]/20 hover:border-[#073D55] rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                            title="Edit Quote"
                          >
                            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">edit</span>
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuoteToDelete(q)}
                            className="px-2.5 py-1 bg-white hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                            title="Delete Quote"
                          >
                            <span aria-hidden="true" className="material-symbols-outlined text-sm">delete</span>
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-[#073D55] font-serif leading-relaxed pt-1">
                        "{q.quote}"
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#073D55]/10 flex items-center justify-between text-[11px] font-bold text-amber-900">
                      <span>— {q.author}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* GROUP 1 - MAIN TAB: VISUAL DASHBOARD & STATISTICS */}
      {mainTab === 'statistics' && (
        <React.Suspense fallback={<p role="status">{isAr ? 'جارٍ تحميل الإحصائيات…' : 'Loading statistics…'}</p>}>
          <AdminDashboard profiles={profiles} groups={groups} summary={directoryPage.summary} />
        </React.Suspense>
      )}

      {/* GROUP 2 - SUB-TAB: LEADER APPROVALS */}
      {mainTab === 'leaders-mgmt' && leadersSubTab === 'approvals' && (
        <div className="space-y-8 animate-fade-in">
          {/* Stats Summary Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-xl border border-amber-300 bg-amber-50/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-extrabold text-amber-700 tracking-wider">Awaiting Approval</span>
                <p className="text-2xl font-black text-amber-900">{directoryPage.summary.statusCounts.pending}</p>
              </div>
              <span aria-hidden="true" className="material-symbols-outlined text-amber-500 text-3xl">pending_actions</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-300 bg-emerald-50/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-extrabold text-emerald-700 tracking-wider">Approved Leaders</span>
                <p className="text-2xl font-black text-emerald-900">{directoryPage.summary.statusCounts.approved}</p>
              </div>
              <span aria-hidden="true" className="material-symbols-outlined text-emerald-500 text-3xl">verified</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-extrabold text-rose-700 tracking-wider">Rejected Submissions</span>
                <p className="text-2xl font-black text-rose-900">{directoryPage.summary.statusCounts.rejected}</p>
              </div>
              <span aria-hidden="true" className="material-symbols-outlined text-rose-400 text-3xl">cancel</span>
            </div>
          </div>

          {/* Pending Applications Section */}
          <div className="space-y-6">
            <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-amber-500">rate_review</span>
              <span>Pending Registrations ({directoryPage.summary.statusCounts.pending})</span>
            </h2>

            {pendingProfiles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {pendingProfiles.map((p) => {
                  const displayName = p.fullName || `${p.name} ${p.surname}`.trim();
                  const completionPct = p.completionPercentage ?? 100;
                  return (
                    <div
                      key={p.id}
                      className="relative bg-white rounded-2xl border-2 border-amber-300 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow overflow-hidden"
                    >
                      {/* Card Border Progress Stroke */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-10">
                        <rect
                          x="1.5"
                          y="1.5"
                          width="calc(100% - 3px)"
                          height="calc(100% - 3px)"
                          rx="16"
                          ry="16"
                          fill="none"
                          stroke="#073D55"
                          strokeOpacity="0.08"
                          strokeWidth="3"
                        />
                        <rect
                          x="1.5"
                          y="1.5"
                          width="calc(100% - 3px)"
                          height="calc(100% - 3px)"
                          rx="16"
                          ry="16"
                          fill="none"
                          stroke={completionPct === 100 ? '#3AA5AF' : completionPct >= 70 ? '#3AA5AF' : '#F59E0B'}
                          strokeWidth="3"
                          pathLength="100"
                          strokeDasharray="100"
                          strokeDashoffset={100 - completionPct}
                          strokeLinecap="round"
                          className="transition-all duration-700 ease-out"
                        />
                      </svg>
                      <div>
                        {/* Header with City Badge */}
                        <div className="flex justify-between items-start gap-4 mb-4">
                          <div className="flex gap-3 items-center">
                            <div className="w-16 h-16 aspect-square rounded-xl p-0.5 bg-gradient-to-br from-[#3AA5AF] to-white border border-[#3AA5AF]/30 shadow-xs shrink-0 overflow-hidden">
                              <LeaderAvatar
                                photo={p.photo}
                                gender={p.gender}
                                alt={displayName}
                                className="w-full h-full rounded-[10px]"
                                imgClassName="w-full h-full rounded-[10px] object-cover object-top contrast-[1.04] saturate-[1.05] brightness-[1.02] bg-gradient-to-br from-[#3AA5AF] to-white"
                              />
                            </div>
                            <div>
                              <h3 className="font-['Cinzel'] font-bold text-lg text-[#073D55]">{displayName}</h3>
                              <span className="text-xs font-semibold text-[#3AA5AF]">{p.city}{p.group ? `, ${p.group}` : ''}</span>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider rounded-full flex items-center gap-1 border border-amber-300">
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                            <span>Pending</span>
                          </span>
                        </div>

                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-2 text-xs bg-[#F4FAFC] p-3 rounded-xl border border-[#073D55]/10 mb-4">
                          <div>
                            <span className="text-[10px] uppercase text-[#778C8E] font-bold block">Email</span>
                            <span className="font-semibold text-[#073D55] truncate block">{p.email || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-[#778C8E] font-bold block">Mobile</span>
                            <span className="font-semibold text-[#073D55] font-mono block">{p.mobileWhatsapp || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-[#778C8E] font-bold block">City</span>
                            <span className="font-semibold text-[#073D55] block">{p.city || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-[#778C8E] font-bold block mb-0.5">Assign Group</span>
                            <select
                              value={p.group || ''}
                              onChange={(e) => onUpdateProfileGroup(p.id, e.target.value)}
                              className="w-full text-xs font-bold text-[#073D55] bg-white border border-[#073D55]/20 rounded-md px-1.5 py-0.5 font-mono focus:outline-none focus:border-[#3AA5AF]"
                            >
                              <option value="">No Group</option>
                              {groups.map((g) => (
                                <option key={g} value={g}>{g}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="pt-3 border-t border-[#073D55]/10 flex items-center justify-between gap-3">
                        <button
                          onClick={() => onSelectProfile(p.id)}
                          className="text-xs font-bold text-[#073D55] hover:text-[#3AA5AF] underline uppercase tracking-wider"
                        >
                          View Full Details
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onRejectProfile(p.id)}
                            className="px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => onApproveProfile(p.id)}
                            className="px-4 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg text-xs font-bold uppercase tracking-wider shadow-xs transition-colors flex items-center gap-1"
                          >
                            <span aria-hidden="true" className="material-symbols-outlined text-sm">check</span>
                            <span>Approve</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white p-8 rounded-2xl border border-[#073D55]/15 text-center">
                <span aria-hidden="true" className="material-symbols-outlined text-emerald-500 text-4xl mb-2">task_alt</span>
                <h3 className="font-bold text-base text-[#073D55] font-['Cinzel']">All Submissions Reviewed</h3>
                <p className="text-xs text-[#778C8E] mt-1">There are currently no leader sign-up applications pending admin approval.</p>
              </div>
            )}
          </div>

          {/* Official Credentials Master Database (Table Sheet View) */}
          <div className="space-y-4 pt-6 border-t border-[#073D55]/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">table_chart</span>
                  <span>Master Leaders Credentials Directory</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  Restricted administrator sheet containing identity records, group assignments, and Leader of the Month designations.
                </p>
              </div>

              <span className="text-xs bg-[#073D55] text-white px-3 py-1.5 rounded-lg font-bold font-mono self-start sm:self-auto">
                Total Records: {profiles.length}
              </span>
            </div>

            {/* Leader of the Month Quick Selector Bar */}
            <div className="bg-white p-4 rounded-2xl border border-[#3AA5AF]/30 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <LeaderBadgeIcon className="w-5 h-8 shrink-0" />
                  <div>
                    <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55]">
                      Leader of the Month Quick Selector
                    </h3>
                    <p className="text-[11px] text-[#778C8E]">
                      Designate leaders directly using the drop list below or click the toggle switches in the directory table rows.
                    </p>
                  </div>
                </div>
                {lotmSavedNotice && (
                  <span className="px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold rounded-lg flex items-center gap-1 animate-fade-in">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">workspace_premium</span>
                    <span>Leader of the Month Updated!</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-[#F4FAFC] p-3 rounded-xl border border-[#073D55]/10">
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-bold uppercase text-[#073D55] mb-1">
                    Select Leader from Table List
                  </label>
                  <select
                    value={selectedLotmLeaderId}
                    onChange={(e) => setSelectedLotmLeaderId(e.target.value)}
                    className="w-full text-xs font-bold text-[#073D55] bg-white border border-[#073D55]/20 rounded-lg p-2 focus:border-[#3AA5AF] focus:outline-none cursor-pointer"
                  >
                    <option value="">-- Choose Leader from Directory --</option>
                    {profiles.map((p) => {
                      const isLotm = Boolean(
                        p.isCurrentLeaderOfTheMonth ||
                        siteSettings.currentLeadersOfTheMonth?.[p.city || 'Aleppo'] === p.id ||
                        siteSettings.currentLeadersOfTheMonth?.[p.id] === p.id ||
                        p.leaderOfTheMonthBadges?.some((b) => b.isCurrent) ||
                        siteSettings.leaderOfTheMonthHistory?.some((h) => h.profileId === p.id && h.isCurrent)
                      );
                      return (
                        <option key={p.id} value={p.id}>
                          {p.fullName || `${p.name} ${p.surname}`} ({p.city || 'Aleppo'}) {isLotm ? '⭐ [Active LOTM]' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase text-[#073D55] mb-1">
                    Month / Period Drop List
                  </label>
                  <select
                    value={lotmMonthYear}
                    onChange={(e) => setLotmMonthYear(e.target.value)}
                    className="w-full text-xs font-mono font-bold text-[#073D55] bg-white border border-[#073D55]/20 rounded-lg p-2 focus:border-[#3AA5AF] focus:outline-none cursor-pointer"
                  >
                    <option value="August 2026">August 2026</option>
                    <option value="September 2026">September 2026</option>
                    <option value="October 2026">October 2026</option>
                    <option value="November 2026">November 2026</option>
                    <option value="December 2026">December 2026</option>
                    <option value="January 2027">January 2027</option>
                    <option value="February 2027">February 2027</option>
                    <option value="March 2027">March 2027</option>
                    <option value="April 2027">April 2027</option>
                    <option value="May 2027">May 2027</option>
                    <option value="June 2027">June 2027</option>
                    <option value="July 2027">July 2027</option>
                  </select>
                </div>

                <div className="sm:col-span-3 flex items-end h-full pt-4 sm:pt-0">
                  {selectedLotmLeaderId ? (
                    (() => {
                      const selP = profiles.find((p) => p.id === selectedLotmLeaderId);
                      const isSelectedLotm = Boolean(
                        selP?.isCurrentLeaderOfTheMonth ||
                        siteSettings.currentLeadersOfTheMonth?.[selP?.city || 'Aleppo'] === selectedLotmLeaderId ||
                        siteSettings.currentLeadersOfTheMonth?.[selectedLotmLeaderId] === selectedLotmLeaderId ||
                        selP?.leaderOfTheMonthBadges?.some((b) => b.isCurrent) ||
                        siteSettings.leaderOfTheMonthHistory?.some((h) => h.profileId === selectedLotmLeaderId && h.isCurrent)
                      );

                      return (
                        <button
                          type="button"
                          onClick={() => handleToggleLeaderOfTheMonth(selectedLotmLeaderId, !isSelectedLotm, lotmMonthYear, lotmCitation)}
                          className={`w-full py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                            isSelectedLotm
                              ? 'bg-rose-600 hover:bg-rose-700 text-white'
                              : 'bg-amber-400 hover:bg-amber-500 text-[#073D55]'
                          }`}
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-sm">
                            {isSelectedLotm ? 'toggle_off' : 'toggle_on'}
                          </span>
                          <span>{isSelectedLotm ? 'Remove LOTM' : 'Set LOTM'}</span>
                        </button>
                      );
                    })()
                  ) : (
                    <div className="w-full text-[11px] text-[#778C8E] italic text-center py-2 bg-white rounded-lg border border-[#073D55]/10">
                      Select a leader above
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#073D55]/15 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1200px]">
                  <thead>
                    <tr className="bg-[#073D55] text-white text-[11px] font-bold uppercase tracking-wider">
                      <th scope="col" className="p-3.5 pl-5">Leader Name</th>
                      <th scope="col" className="p-3.5">Parents</th>
                      <th scope="col" className="p-3.5">Birth Details</th>
                      <th scope="col" className="p-3.5">Gender</th>
                      <th scope="col" className="p-3.5">National ID</th>
                      <th scope="col" className="p-3.5">Contact Info</th>
                      <th scope="col" className="p-3.5">City</th>
                      <th scope="col" className="p-3.5">Group Assignment</th>
                      <th scope="col" className="p-3.5 min-w-[140px]">Role / Admin Status</th>
                      <th scope="col" className="p-3.5">Status</th>
                      <th scope="col" className="p-3.5 text-center min-w-[150px]">Leader of Month</th>
                      <th scope="col" className="p-3.5 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#073D55]/10 text-xs text-[#073D55]">
                    {profiles.map((p) => {
                      const firstName = p.name || p.fullName?.split(' ')[0] || '';
                      const surname = p.surname || p.fullName?.split(' ').slice(1).join(' ') || '';
                      const fullName = p.fullName || `${firstName} ${surname}`.trim();

                      const isLotm = Boolean(
                        p.isCurrentLeaderOfTheMonth ||
                        siteSettings.currentLeadersOfTheMonth?.[p.city || 'Aleppo'] === p.id ||
                        siteSettings.currentLeadersOfTheMonth?.[p.id] === p.id ||
                        p.leaderOfTheMonthBadges?.some((b) => b.isCurrent) ||
                        siteSettings.leaderOfTheMonthHistory?.some((h) => h.profileId === p.id && h.isCurrent)
                      );

                      const currentBadge =
                        p.leaderOfTheMonthBadges?.find((b) => b.isCurrent) ||
                        siteSettings.leaderOfTheMonthHistory?.find((h) => h.profileId === p.id && h.isCurrent);
                      const leaderMonth = currentBadge?.monthYear || lotmMonthYear || 'August 2026';

                      return (
                        <tr key={p.id} className={`hover:bg-[#F4FAFC] transition-colors ${isLotm ? 'bg-amber-50/20' : ''}`}>
                          <td className="p-3.5 pl-5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl p-0.5 bg-gradient-to-br from-[#3AA5AF] to-white border border-[#3AA5AF]/30 shadow-2xs shrink-0 overflow-hidden relative">
                                <LeaderAvatar
                                  photo={p.photo}
                                  gender={p.gender}
                                  alt={fullName}
                                  className="w-full h-full rounded-[10px]"
                                  imgClassName="w-full h-full rounded-[10px] object-cover object-top contrast-[1.04] saturate-[1.05] brightness-[1.02] bg-gradient-to-br from-[#3AA5AF] to-white"
                                />
                                {isLotm && (
                                  <div className="absolute top-0 right-0 bg-amber-400 text-[#073D55] text-[9px] font-black p-0.5 rounded-bl-md">
                                    ⭐
                                  </div>
                                )}
                              </div>
                              <div>
                                <span className="font-bold text-sm block leading-tight">{fullName}</span>
                                <span className="text-[10px] text-[#778C8E]">{firstName} / {surname}</span>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <span className="block font-semibold">F: {p.fatherName || 'N/A'}</span>
                            <span className="text-[11px] text-[#778C8E]">M: {p.motherName || 'N/A'}</span>
                          </td>

                          <td className="p-3.5">
                            <span className="block font-semibold">{p.birthDate || 'N/A'}</span>
                            <span className="text-[11px] text-[#778C8E]">{p.birthLocation || 'N/A'}</span>
                          </td>

                          <td className="p-3.5 font-semibold">
                            {p.gender || 'N/A'}
                          </td>

                          <td className="p-3.5 font-mono font-bold text-[#073D55]">
                            {p.nationalId || 'N/A'}
                          </td>

                          <td className="p-3.5">
                            <span className="block font-semibold truncate max-w-[180px]">{p.email || 'N/A'}</span>
                            <span className="text-[11px] font-mono text-[#3AA5AF] font-bold">{p.mobileWhatsapp || 'N/A'}</span>
                          </td>

                          <td className="p-3.5 font-bold">
                            {p.city || 'N/A'}
                          </td>

                          <td className="p-3.5">
                            <select
                              value={p.group || ''}
                              onChange={(e) => onUpdateProfileGroup(p.id, e.target.value)}
                              className="text-xs font-bold text-[#073D55] bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg px-2 py-1 font-mono focus:outline-none focus:border-[#3AA5AF]"
                            >
                              <option value="">No Group</option>
                              {groups.map((g) => (
                                <option key={g} value={g}>{g}</option>
                              ))}
                            </select>
                          </td>

                          {/* Role / Admin Status Column */}
                          <td className="p-3.5">
                            {p.id === 'lead-owner-hcct' ? (
                              <span className="px-2 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-md text-[10px] font-black uppercase inline-flex items-center gap-1">
                                👑 {isAr ? 'المالك الرئيسي' : 'System Owner'}
                              </span>
                            ) : isSuperAdmin ? (
                              <select
                                value={p.role || 'leader'}
                                onChange={(e) => handlePromoteUser(p.id, e.target.value as UserRole)}
                                className="text-[11px] font-bold text-[#073D55] bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg px-2 py-1 focus:outline-none focus:border-[#3AA5AF] cursor-pointer"
                              >
                                <option value="master_admin">⭐ {isAr ? 'المسؤول العام' : 'Super Admin'}</option>
                                <option value="system_admin">🛡️ {isAr ? 'مدير نظام' : 'System Admin'}</option>
                                <option value="trainer">🎓 {isAr ? 'مدرب ومرافق' : 'Trainer'}</option>
                                <option value="leader">🎖️ {isAr ? 'قائد معتمد' : 'Leader'}</option>
                                <option value="volunteer">🤝 {isAr ? 'متطوع' : 'Volunteer'}</option>
                                <option value="guest">👤 {isAr ? 'زائر' : 'Guest'}</option>
                              </select>
                            ) : (
                              (() => {
                                const roleKey = p.role || 'leader';
                                const rDef = getRoleDefinition(roleKey);
                                return (
                                  <span
                                    className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border inline-flex items-center gap-1"
                                    style={{
                                      backgroundColor: rDef.bgColor,
                                      color: rDef.color,
                                      borderColor: rDef.borderColor,
                                    }}
                                  >
                                    <span aria-hidden="true" className="material-symbols-outlined text-xs">{rDef.icon}</span>
                                    <span>{isAr ? rDef.badgeAr : rDef.badgeEn}</span>
                                  </span>
                                );
                              })()
                            )}
                          </td>

                          <td className="p-3.5">
                            <span className={`px-2.5 py-1 text-[10px] font-black uppercase rounded-full inline-block ${
                              p.status === 'Approved'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : p.status === 'Pending Approval'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : 'bg-rose-100 text-rose-800 border border-rose-300'
                            }`}>
                              {p.status}
                            </span>
                          </td>

                          {/* Leader of the Month Toggle & Drop List */}
                          <td className="p-3.5 text-center">
                            <div className="flex flex-col items-center justify-center gap-1.5 min-w-[140px]">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleLeaderOfTheMonth(p.id, !isLotm, leaderMonth)}
                                  className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors cursor-pointer focus:outline-none ${
                                    isLotm ? 'bg-amber-400' : 'bg-slate-300'
                                  }`}
                                  title={isLotm ? 'Click to remove Leader of the Month' : 'Click to set as Leader of the Month'}
                                >
                                  <span
                                    className={`inline-block w-4 h-4 transform transition-transform rounded-full bg-white shadow-md ${
                                      isLotm ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                                <span className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                  isLotm ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'text-slate-400'
                                }`}>
                                  {isLotm ? 'Active' : 'Off'}
                                </span>
                              </div>

                              <select
                                value={leaderMonth}
                                onChange={(e) => {
                                  const newM = e.target.value;
                                  handleToggleLeaderOfTheMonth(p.id, true, newM);
                                }}
                                className={`text-[10px] font-mono font-bold rounded-md px-1.5 py-0.5 border focus:outline-none cursor-pointer ${
                                  isLotm
                                    ? 'bg-amber-50 text-amber-900 border-amber-300 font-extrabold'
                                    : 'bg-white text-slate-500 border-slate-200'
                                }`}
                              >
                                <option value="August 2026">August 2026</option>
                                <option value="September 2026">September 2026</option>
                                <option value="October 2026">October 2026</option>
                                <option value="November 2026">November 2026</option>
                                <option value="December 2026">December 2026</option>
                                <option value="January 2027">January 2027</option>
                                <option value="February 2027">February 2027</option>
                                <option value="March 2027">March 2027</option>
                                <option value="April 2027">April 2027</option>
                                <option value="May 2027">May 2027</option>
                                <option value="June 2027">June 2027</option>
                                <option value="July 2027">July 2027</option>
                              </select>
                            </div>
                          </td>

                          <td className="p-3.5 pr-5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => onSelectProfile(p.id)}
                                className="p-1.5 text-[#073D55] hover:text-[#3AA5AF] hover:bg-white rounded-lg border border-[#073D55]/15 transition-colors"
                                title="View Profile Card"
                              >
                                <span aria-hidden="true" className="material-symbols-outlined text-base">visibility</span>
                              </button>

                              {p.status === 'Pending Approval' && (
                                <>
                                  <button
                                    onClick={() => onApproveProfile(p.id)}
                                    className="p-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white rounded-lg border border-emerald-300 transition-colors"
                                    title="Approve"
                                  >
                                    <span aria-hidden="true" className="material-symbols-outlined text-base">check</span>
                                  </button>
                                  <button
                                    onClick={() => onRejectProfile(p.id)}
                                    className="p-1.5 text-rose-700 bg-rose-50 hover:bg-rose-600 hover:text-white rounded-lg border border-rose-300 transition-colors"
                                    title="Reject"
                                  >
                                    <span aria-hidden="true" className="material-symbols-outlined text-base">close</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GROUP 2 - SUB-TAB: GROUP MANAGEMENT */}
      {mainTab === 'leaders-mgmt' && leadersSubTab === 'groups' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-[#073D55]/10">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">groups</span>
                  <span>{isAr ? 'إدارة وإنشاء المجموعات القيادية' : 'Group Creation & Cohort Assignment'}</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  {isAr
                    ? 'صيغة المجموعات معيارية دائماً بتنسيق G00 (مثال: G00، G01، G02). سيتم دمج أي اسم مثل G1 تلقائياً مع G01.'
                    : 'Group names strictly follow the standardized G00 format (e.g., G00, G01, G02). Names like G1 are automatically merged with G01.'}
                </p>
              </div>

              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <form onSubmit={handleCreateGroup} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="e.g. G01, G02 (G00)"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="px-3.5 py-2 border border-[#073D55]/20 rounded-xl text-xs font-bold font-mono uppercase bg-[#F4FAFC] text-[#073D55] focus:outline-none focus:border-[#3AA5AF] w-44 md:w-56"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">add</span>
                    <span>{isAr ? 'إنشاء مجموعة' : 'Create Group'}</span>
                  </button>
                </form>
                {groupFeedbackNotice && (
                  <p className="text-[11px] font-bold text-[#3AA5AF] animate-fade-in">
                    {groupFeedbackNotice}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {groups.map((g) => {
                const assignedLeaders = profiles.filter((p) => normalizeGroupName(p.group) === g);
                return (
                  <div
                    key={g}
                    className="bg-[#F4FAFC] border border-[#3AA5AF]/30 rounded-2xl p-5 relative shadow-2xs hover:border-[#3AA5AF] transition-all"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-base font-black text-[#073D55] bg-white px-3 py-1 rounded-lg border border-[#3AA5AF]/30">
                        {g}
                      </span>
                      <button
                        onClick={() => handleDeleteGroup(g)}
                        className="text-[#778C8E] hover:text-rose-600 transition-colors p-1 rounded-lg hover:bg-rose-50 cursor-pointer"
                        title={`Delete group ${g}`}
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-lg">delete</span>
                      </button>
                    </div>

                    <p className="text-xs text-[#778C8E] mb-3 font-semibold">
                      {assignedLeaders.length} {isAr ? 'قائد معين' : `Leader${assignedLeaders.length !== 1 ? 's' : ''} Assigned`}
                    </p>

                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {assignedLeaders.length > 0 ? (
                        assignedLeaders.map((p) => (
                          <div key={p.id} className="text-xs font-semibold text-[#073D55] flex justify-between items-center bg-white p-1.5 rounded-lg border border-[#073D55]/10">
                            <span className="truncate">{p.fullName}</span>
                            <span className="text-[10px] text-[#3AA5AF] font-bold">{p.city}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-[11px] text-[#778C8E]">{isAr ? 'لا يوجد قادة في هذه المجموعة بعد.' : 'No leaders in this group.'}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: HOME PAGE & LEADER OF THE MONTH MANAGEMENT */}
      {mainTab === 'pages-content' && contentSubTab === 'home-content' && (
        <div className="space-y-8 animate-fade-in">

          {/* 1. Welcoming Phrase Settings */}
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#073D55]/10 pb-4">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">edit_note</span>
                  <span>Landing Page Welcoming Text</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  Customize the title, badge subtitle, and welcoming message displayed on the Home Landing Page.
                </p>
              </div>

              {welcomeSavedNotice && (
                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">check_circle</span>
                  <span>Welcoming Text Saved!</span>
                </span>
              )}
            </div>

            <form onSubmit={handleSaveWelcomeMessage} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  Welcoming Subtitle Badge
                </label>
                <input
                  type="text"
                  value={welcomeSubtitle}
                  onChange={(e) => setWelcomeSubtitle(e.target.value)}
                  placeholder="e.g., Christian Hope Center • Empowering Syrian Leaders"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs font-bold text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  Main Welcoming Title
                </label>
                <input
                  type="text"
                  value={welcomeTitle}
                  onChange={(e) => setWelcomeTitle(e.target.value)}
                  placeholder="e.g., Empowering Christian Leaders for Syria"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-sm font-bold text-[#073D55] font-['Cinzel'] focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  Welcoming Phrase / Message Body
                </label>
                <textarea
                  rows={4}
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  placeholder="Write a welcoming message introducing the program..."
                  className="w-full p-3 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] leading-relaxed focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <fieldset dir="rtl" className="space-y-3 rounded-2xl border border-[#3AA5AF]/30 bg-[#F4FAFC] p-4">
                <legend className="px-2 text-xs font-bold text-[#073D55]">المحتوى العربي للصفحة الرئيسية</legend>
                <label className="block text-xs font-bold text-[#073D55]">الشارة العربية
                  <input type="text" value={welcomeSubtitleAr} onChange={e=>setWelcomeSubtitleAr(e.target.value)} className="mt-1 w-full p-2.5 bg-white border border-[#073D55]/20 rounded-xl text-xs" />
                </label>
                <label className="block text-xs font-bold text-[#073D55]">العنوان العربي
                  <input type="text" value={welcomeTitleAr} onChange={e=>setWelcomeTitleAr(e.target.value)} className="mt-1 w-full p-2.5 bg-white border border-[#073D55]/20 rounded-xl text-sm font-bold" />
                </label>
                <label className="block text-xs font-bold text-[#073D55]">رسالة الترحيب العربية
                  <textarea rows={4} value={welcomeMessageAr} onChange={e=>setWelcomeMessageAr(e.target.value)} className="mt-1 w-full p-3 bg-white border border-[#073D55]/20 rounded-xl text-xs leading-relaxed" />
                </label>
              </fieldset>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-xs"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                  <span>Save Welcoming Phrase</span>
                </button>
              </div>
            </form>
          </div>


          {/* 3. Landing Page Photos Manager */}
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-[#073D55]/10 pb-4">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">photo_library</span>
                  <span>Manage Home Page Photo Gallery</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  Upload photos or provide image URLs to populate the home page gallery.
                </p>
              </div>
              <span className="text-xs text-[#778C8E] font-bold font-mono bg-[#F4FAFC] px-3 py-1 rounded-lg border">
                {photosList.length} Photos
              </span>
            </div>

            {/* Add Photo Form */}
            <form onSubmit={handleAddPhoto} className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/10 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#073D55]">Add New Gallery Photo</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-[#778C8E] uppercase mb-1">Image URL or Upload File</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Paste image URL (https://...)"
                      value={newPhotoUrl}
                      onChange={(e) => setNewPhotoUrl(e.target.value)}
                      className="flex-1 p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-mono text-[#073D55]"
                    />
                    <label className="px-3 py-2 bg-[#052B3C] text-white text-xs font-bold rounded-lg cursor-pointer hover:bg-[#073D55] flex items-center gap-1 shrink-0">
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">upload_file</span>
                      <span>Upload</span>
                      <input type="file" accept="image/*" onChange={handlePhotoFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#778C8E] uppercase mb-1">Title</label>
                  <input
                    type="text"
                    placeholder="Photo Title"
                    value={newPhotoTitle}
                    onChange={(e) => setNewPhotoTitle(e.target.value)}
                    className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-bold text-[#073D55]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#778C8E] uppercase mb-1">Caption / Description</label>
                <input
                  type="text"
                  placeholder="Optional caption describing the event or activity"
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                  className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] text-xs font-extrabold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">add_photo_alternate</span>
                  <span>Add Photo to Home Gallery</span>
                </button>
              </div>
            </form>

            {/* Photo List Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {photosList.map((photo) => (
                <div key={photo.id} className="bg-[#F4FAFC] p-3 rounded-xl border border-[#073D55]/10 relative group">
                  <div className="w-full h-36 rounded-lg overflow-hidden bg-black mb-2">
                    <img src={photo.url} alt={photo.title || 'Gallery'} className="w-full h-full object-cover" />
                  </div>
                  <h4 className="font-bold text-xs text-[#073D55] truncate">{photo.title || 'Untitled Photo'}</h4>
                  <p className="text-[11px] text-[#778C8E] truncate">{photo.caption || 'No caption'}</p>

                  <button
                    onClick={() => handleDeletePhoto(photo.id)}
                    className="absolute top-4 right-4 w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-700 shadow-sm"
                    title="Delete Photo"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* GROUP 3 - SUB-TAB: VIDEO OVERVIEW SETTINGS */}
      {mainTab === 'pages-content' && contentSubTab === 'video' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="mb-6 pb-4 border-b border-[#073D55]/10">
              <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">play_circle</span>
                <span>Change Embedded Program Video</span>
              </h2>
              <p className="text-xs text-[#778C8E] mt-0.5">
                Update the video link displayed on the main "Meet the Leaders" page. Paste any YouTube video link or embed code.
              </p>
            </div>

            <form onSubmit={handleSaveVideo} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-2">
                  YouTube Video Link or Embed URL
                </label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={videoInput}
                    onChange={(e) => setVideoInput(e.target.value)}
                    placeholder="e.g. https://www.youtube.com/watch?v=7s0jhebp-3A"
                    className="flex-1 p-3 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs font-mono text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-xs"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                    <span>Save Video URL</span>
                  </button>
                </div>
                {videoSavedNotice && (
                  <p className="text-xs font-bold text-emerald-600 mt-2 flex items-center gap-1">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">check_circle</span>
                    <span>Video URL updated successfully! It is now live on the Meet tab.</span>
                  </p>
                )}
              </div>

              {/* Live Preview Container */}
              <div className="mt-6">
                <h3 className="text-xs font-bold text-[#073D55] uppercase tracking-wider mb-3">
                  Video Embed Preview:
                </h3>
                <div className="bg-black/90 rounded-2xl overflow-hidden aspect-video w-full max-w-3xl border border-[#073D55]/20 shadow-lg">
                  <iframe
                    src={formatYouTubeEmbedUrl(videoInput)}
                    title="YouTube video player preview"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="w-full h-full border-0 block"
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: ABOUT US CONTENT EDITOR */}
      {mainTab === 'pages-content' && contentSubTab === 'about-us' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#073D55]/10">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">edit_note</span>
                  <span>Edit About Us Page Details</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  Customize text sections, program briefs, core philosophy quote, and pillars shown on the public About Us view.
                </p>
              </div>

              <button
                onClick={handleSaveAboutUs}
                className="px-6 py-2.5 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-xs"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                <span>Save All Changes</span>
              </button>
            </div>

            {aboutUsSavedNotice && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3 rounded-xl mb-6 text-xs font-bold flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">check_circle</span>
                <span>About Us content saved successfully! Changes are live on the About Us page.</span>
              </div>
            )}

            <form onSubmit={handleSaveAboutUs} className="space-y-6">
              {/* Hero Banner Section */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  1. Hero Banner
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">Page Title</label>
                    <input
                      type="text"
                      value={aboutUsForm.heroTitle}
                      onChange={(e) => setAboutUsForm({ ...aboutUsForm, heroTitle: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">Tagline / Subtitle</label>
                    <input
                      type="text"
                      value={aboutUsForm.heroSubtitle}
                      onChange={(e) => setAboutUsForm({ ...aboutUsForm, heroSubtitle: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:border-[#3AA5AF]"
                    />
                  </div>
                </div>
              </div>

              {/* Program Brief */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  2. Program Brief
                </h3>
                <div>
                  <label className="block text-xs font-bold text-[#073D55] mb-1">Section Title</label>
                  <input
                    type="text"
                    value={aboutUsForm.programBriefTitle}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, programBriefTitle: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF] mb-3"
                  />
                  <label className="block text-xs font-bold text-[#073D55] mb-1">Program Brief Description</label>
                  <textarea
                    rows={3}
                    value={aboutUsForm.programBriefText}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, programBriefText: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Systematic Growth */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  3. Systematic Space for Growth
                </h3>
                <div>
                  <label className="block text-xs font-bold text-[#073D55] mb-1">Section Title</label>
                  <input
                    type="text"
                    value={aboutUsForm.growthTitle}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, growthTitle: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF] mb-3"
                  />
                  <label className="block text-xs font-bold text-[#073D55] mb-1">Growth Description</label>
                  <textarea
                    rows={3}
                    value={aboutUsForm.growthText}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, growthText: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Core Philosophy Quote */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  4. Core Philosophy Callout Quote
                </h3>
                <div>
                  <textarea
                    rows={3}
                    value={aboutUsForm.philosophyQuote}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, philosophyQuote: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Platform & Objective */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-3">
                  <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                    5. The Platform Section
                  </h3>
                  <input
                    type="text"
                    value={aboutUsForm.platformTitle}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, platformTitle: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF]"
                  />
                  <textarea
                    rows={4}
                    value={aboutUsForm.platformText}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, platformText: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-3">
                  <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                    6. Our Objective Section
                  </h3>
                  <input
                    type="text"
                    value={aboutUsForm.objectiveTitle}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, objectiveTitle: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF]"
                  />
                  <textarea
                    rows={4}
                    value={aboutUsForm.objectiveText}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, objectiveText: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Key Pillars */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  7. Key Pillars of LEAP (Sidebar Pillars)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {aboutUsForm.pillars.map((pillar, idx) => (
                    <div key={pillar.id || idx} className="bg-white p-3.5 rounded-lg border border-[#073D55]/15 space-y-2">
                      <div className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={pillar.icon}
                          onChange={(e) => handlePillarChange(idx, 'icon', e.target.value)}
                          placeholder="Icon (e.g. psychology)"
                          className="w-28 p-1.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded text-xs font-mono"
                          title="Google Material Symbol Name"
                        />
                        <input
                          type="text"
                          value={pillar.title}
                          onChange={(e) => handlePillarChange(idx, 'title', e.target.value)}
                          placeholder="Pillar Title"
                          className="flex-1 p-1.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded text-xs font-bold text-[#073D55]"
                        />
                      </div>
                      <input
                        type="text"
                        value={pillar.description}
                        onChange={(e) => handlePillarChange(idx, 'description', e.target.value)}
                        placeholder="Pillar Description"
                        className="w-full p-1.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded text-xs text-[#778C8E]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-sm"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                  <span>Save All About Us Details</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: CONTACT US & EXTERNAL LINKS EDITING */}
      {mainTab === 'pages-content' && contentSubTab === 'contact-us' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6 pb-4 border-b border-[#073D55]/10">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">contact_support</span>
                  <span>{isAr ? 'تعديل محتوى "اتصل بنا" والروابط الرسمية' : 'Edit Contact Us & Official Links'}</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  {isAr
                    ? 'تخصيص معلومات التواصل المنبثقة، أرقام الواتساب، البريد، وروابط المواقع الرسمية.'
                    : 'Customize popup modal details, contact channels, email, and portal URLs across the LEAP platform.'}
                </p>
              </div>

              <button
                onClick={handleSaveContactUs}
                className="px-6 py-2.5 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-xs shrink-0 cursor-pointer"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                <span>{isAr ? 'حفظ التعديلات' : 'Save All Changes'}</span>
              </button>
            </div>

            {contactUsSavedNotice && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3.5 rounded-xl mb-6 text-xs font-bold flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">check_circle</span>
                <span>
                  {isAr
                    ? 'تم حفظ معلومات التواصل بنجاح وتحديث النافذة المنبثقة مباشرة!'
                    : 'Contact Us settings saved successfully! Changes are live across the popup modal.'}
                </span>
              </div>
            )}

            <form onSubmit={handleSaveContactUs} className="space-y-6">
              {/* Header Details */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">title</span>
                  <span>1. {isAr ? 'عنوان النافذة والوصف الترحيبي' : 'Modal Title & Brief'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">
                      {isAr ? 'عنوان النافذة (Modal Title)' : 'Modal Header Title'}
                    </label>
                    <input
                      type="text"
                      value={contactUsForm.title}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, title: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">
                      {isAr ? 'العنوان الفرعي' : 'Subtitle / Tagline'}
                    </label>
                    <input
                      type="text"
                      value={contactUsForm.subtitle}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, subtitle: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:border-[#3AA5AF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#073D55] mb-1">
                    {isAr ? 'النص التوضيحي للرسائل' : 'Introductory / Welcome Description'}
                  </label>
                  <textarea
                    rows={2}
                    value={contactUsForm.description}
                    onChange={(e) => setContactUsForm({ ...contactUsForm, description: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Direct Communication Channels */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">connect_without_contact</span>
                  <span>2. {isAr ? 'قنوات التواصل المباشرة' : 'Direct Channels'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1 flex items-center gap-1.5">
                      <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">mail</span>
                      <span>{isAr ? 'البريد الإلكتروني' : 'Official Contact Email'}</span>
                    </label>
                    <input
                      type="email"
                      value={contactUsForm.email}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, email: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-mono focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1 flex items-center gap-1.5">
                      <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">chat</span>
                      <span>{isAr ? 'رقم الواتساب / الهاتف' : 'WhatsApp / Phone Number'}</span>
                    </label>
                    <input
                      type="text"
                      value={contactUsForm.phoneWhatsapp}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, phoneWhatsapp: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-mono focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1 flex items-center gap-1.5">
                      <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">place</span>
                      <span>{isAr ? 'المقر والموقع' : 'Office Location / Address'}</span>
                    </label>
                    <input
                      type="text"
                      value={contactUsForm.address}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, address: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1 flex items-center gap-1.5">
                      <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">schedule</span>
                      <span>{isAr ? 'ساعات الدوام والعمل' : 'Working Hours / Schedule'}</span>
                    </label>
                    <input
                      type="text"
                      value={contactUsForm.workingHours}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, workingHours: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:border-[#3AA5AF]"
                    />
                  </div>
                </div>
              </div>

              {/* External Official Portals */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">public</span>
                  <span>3. {isAr ? 'الروابط الخارجية الرسمية (موقع CHC وصفحة LEAP العامة)' : 'Official External Portals & Links'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">
                      CHC Portal URL (Christian Hope Center)
                    </label>
                    <input
                      type="url"
                      value={contactUsForm.chcWebsiteUrl}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, chcWebsiteUrl: e.target.value })}
                      placeholder="https://www.hcsyria.org"
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-mono focus:border-[#3AA5AF]"
                    />
                    <p className="text-[10px] text-[#778C8E] mt-1">
                      {isAr ? 'يتم فتحه عند الضغط على زر CHC في تذييل الصفحة وفي نافذة التواصل.' : 'Opened when clicking the CHC button in the footer and contact modal.'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">
                      Online LEAP Web Project URL
                    </label>
                    <input
                      type="url"
                      value={contactUsForm.leapPublicUrl}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, leapPublicUrl: e.target.value })}
                      placeholder="https://www.hcsyria.org/projects/leap"
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-mono focus:border-[#3AA5AF]"
                    />
                    <p className="text-[10px] text-[#778C8E] mt-1">
                      {isAr ? 'يتم فتحه عند الضغط على "موقع LEAP الإلكتروني" في تذييل الصفحة.' : 'Opened when clicking "Online LEAP Web" in the footer.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                  <span>{isAr ? 'حفظ إعدادات التواصل' : 'Save Contact Us Settings'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: AVATAR STYLES & OPTIONS SELECTOR */}
      {mainTab === 'pages-content' && contentSubTab === 'avatar-styles' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6 pb-4 border-b border-[#073D55]/10">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">face</span>
                  <span>{isAr ? 'خيارات وتصميم الرمز الافتراضي (Default Avatar Options)' : 'Default Avatar Design Options'}</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  {isAr
                    ? 'اختر النمط والتصميم الافتراضي المعتمد للذكور والإناث عبر كامل المنصة عندما لا تتوفر صورة شخصية.'
                    : 'Select and preview the default male/female avatar vector style applied across the entire LEAP platform.'}
                </p>
              </div>
            </div>

            {avatarStyleSavedNotice && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3.5 rounded-xl mb-6 text-xs font-bold flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">check_circle</span>
                <span>
                  {isAr
                    ? 'تم تطبيق وحفظ نمط الرمز الافتراضي وتحديث كافة الملفات فوراً!'
                    : 'Avatar style selected and applied live across all platform profiles!'}
                </span>
              </div>
            )}

            {/* 2 Simple 2-Color Avatar Style Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
              {AVATAR_STYLE_OPTIONS.map((opt) => {
                const isSelected = selectedAvatarStyle === opt.id;
                return (
                  <div
                    key={opt.id}
                    className={`rounded-2xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#3AA5AF] bg-[#F0F8FA] shadow-md ring-2 ring-[#3AA5AF]/30'
                        : 'border-[#073D55]/15 bg-white hover:border-[#3AA5AF]/50 hover:shadow-xs'
                    }`}
                    onClick={() => handleSaveAvatarStyle(opt.id)}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-xs ${
                              isSelected ? 'bg-[#3AA5AF] text-white' : 'border-2 border-[#778C8E]'
                            }`}
                          >
                            {isSelected && <span aria-hidden="true" className="material-symbols-outlined text-xs font-black">check</span>}
                          </span>
                          <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] truncate">
                            {isAr ? opt.nameAr : opt.nameEn}
                          </h3>
                        </div>
                      </div>

                      {/* Color Palette Dots */}
                      <div className="flex items-center gap-1.5 mb-3">
                        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider mr-1">
                          {opt.colors.length} {isAr ? 'ألوان' : 'Colors'}:
                        </span>
                        {opt.colors.map((c, i) => (
                          <span
                            key={i}
                            className="w-4 h-4 rounded-full border border-black/10 shadow-2xs inline-block"
                            style={{ backgroundColor: c }}
                            title={c}
                          />
                        ))}
                      </div>

                      <p className="text-xs text-[#778C8E] mb-4 leading-relaxed min-h-[36px]">
                        {isAr ? opt.descAr : opt.descEn}
                      </p>

                      {/* Side by side Male & Female preview */}
                      <div className="flex items-center justify-center gap-4 p-3 bg-white/90 rounded-xl border border-[#073D55]/10 mb-4">
                        {/* Male Preview */}
                        <div className="flex flex-col items-center gap-1.5">
                          <div className="w-16 h-16 aspect-square rounded-full overflow-hidden shadow-xs border border-[#3AA5AF]/30">
                            <GhostAvatar gender="Male" styleVariant={opt.id} className="w-full h-full" />
                          </div>
                          <span className="text-[10px] font-bold text-[#073D55]">
                            {isAr ? 'ذكر' : 'Male'}
                          </span>
                        </div>

                        {/* Female Preview */}
                        <div className="flex flex-col items-center gap-1.5">
                          <div className="w-16 h-16 aspect-square rounded-full overflow-hidden shadow-xs border border-[#3AA5AF]/30">
                            <GhostAvatar gender="Female" styleVariant={opt.id} className="w-full h-full" />
                          </div>
                          <span className="text-[10px] font-bold text-[#073D55]">
                            {isAr ? 'أنثى' : 'Female'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSaveAvatarStyle(opt.id);
                      }}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-[#073D55] text-white'
                          : 'bg-[#F4FAFC] text-[#073D55] hover:bg-[#3AA5AF] hover:text-white border border-[#073D55]/15'
                      }`}
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">
                        {isSelected ? 'verified' : 'radio_button_unchecked'}
                      </span>
                      <span>{isSelected ? (isAr ? 'النمط المعتمد' : 'Active') : (isAr ? 'اعتماد هذا النمط' : 'Select')}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* CHESS ARENA & MATCHMAKING TEST BENCH (ADMIN SANDBOX) */}
      {mainTab === 'chess-arena' && (
        <div className="space-y-6 animate-fade-in">
          <React.Suspense fallback={<p role="status">{isAr ? 'جارٍ تحميل الشطرنج…' : 'Loading chess…'}</p>}>
          <ChessGameLounge
            profiles={profiles}
            currentUserId={currentUserId}
            userRole={userRole}
            isAdmin={true}
          />
          </React.Suspense>
        </div>
      )}
    </div>
  );
};
