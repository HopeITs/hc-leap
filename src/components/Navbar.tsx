import React, { useState, useRef, useEffect } from 'react';
import { LeaderProfile, ViewTab, UserRole, ProfileVisitPass, VisitDuration } from '../types';
import { LeapLogoSvg } from './LeapLogoSvg';
import { useLanguage } from '../context/LanguageContext';
import {
  ALL_USER_ROLES,
  getRoleDefinition,
  isAnyAdmin,
  doesRoleHaveCompletionPercentage,
} from '../utils/roles';
import { isPassActive } from '../utils/visitPermissions';
import { LeaderAvatar } from './GhostAvatar';
import { VisitNotificationsHubModal } from './VisitNotificationsHubModal';
import { DEFAULT_OWNER_ACCOUNT, validateOwnerOrAdminCredentials } from '../data/ownerAccount';

interface NavbarProps {
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  activeProfile: LeaderProfile | null;
  profiles: LeaderProfile[];
  isAdmin: boolean;
  onToggleAdmin: (status: boolean) => void;
  onSelectProfile: (id: string) => void;
  userRole?: UserRole;
  onSelectRole?: (role: UserRole) => void;
  onOpenRoleSelector?: () => void;
  visitPasses?: ProfileVisitPass[];
  onApproveVisitRequest?: (passId: string, duration: VisitDuration) => void;
  onRejectVisitRequest?: (passId: string) => void;
  onRevokeVisitPass?: (passId: string) => void;
  onOpenInviteModal?: () => void;
  isVisitHubOpen?: boolean;
  onSetVisitHubOpen?: (open: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  activeProfile,
  profiles,
  isAdmin,
  onToggleAdmin,
  onSelectProfile,
  userRole = 'master_admin',
  onSelectRole,
  onOpenRoleSelector,
  visitPasses = [],
  onApproveVisitRequest,
  onRejectVisitRequest,
  onRevokeVisitPass,
  onOpenInviteModal,
  isVisitHubOpen = false,
  onSetVisitHubOpen,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const isAr = language === 'ar';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showSwitchLeaderModal, setShowSwitchLeaderModal] = useState(false);
  const [switchLeaderSearch, setSwitchLeaderSearch] = useState('');
  const [internalVisitHubOpen, setInternalVisitHubOpen] = useState(false);
  const [adminIdentifier, setAdminIdentifier] = useState('HCCT');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminError, setAdminError] = useState('');

  const showHub = isVisitHubOpen || internalVisitHubOpen;
  const setHubOpen = (val: boolean) => {
    setInternalVisitHubOpen(val);
    if (onSetVisitHubOpen) onSetVisitHubOpen(val);
  };

  const menuRef = useRef<HTMLDivElement>(null);
  
  const currentRoleDef = getRoleDefinition(userRole);
  const profileRoleDef = activeProfile ? getRoleDefinition(activeProfile.role || 'leader') : null;
  const showCompletion = activeProfile ? doesRoleHaveCompletionPercentage(activeProfile.role || 'leader') : false;
  const completionPct = activeProfile ? (activeProfile.completionPercentage || 0) : 0;
  const pendingCount = profiles.filter((p) => p.status === 'Pending Approval').length;
  const hasAdminAccess = isAnyAdmin(userRole) || isAdmin;

  // Visit pass notifications
  const incomingRequestsCount = activeProfile
    ? visitPasses.filter((p) => p.targetProfileId === activeProfile.id && p.type === 'request' && p.status === 'pending').length
    : 0;

  const receivedInvitationsCount = activeProfile
    ? visitPasses.filter((p) => p.requesterId === activeProfile.id && p.type === 'invitation' && isPassActive(p)).length
    : 0;

  const totalVisitNotifications = incomingRequestsCount + receivedInvitationsCount;

  // Close hamburger dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAdminLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateOwnerOrAdminCredentials(adminIdentifier, adminPasscode)) {
      onToggleAdmin(true);
      onSelectRole?.('master_admin');
      setShowAdminLoginModal(false);
      setAdminPasscode('');
      setAdminError('');
      setActiveTab('admin');
    } else {
      setAdminError(
        isAr
          ? 'بيانات تسجيل الدخول غير صحيحة. حساب المالك الافتراضي: المستخدم: HCCT / البريد: ct.aleppo1@gmail.com / كلمة المرور: ownerleap'
          : 'Invalid credentials. Default Owner: User: HCCT | Email: ct.aleppo1@gmail.com | Password: ownerleap'
      );
    }
  };

  const toggleLang = () => {
    setLanguage(language === 'ar' ? 'en' : 'ar');
  };

  return (
    <header className="bg-[#073D55] text-white px-4 md:px-8 py-3 sticky top-0 z-50 shrink-0 border-b-4 border-[#3AA5AF] shadow-md font-['Be_Vietnam_Pro']">
      <div className="max-w-[1280px] mx-auto flex justify-between items-center gap-3">
        {/* Logo & Brand */}
        <div 
          className="cursor-pointer flex items-center gap-2.5 sm:gap-3 group min-w-0" 
          onClick={() => setActiveTab('home')}
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#3AA5AF] rounded-lg flex items-center justify-center text-[#073D55] shadow-sm group-hover:bg-[#4cbcc7] transition-colors shrink-0 p-1.5">
            <LeapLogoSvg className="w-6 h-6 sm:w-7 sm:h-7 text-[#073D55]" fill="#073D55" />
          </div>
          <div className="flex flex-col min-w-0">
            <h1 className="text-sm sm:text-base md:text-xl font-bold tracking-wider text-white leading-tight font-['Cinzel'] uppercase truncate">
              {language === 'ar' ? 'برنامج LEAP' : 'LEADERSHIP PROFILES'}
            </h1>
            <span className="text-[9px] sm:text-[10px] uppercase font-semibold tracking-widest text-[#C0C0C0] mt-0.5 truncate">
              {language === 'ar' ? 'مركز رجاء المسيحي' : 'Christian Hope Center'}
            </span>
          </div>
        </div>

        {/* Desktop Navigation Links - strictly hidden on screens smaller than xl (1280px) to prevent wrapping */}
        <nav className="hidden xl:flex items-center gap-5 text-xs uppercase font-bold tracking-wider shrink-0">
          <button
            onClick={() => setActiveTab('home')}
            className={`pb-1 transition-colors border-b-2 ${
              activeTab === 'home'
                ? 'text-[#3AA5AF] border-[#3AA5AF]'
                : 'text-[#C0C0C0] border-transparent hover:text-white'
            }`}
          >
            {t('navHome')}
          </button>

          <button
            onClick={() => setActiveTab('leaders')}
            className={`pb-1 transition-colors border-b-2 ${
              activeTab === 'leaders' || activeTab === 'lobby'
                ? 'text-[#3AA5AF] border-[#3AA5AF]'
                : 'text-[#C0C0C0] border-transparent hover:text-white'
            }`}
          >
            {t('navLeaders')}
          </button>

          <button
            onClick={() => setActiveTab('calendar')}
            className={`pb-1 transition-colors border-b-2 ${
              activeTab === 'calendar'
                ? 'text-[#3AA5AF] border-[#3AA5AF]'
                : 'text-[#C0C0C0] border-transparent hover:text-white'
            }`}
          >
            {t('navCalendar')}
          </button>

          <button
            onClick={() => setActiveTab('leaders-lobby')}
            className={`pb-1 transition-colors border-b-2 ${
              activeTab === 'leaders-lobby'
                ? 'text-[#3AA5AF] border-[#3AA5AF]'
                : 'text-[#C0C0C0] border-transparent hover:text-white'
            }`}
          >
            {t('navLobby')}
          </button>

          <button
            onClick={() => setActiveTab('resources')}
            className={`pb-1 transition-colors border-b-2 ${
              activeTab === 'resources'
                ? 'text-[#3AA5AF] border-[#3AA5AF]'
                : 'text-[#C0C0C0] border-transparent hover:text-white'
            }`}
          >
            {t('navResources')}
          </button>

          <button
            onClick={() => setActiveTab('about')}
            className={`pb-1 transition-colors border-b-2 ${
              activeTab === 'about'
                ? 'text-[#3AA5AF] border-[#3AA5AF]'
                : 'text-[#C0C0C0] border-transparent hover:text-white'
            }`}
          >
            {t('navAbout')}
          </button>

          {/* Admin Panel Tab - ONLY SHOWN FOR ADMINS */}
          {hasAdminAccess && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`pb-1 transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'admin'
                  ? 'text-amber-400 border-amber-400 font-extrabold'
                  : 'text-amber-300/90 border-transparent hover:text-amber-300'
              }`}
            >
              <span className="material-symbols-outlined text-base">admin_panel_settings</span>
              <span>{t('navAdmin')}</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.2 bg-amber-400 text-[#073D55] text-[10px] font-black rounded-full">
                  {pendingCount}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Right Action Area */}
        <div className="flex items-center gap-2 sm:gap-3 relative shrink-0" ref={menuRef}>

          {/* Quick Role Badge Pill */}
          <button
            onClick={() => (onOpenRoleSelector ? onOpenRoleSelector() : setShowRoleModal(true))}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border cursor-pointer transition-all hover:scale-105"
            style={{
              backgroundColor: currentRoleDef.bgColor,
              color: currentRoleDef.color,
              borderColor: currentRoleDef.borderColor,
            }}
            title={isAr ? currentRoleDef.titleAr : currentRoleDef.titleEn}
          >
            <span className="material-symbols-outlined text-sm">{currentRoleDef.icon}</span>
            <span>{isAr ? currentRoleDef.badgeAr : currentRoleDef.badgeEn}</span>
          </button>

          {/* Language Switcher Toggle */}
          <button
            onClick={toggleLang}
            className="p-1.5 text-[#3AA5AF] hover:text-[#4cbcc7] hover:scale-110 transition-all shrink-0 cursor-pointer flex items-center justify-center focus:outline-none"
            title={language === 'ar' ? 'Switch interface to English' : 'تحويل الواجهة إلى العربية'}
          >
            <span className="material-symbols-outlined text-2xl leading-none">
              language
            </span>
          </button>

          {/* Visit Notifications Bell */}
          <button
            type="button"
            onClick={() => setHubOpen(true)}
            className="relative p-1.5 text-[#3AA5AF] hover:text-[#4cbcc7] hover:scale-110 transition-all shrink-0 cursor-pointer flex items-center justify-center focus:outline-none"
            title={isAr ? 'مركز إشعارات وتصاريح الزيارة' : 'Visit Requests & Access Hub'}
          >
            <span className="material-symbols-outlined text-2xl leading-none">
              notifications
            </span>
            {totalVisitNotifications > 0 && (
              <span className="absolute -top-1 -right-1 bg-amber-400 text-[#073D55] text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-bounce shadow-xs">
                {totalVisitNotifications}
              </span>
            )}
          </button>

          {/* Active Leader Profile Photo & Ring */}
          {activeProfile ? (
            <button
              onClick={() => {
                if (onSelectProfile && activeProfile) {
                  onSelectProfile(activeProfile.id);
                }
                setActiveTab('profile-view');
              }}
              className="relative group shrink-0 focus:outline-none flex items-center justify-center cursor-pointer"
              title={`${activeProfile.fullName} (${activeProfile.city}) ${showCompletion ? `- ${completionPct}% Complete` : ''}`}
            >
              <div className="relative w-10 h-10 sm:w-11 sm:h-11 aspect-square shrink-0 flex items-center justify-center">
                {showCompletion ? (
                  <svg
                    viewBox="0 0 44 44"
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                  >
                    <circle
                      cx="22"
                      cy="22"
                      r="19"
                      stroke="#031E2A"
                      strokeWidth="2.5"
                      fill="transparent"
                    />
                    <circle
                      cx="22"
                      cy="22"
                      r="19"
                      stroke="#3AA5AF"
                      strokeWidth="2.5"
                      fill="transparent"
                      strokeDasharray={119.38}
                      strokeDashoffset={119.38 - (119.38 * completionPct) / 100}
                      strokeLinecap="round"
                      className="transition-all duration-500 ease-out"
                    />
                  </svg>
                ) : (
                  <div
                    className="absolute inset-0 rounded-full border-2"
                    style={{ borderColor: profileRoleDef?.borderColor || '#3AA5AF' }}
                  />
                )}

                <LeaderAvatar
                  photo={activeProfile.photo}
                  gender={activeProfile.gender}
                  alt={activeProfile.fullName}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full aspect-square shadow-xs group-hover:scale-105 transition-transform bg-gradient-to-br from-[#3AA5AF] to-white"
                  imgClassName="w-full h-full rounded-full object-cover"
                />
              </div>
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('register')}
              className="bg-[#3AA5AF] text-[#073D55] px-2.5 sm:px-3 py-1 text-xs uppercase font-bold tracking-wider rounded hover:bg-[#4cbcc7] transition-colors"
            >
              Sign Up
            </button>
          )}

          {/* Hamburger Menu Toggle */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-1.5 flex items-center justify-center text-[#3AA5AF] hover:text-[#4cbcc7] focus:outline-none transition-colors"
            title="Menu options"
          >
            <span className="material-symbols-outlined text-3xl leading-none">
              {isMenuOpen ? 'close' : 'menu'}
            </span>
          </button>

          {/* Hamburger Slide-out / Dropdown Menu with directional end-0 alignment for RTL and LTR */}
          {isMenuOpen && (
            <div className="absolute end-0 top-14 w-72 max-w-[calc(100vw-1.5rem)] max-h-[85vh] overflow-y-auto bg-[#052B3C] border-2 border-[#3AA5AF]/40 rounded-2xl shadow-2xl z-50 py-2 text-xs font-semibold text-white animate-fade-in divide-y divide-[#3AA5AF]/20">
              {/* Active Profile Header */}
              {activeProfile && (
                <div className="px-4 py-2.5 bg-[#073D55]/80">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-wider text-[#3AA5AF] font-bold">
                      {language === 'ar' ? 'الملف الشخصي النشط' : 'Active Profile'}
                    </p>
                    {profileRoleDef && (
                      <span
                        className="text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase"
                        style={{ backgroundColor: profileRoleDef.bgColor, color: profileRoleDef.color }}
                      >
                        {isAr ? profileRoleDef.badgeAr : profileRoleDef.badgeEn}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold truncate text-white">{activeProfile.fullName}</p>
                  <p className="text-[11px] text-[#C0C0C0]">{activeProfile.city}, {language === 'ar' ? 'سوريا' : 'Syria'}</p>
                </div>
              )}

              {/* Role Switcher Button in Drawer */}
              <div className="p-2 bg-[#031E2A]/60 flex items-center justify-between px-4">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">{currentRoleDef.icon}</span>
                  <span>{isAr ? 'الدور النشط' : 'Active Role'}:</span>
                </span>
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    if (onOpenRoleSelector) {
                      onOpenRoleSelector();
                    } else {
                      setShowRoleModal(true);
                    }
                  }}
                  className="px-2.5 py-1 rounded text-[10px] font-extrabold uppercase border cursor-pointer transition-all hover:scale-105"
                  style={{
                    backgroundColor: currentRoleDef.bgColor,
                    color: currentRoleDef.color,
                    borderColor: currentRoleDef.borderColor,
                  }}
                >
                  {isAr ? currentRoleDef.badgeAr : currentRoleDef.badgeEn} ▾
                </button>
              </div>


              {/* Mobile Main Navigation Links (Visible on screens smaller than xl) */}
              <div className="xl:hidden py-1.5 bg-[#031E2A]/40">
                <p className="px-4 py-1 text-[9px] font-black uppercase tracking-widest text-[#3AA5AF]/80">
                  {language === 'ar' ? 'التنقل الرئيسي' : 'Navigation'}
                </p>
                <button
                  onClick={() => {
                    setActiveTab('home');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-start flex items-center gap-2.5 transition-colors ${
                    activeTab === 'home' ? 'bg-[#3AA5AF]/25 text-[#3AA5AF] font-bold' : 'hover:bg-[#3AA5AF]/15 text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">home</span>
                  <span>{t('navHome')}</span>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('leaders');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-start flex items-center gap-2.5 transition-colors ${
                    activeTab === 'leaders' || activeTab === 'lobby' ? 'bg-[#3AA5AF]/25 text-[#3AA5AF] font-bold' : 'hover:bg-[#3AA5AF]/15 text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">group</span>
                  <span>{t('navLeaders')}</span>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('calendar');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-start flex items-center gap-2.5 transition-colors ${
                    activeTab === 'calendar' ? 'bg-[#3AA5AF]/25 text-[#3AA5AF] font-bold' : 'hover:bg-[#3AA5AF]/15 text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">calendar_month</span>
                  <span>{t('navCalendar')}</span>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('leaders-lobby');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-start flex items-center gap-2.5 transition-colors ${
                    activeTab === 'leaders-lobby' ? 'bg-[#3AA5AF]/25 text-[#3AA5AF] font-bold' : 'hover:bg-[#3AA5AF]/15 text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">diversity_3</span>
                  <span>{t('navLobby')}</span>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('resources');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-start flex items-center gap-2.5 transition-colors ${
                    activeTab === 'resources' ? 'bg-[#3AA5AF]/25 text-[#3AA5AF] font-bold' : 'hover:bg-[#3AA5AF]/15 text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">folder_open</span>
                  <span>{t('navResources')}</span>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('about');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-start flex items-center gap-2.5 transition-colors ${
                    activeTab === 'about' ? 'bg-[#3AA5AF]/25 text-[#3AA5AF] font-bold' : 'hover:bg-[#3AA5AF]/15 text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">info</span>
                  <span>{t('navAbout')}</span>
                </button>
              </div>

              {/* User Account & Options */}
              <div className="py-1">
                <button
                  onClick={() => {
                    if (onSelectProfile && activeProfile) {
                      onSelectProfile(activeProfile.id);
                    }
                    setActiveTab('wizard');
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 text-left hover:bg-[#3AA5AF]/20 flex items-center gap-2.5 transition-colors text-white cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base text-[#3AA5AF]">settings</span>
                  <span>{language === 'ar' ? 'الإعدادات وتعديل الملف' : 'Settings & Edit Profile'}</span>
                </button>

                <button
                  onClick={() => {
                    setShowHelpModal(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 text-left hover:bg-[#3AA5AF]/20 flex items-center gap-2.5 transition-colors text-white"
                >
                  <span className="material-symbols-outlined text-base text-[#3AA5AF]">help</span>
                  <span>{language === 'ar' ? 'الدعم والمساعدة' : 'Need Help'}</span>
                </button>
              </div>

              {/* ADMIN PANEL TAB - STRICTLY SHOWN WHEN hasAdminAccess IS TRUE */}
              {hasAdminAccess && (
                <div className="py-1 bg-amber-500/10 border-y border-amber-500/30">
                  <button
                    onClick={() => {
                      setActiveTab('admin');
                      setIsMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-amber-500/20 text-amber-300 font-bold flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-base text-amber-400">admin_panel_settings</span>
                      <span>{language === 'ar' ? 'لوحة التحكم' : 'Admin Panel'}</span>
                    </div>
                    {pendingCount > 0 && (
                      <span className="px-1.5 py-0.2 bg-amber-400 text-[#073D55] text-[10px] font-black rounded-full">
                        {pendingCount}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      onToggleAdmin(false);
                      onSelectRole?.('leader');
                      setIsMenuOpen(false);
                      if (activeTab === 'admin') setActiveTab('leaders');
                    }}
                    className="w-full px-4 py-1.5 text-left text-[11px] text-amber-200/80 hover:text-white px-4 flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-xs">logout</span>
                    <span>{language === 'ar' ? 'الخروج من وضع المسؤول' : 'Exit Admin Mode'}</span>
                  </button>
                </div>
              )}

              {/* User Account / Admin Access Actions */}
              <div className="py-1">
                <button
                  onClick={() => {
                    setActiveTab('register');
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 text-left hover:bg-[#3AA5AF]/20 flex items-center gap-2.5 transition-colors text-white"
                >
                  <span className="material-symbols-outlined text-base text-[#3AA5AF]">person_add</span>
                  <span>{language === 'ar' ? 'تسجيل حساب جديد' : 'First-Time Sign Up'}</span>
                </button>

                {!hasAdminAccess && (
                  <button
                    onClick={() => {
                      setShowAdminLoginModal(true);
                      setIsMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 flex items-center gap-2.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-base text-amber-400">key</span>
                    <span>{language === 'ar' ? 'تسجيل دخول المسؤول' : 'Admin Access / Login'}</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowSwitchLeaderModal(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 text-left hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base text-rose-400">logout</span>
                  <span>{language === 'ar' ? 'تبديل القائد / الخروج' : 'Log Out / Switch Leader'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Admin / Owner Login Modal */}
      {showAdminLoginModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white text-[#073D55] max-w-md w-full rounded-2xl p-6 border-2 border-amber-400 shadow-2xl animate-fade-in relative">
            <button
              onClick={() => {
                setShowAdminLoginModal(false);
                setAdminError('');
              }}
              className="absolute top-4 right-4 text-[#778C8E] hover:text-[#073D55] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#073D55] text-amber-400 flex items-center justify-center shrink-0 shadow-sm border border-amber-400/30">
                <span className="material-symbols-outlined text-2xl">admin_panel_settings</span>
              </div>
              <div>
                <h3 className="font-['Cinzel'] font-bold text-lg text-[#073D55]">
                  {isAr ? 'تسجيل دخول المالك والمسؤول' : 'Owner & Admin Access'}
                </h3>
                <p className="text-xs text-[#778C8E]">
                  {isAr ? 'أدخل بيانات حساب المالك الافتراضي' : 'Enter administrator / owner security credentials'}
                </p>
              </div>
            </div>

            {/* Default Owner Credentials Card & Quick Fill */}
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3 mb-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#073D55] flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm text-amber-600">verified</span>
                  <span>{isAr ? 'حساب المالك الافتراضي (Default Owner):' : 'Default Owner Account:'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAdminIdentifier(DEFAULT_OWNER_ACCOUNT.username);
                    setAdminPasscode(DEFAULT_OWNER_ACCOUNT.password);
                    setAdminError('');
                  }}
                  className="px-2 py-0.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded text-[10px] uppercase transition-colors cursor-pointer"
                >
                  {isAr ? 'تعبئة تلقائية' : 'Auto Fill'}
                </button>
              </div>
              <div className="text-[11px] text-slate-700 space-y-0.5 font-mono">
                <div><span className="text-slate-500 font-sans font-bold">{isAr ? 'البريد:' : 'Email:'}</span> <strong className="text-[#073D55]">ct.aleppo1@gmail.com</strong></div>
                <div><span className="text-slate-500 font-sans font-bold">{isAr ? 'المستخدم:' : 'User:'}</span> <strong className="text-[#073D55]">HCCT</strong></div>
                <div><span className="text-slate-500 font-sans font-bold">{isAr ? 'كلمة المرور:' : 'Password:'}</span> <strong className="text-[#073D55]">ownerleap</strong></div>
              </div>
            </div>

            <form onSubmit={handleAdminLoginSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  {isAr ? 'اسم المستخدم أو البريد الإلكتروني' : 'Username or Email'}
                </label>
                <input
                  type="text"
                  value={adminIdentifier}
                  onChange={(e) => setAdminIdentifier(e.target.value)}
                  placeholder="HCCT or ct.aleppo1@gmail.com"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] font-medium focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  {isAr ? 'كلمة المرور' : 'Password / Passcode'}
                </label>
                <input
                  type="password"
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  placeholder="Enter password (ownerleap)"
                  autoFocus
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] font-mono focus:outline-none focus:border-amber-400"
                />
              </div>

              {adminError && (
                <p className="text-xs text-rose-600 font-bold flex items-start gap-1 bg-rose-50 p-2 rounded-lg border border-rose-200">
                  <span className="material-symbols-outlined text-sm shrink-0">error</span>
                  <span>{adminError}</span>
                </p>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminLoginModal(false);
                    setAdminError('');
                  }}
                  className="flex-1 py-2.5 border border-[#073D55]/20 text-[#073D55] font-bold text-xs uppercase rounded-lg hover:bg-[#F4FAFC] transition-colors cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#073D55] hover:bg-[#052B3C] text-amber-300 font-bold text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                >
                  <span className="material-symbols-outlined text-sm">verified_user</span>
                  <span>{isAr ? 'تسجيل الدخول' : 'Sign In as Owner'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Need Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white text-[#073D55] max-w-md w-full rounded-2xl p-6 border-2 border-[#3AA5AF] shadow-2xl animate-fade-in relative">
            <button
              onClick={() => setShowHelpModal(false)}
              className="absolute top-4 right-4 text-[#778C8E] hover:text-[#073D55] transition-colors"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#073D55] text-[#3AA5AF] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">help_center</span>
              </div>
              <div>
                <h3 className="font-['Cinzel'] font-bold text-lg text-[#073D55]">Need Assistance?</h3>
                <p className="text-xs text-[#778C8E]">Christian Hope Center Support</p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-[#073D55] mb-6">
              <div className="bg-[#F4FAFC] p-3 rounded-xl border border-[#073D55]/10">
                <h4 className="font-bold text-[#3AA5AF] mb-1">First-Time Registration & Approvals</h4>
                <p className="text-[#778C8E]">
                  All new registrations must be reviewed and approved by an administrator before appearing in the directory roster.
                </p>
              </div>

              <div className="bg-[#F4FAFC] p-3 rounded-xl border border-[#073D55]/10">
                <h4 className="font-bold text-[#3AA5AF] mb-1">Updating Credentials</h4>
                <p className="text-[#778C8E]">
                  Use the <span className="font-semibold text-[#073D55]">Settings & Edit Profile</span> option from the menu or the photo gear icon to update leader details.
                </p>
              </div>

              <div className="bg-[#F4FAFC] p-3 rounded-xl border border-[#073D55]/10 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#3AA5AF]">mail</span>
                <span>Contact Administrator: <strong className="text-[#073D55]">support@leadership.sy</strong></span>
              </div>
            </div>

            <button
              onClick={() => setShowHelpModal(false)}
              className="w-full py-2.5 bg-[#073D55] text-white hover:bg-[#052B3C] font-bold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
            >
              Close Guidelines
            </button>
          </div>
        </div>
      )}

      {/* Interactive 6-Role Switcher Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white text-[#073D55] max-w-2xl w-full rounded-2xl p-6 border border-[#073D55]/15 shadow-2xl animate-fade-in relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowRoleModal(false)}
              className="absolute top-4 right-4 text-[#778C8E] hover:text-[#073D55] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-[#073D55] text-[#3AA5AF] flex items-center justify-center shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-2xl">switch_account</span>
              </div>
              <div>
                <h3 className="font-['Cinzel'] font-bold text-lg text-[#073D55]">
                  {isAr ? 'تبديل الدور وصلاحيات الوصول' : 'Select Active Role & Permissions'}
                </h3>
                <p className="text-xs text-[#778C8E]">
                  {isAr
                    ? 'اختبر نظام الصلاحيات المكون من 6 أدوار وفق معايير الحماية والتفويض'
                    : 'Experience the 6-tier Role-Based Access Control (RBAC) System'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              {ALL_USER_ROLES.map((roleKey) => {
                const roleDef = getRoleDefinition(roleKey);
                const isSelected = userRole === roleKey;

                return (
                  <div
                    key={roleKey}
                    onClick={() => {
                      onSelectRole?.(roleKey);
                      setShowRoleModal(false);
                    }}
                    className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-2.5 ${
                      isSelected
                        ? 'border-[#073D55] bg-[#F4FAFC] shadow-md ring-2 ring-[#3AA5AF]/40'
                        : 'border-[#073D55]/15 bg-white hover:border-[#3AA5AF]/60 hover:bg-[#F4FAFC]/60'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-base font-bold shadow-2xs border border-[#3AA5AF]/30"
                          style={{ backgroundColor: roleDef.bgColor, color: roleDef.color }}
                        >
                          <span className="material-symbols-outlined">{roleDef.icon}</span>
                        </div>
                        <span
                          className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border tracking-wide"
                          style={{
                            backgroundColor: roleDef.bgColor,
                            color: roleDef.color,
                            borderColor: roleDef.borderColor,
                          }}
                        >
                          {isAr ? roleDef.badgeAr : roleDef.badgeEn}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs text-[#073D55] line-clamp-1">
                        {isAr ? roleDef.titleAr : roleDef.titleEn}
                      </h4>
                      <p className="text-[11px] text-[#778C8E] leading-relaxed line-clamp-2">
                        {isAr ? roleDef.descriptionAr : roleDef.descriptionEn}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#073D55]/10 flex items-center justify-between text-[10px]">
                      <span className="text-[#778C8E] font-medium">
                        {roleDef.requiresFullProfile
                          ? isAr ? '16 قسماً + نسبة إنجاز' : '16 Sections + %'
                          : isAr ? 'معلومات شخصية فقط' : 'Personal Info Only'}
                      </span>
                      <span
                        className={`font-bold ${
                          isSelected ? 'text-[#073D55] font-black' : 'text-[#6E98A3]'
                        }`}
                      >
                        {isSelected ? (isAr ? '✓ الدور الحالي' : '✓ Active') : (isAr ? 'اختيار' : 'Select')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-3 border-t border-[#073D55]/10">
              <button
                onClick={() => setShowRoleModal(false)}
                className="px-5 py-2 bg-[#073D55] text-white hover:bg-[#0A5676] font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer border border-[#3AA5AF]/30"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bar Links */}
      <div className="lg:hidden flex justify-around border-t border-[#3AA5AF]/30 pt-2.5 mt-2 text-[11px] font-bold uppercase tracking-wider text-[#C0C0C0]">
        <button
          onClick={() => setActiveTab('home')}
          className={activeTab === 'home' ? 'text-[#3AA5AF] underline font-extrabold' : ''}
        >
          {t('navHome')}
        </button>
        <button
          onClick={() => setActiveTab('lobby')}
          className={activeTab === 'lobby' ? 'text-[#3AA5AF] underline font-extrabold' : ''}
        >
          {t('navLeaders')}
        </button>
        <button
          onClick={() => setActiveTab('leaders-lobby')}
          className={activeTab === 'leaders-lobby' ? 'text-[#3AA5AF] underline font-extrabold' : ''}
        >
          {t('navLobby')}
        </button>
        <button
          onClick={() => setActiveTab('resources')}
          className={activeTab === 'resources' ? 'text-[#3AA5AF] underline font-extrabold' : ''}
        >
          {t('navResources')}
        </button>
        <button
          onClick={() => setActiveTab('about')}
          className={activeTab === 'about' ? 'text-[#3AA5AF] underline font-extrabold' : ''}
        >
          {t('navAbout')}
        </button>
        {isAdmin && (
          <button
            onClick={() => setActiveTab('admin')}
            className={activeTab === 'admin' ? 'text-amber-400 font-extrabold underline' : 'text-amber-300'}
          >
            {t('navAdmin')}
          </button>
        )}
      </div>

      {/* Switch Leader & Log Out Modal */}
      {showSwitchLeaderModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 animate-fade-in font-['Be_Vietnam_Pro']">
          <div className="bg-white text-[#073D55] max-w-2xl w-full rounded-2xl md:rounded-3xl border border-[#073D55]/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="bg-[#073D55] text-white p-5 border-b-4 border-[#3AA5AF] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#3AA5AF]/20 border border-[#3AA5AF]/40 text-[#3AA5AF] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-2xl">switch_account</span>
                </div>
                <div>
                  <h3 className="font-['Cinzel'] font-bold text-lg text-white">
                    {isAr ? 'تبديل القائد / الخروج' : 'Switch Leader / Log Out'}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {isAr
                      ? 'اختر قائداً للتبديل إليه، أو سجّل الخروج لتصفح البوابة كزائر'
                      : 'Select a leader profile to switch identity, or log out to browse as Guest'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowSwitchLeaderModal(false);
                  setSwitchLeaderSearch('');
                }}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-5 bg-slate-50/50 grow">
              
              {/* Current Active Session & Log Out Button */}
              <div className="bg-white p-4 rounded-2xl border border-[#073D55]/15 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 w-full sm:w-auto">
                  <div className="relative shrink-0">
                    <LeaderAvatar
                      photo={activeProfile?.photo}
                      gender={activeProfile?.gender}
                      alt={activeProfile?.fullName || 'Active User'}
                      className="w-12 h-12 rounded-xl"
                      imgClassName="w-12 h-12 rounded-xl object-cover border border-[#3AA5AF]"
                    />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#3AA5AF]">
                        {isAr ? 'الحساب الحالي المسجل' : 'Currently Active Leader'}
                      </span>
                      {currentRoleDef && (
                        <span
                          className="text-[9px] font-extrabold px-1.5 py-0.2 rounded uppercase border"
                          style={{
                            backgroundColor: currentRoleDef.bgColor,
                            color: currentRoleDef.color,
                            borderColor: currentRoleDef.borderColor,
                          }}
                        >
                          {isAr ? currentRoleDef.badgeAr : currentRoleDef.badgeEn}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm text-[#073D55] truncate">
                      {activeProfile?.fullName || 'Anonymous / Guest'}
                    </h4>
                    <p className="text-xs text-[#778C8E]">
                      {activeProfile?.city || 'Syria'}, {activeProfile?.assignedMinistry || 'Leader'}
                    </p>
                  </div>
                </div>

                {/* Log Out as Guest Button */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectRole?.('guest');
                    onToggleAdmin(false);
                    setShowSwitchLeaderModal(false);
                    setActiveTab('home');
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 shadow-2xs"
                >
                  <span className="material-symbols-outlined text-base">logout</span>
                  <span>{isAr ? 'تسجيل الخروج (وضع الزائر)' : 'Log Out (Guest Mode)'}</span>
                </button>
              </div>

              {/* Leader Switcher Directory */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <label className="text-xs font-black uppercase tracking-wider text-[#073D55]">
                    {isAr ? 'التبديل السريع إلى قائد آخر:' : 'Switch to Another Leader Profile:'}
                  </label>
                  <div className="relative w-full sm:w-64">
                    <span className="material-symbols-outlined text-sm absolute top-1/2 -translate-y-1/2 left-3 text-slate-400">search</span>
                    <input
                      type="text"
                      value={switchLeaderSearch}
                      onChange={(e) => setSwitchLeaderSearch(e.target.value)}
                      placeholder={isAr ? 'بحث بالاسم أو المدينة...' : 'Search name or city...'}
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-[#073D55] placeholder-slate-400 focus:outline-none focus:border-[#3AA5AF]"
                    />
                  </div>
                </div>

                {/* Leaders Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                  {profiles
                    .filter((p) => {
                      if (!switchLeaderSearch.trim()) return true;
                      const q = switchLeaderSearch.toLowerCase();
                      return (
                        p.fullName.toLowerCase().includes(q) ||
                        p.city.toLowerCase().includes(q) ||
                        (p.assignedMinistry && p.assignedMinistry.toLowerCase().includes(q))
                      );
                    })
                    .map((p) => {
                      const isCurrent = activeProfile?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            if (onSelectProfile) onSelectProfile(p.id);
                            onSelectRole?.('leader');
                            setShowSwitchLeaderModal(false);
                            setSwitchLeaderSearch('');
                            setActiveTab('profile-view');
                          }}
                          className={`p-2.5 rounded-xl border text-left rtl:text-right flex items-center justify-between gap-3 transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-[#E6F4F6] border-[#3AA5AF] ring-1 ring-[#3AA5AF]'
                              : 'bg-white hover:bg-[#F4FAFC] border-slate-200 hover:border-[#3AA5AF]/50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <LeaderAvatar
                              photo={p.photo}
                              gender={p.gender}
                              alt={p.fullName}
                              className="w-9 h-9 rounded-lg shrink-0"
                              imgClassName="w-9 h-9 rounded-lg object-cover"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#073D55] truncate">{p.fullName}</div>
                              <div className="text-[10px] text-[#778C8E] truncate">{p.city} • {p.assignedMinistry || 'Leader'}</div>
                            </div>
                          </div>

                          {isCurrent ? (
                            <span className="text-[9px] font-black uppercase text-[#3AA5AF] bg-[#3AA5AF]/10 px-2 py-0.5 rounded-md shrink-0">
                              {isAr ? 'الحالي' : 'Active'}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400 group-hover:text-[#3AA5AF] shrink-0">
                              {isAr ? 'تبديل' : 'Switch'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-[#073D55]/10 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowSwitchLeaderModal(false);
                  if (onOpenRoleSelector) {
                    onOpenRoleSelector();
                  } else {
                    setShowRoleModal(true);
                  }
                }}
                className="text-xs font-bold text-[#3AA5AF] hover:text-[#073D55] flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">tune</span>
                <span>{isAr ? 'فتح محدد الأدوار الكامل' : 'All Roles & Permissions'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowSwitchLeaderModal(false);
                  setSwitchLeaderSearch('');
                }}
                className="px-5 py-2 bg-[#073D55] hover:bg-[#0A5676] text-white text-xs font-bold uppercase rounded-xl transition-colors cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visit Notifications & Access Hub Modal */}
      {showHub && (
        <VisitNotificationsHubModal
          isOpen={showHub}
          onClose={() => setHubOpen(false)}
          currentUserId={activeProfile?.id || ''}
          currentRole={userRole}
          profiles={profiles}
          visitPasses={visitPasses}
          onApproveRequest={(passId, duration) => {
            if (onApproveVisitRequest) onApproveVisitRequest(passId, duration);
          }}
          onRejectRequest={(passId) => {
            if (onRejectVisitRequest) onRejectVisitRequest(passId);
          }}
          onRevokePass={(passId) => {
            if (onRevokeVisitPass) onRevokeVisitPass(passId);
          }}
          onSelectProfile={(id) => {
            onSelectProfile(id);
            setActiveTab('profile-view');
          }}
          onOpenInviteModal={() => {
            if (onOpenInviteModal) onOpenInviteModal();
          }}
        />
      )}
    </header>
  );
};
