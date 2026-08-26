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
import { validateOwnerOrAdminCredentials } from '../data/ownerAccount';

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
  onLogout?: () => void;
  onOpenAuthModal?: () => void;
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
  onLogout,
  onOpenAuthModal,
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
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [internalVisitHubOpen, setInternalVisitHubOpen] = useState(false);
  const [adminIdentifier, setAdminIdentifier] = useState('');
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
          ? 'بيانات تسجيل الدخول غير صحيحة. يرجى التحقق من اسم المستخدم أو البريد الإلكتروني وكلمة المرور.'
          : 'Invalid credentials. Please check your username/email and password.'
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
            onClick={() => setShowAccountModal(true)}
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
              onClick={() => setShowAccountModal(true)}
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
              onClick={() => onOpenAuthModal ? onOpenAuthModal() : setActiveTab('register')}
              className="bg-[#3AA5AF] text-[#073D55] px-2.5 sm:px-3 py-1 text-xs uppercase font-bold tracking-wider rounded hover:bg-[#4cbcc7] transition-colors"
            >
              {isAr ? 'تسجيل الدخول' : 'Sign In'}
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
                <div 
                  className="px-4 py-2.5 bg-[#073D55]/80 cursor-pointer hover:bg-[#073D55] transition-colors"
                  onClick={() => {
                    setIsMenuOpen(false);
                    setShowAccountModal(true);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-wider text-[#3AA5AF] font-bold">
                      {language === 'ar' ? 'الحساب المسجل' : 'Logged In Account'}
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

              {/* Role info Pill in Drawer */}
              <div className="p-2 bg-[#031E2A]/60 flex items-center justify-between px-4">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">{currentRoleDef.icon}</span>
                  <span>{isAr ? 'الدور النشط' : 'Active Role'}:</span>
                </span>
                <span
                  className="px-2.5 py-1 rounded text-[10px] font-extrabold uppercase border"
                  style={{
                    backgroundColor: currentRoleDef.bgColor,
                    color: currentRoleDef.color,
                    borderColor: currentRoleDef.borderColor,
                  }}
                >
                  {isAr ? currentRoleDef.badgeAr : currentRoleDef.badgeEn}
                </span>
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
                    setIsMenuOpen(false);
                    if (onLogout) {
                      onLogout();
                    } else if (onOpenAuthModal) {
                      onOpenAuthModal();
                    }
                  }}
                  className="w-full px-4 py-2 text-left hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base text-rose-400">logout</span>
                  <span>{language === 'ar' ? 'تسجيل الخروج' : 'Log Out'}</span>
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
                  {isAr ? 'أدخل بيانات الاعتماد للمالك أو المسؤول' : 'Enter administrator or owner security credentials'}
                </p>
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
                  placeholder={isAr ? 'أدخل اسم المستخدم أو البريد' : 'Enter username or email'}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] font-medium focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  {isAr ? 'كلمة المرور' : 'Password'}
                </label>
                <input
                  type="password"
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  placeholder="••••••••"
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

      {/* Authenticated Account Profile Modal */}
      {showAccountModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white text-[#073D55] max-w-md w-full rounded-2xl p-6 border-2 border-[#3AA5AF] shadow-2xl animate-fade-in relative font-['Be_Vietnam_Pro']">
            <button
              onClick={() => setShowAccountModal(false)}
              className="absolute top-4 right-4 text-[#778C8E] hover:text-[#073D55] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="flex items-center gap-3.5 mb-5 pb-4 border-b border-[#073D55]/10">
              <div className="relative">
                <LeaderAvatar
                  photo={activeProfile?.photo}
                  gender={activeProfile?.gender}
                  alt={activeProfile?.fullName || 'User'}
                  className="w-14 h-14 rounded-2xl shadow-sm"
                  imgClassName="w-14 h-14 rounded-2xl object-cover border-2 border-[#3AA5AF]"
                />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#3AA5AF]">
                    {isAr ? 'الحساب المسجل حالياً' : 'Authenticated Session'}
                  </span>
                </div>
                <h3 className="font-['Cinzel'] font-bold text-base text-[#073D55] truncate">
                  {activeProfile?.fullName || 'HCCT Owner'}
                </h3>
                <div className="flex items-center gap-1.5 flex-wrap mt-1">
                  {profileRoleDef && (
                    <span
                      className="text-[9px] font-extrabold px-2 py-0.5 rounded-full border uppercase"
                      style={{
                        backgroundColor: profileRoleDef.bgColor,
                        color: profileRoleDef.color,
                        borderColor: profileRoleDef.borderColor,
                      }}
                    >
                      {isAr ? profileRoleDef.badgeAr : profileRoleDef.badgeEn}
                    </span>
                  )}
                  <span className="text-[10px] font-bold text-slate-500">
                    {activeProfile?.city || 'Aleppo'}, {isAr ? 'سوريا' : 'Syria'}
                  </span>
                </div>
              </div>
            </div>

            {/* Account Details Box */}
            <div className="bg-[#F4FAFC] rounded-xl p-3.5 border border-[#073D55]/10 space-y-2 mb-5 text-xs">
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-semibold">{isAr ? 'البريد الإلكتروني:' : 'Email:'}</span>
                <span className="font-bold text-[#073D55] font-mono">{activeProfile?.email || 'ct.aleppo1@gmail.com'}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-semibold">{isAr ? 'حالة التوثيق:' : 'Account Status:'}</span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                  <span className="material-symbols-outlined text-sm">verified</span>
                  <span>{isAr ? 'موثق ومفعل' : 'Active & Verified'}</span>
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-semibold">{isAr ? 'الصلاحيات:' : 'System Access:'}</span>
                <span className="font-bold text-[#073D55]">
                  {hasAdminAccess ? (isAr ? 'صلاحيات المالك والمسؤول الكاملة' : 'Full Owner & Admin') : (isAr ? 'عضو قيادي مسجل' : 'Registered Leader')}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2.5">
              <button
                onClick={() => {
                  setShowAccountModal(false);
                  if (activeProfile) {
                    onSelectProfile(activeProfile.id);
                  }
                  setActiveTab('profile-view');
                }}
                className="w-full py-2.5 bg-[#073D55] hover:bg-[#052B3C] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <span className="material-symbols-outlined text-sm">badge</span>
                <span>{isAr ? 'عرض وتعديل ملفي الشخصي' : 'View My Profile'}</span>
              </button>

              {hasAdminAccess && (
                <button
                  onClick={() => {
                    setShowAccountModal(false);
                    setActiveTab('admin');
                  }}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
                  <span>{isAr ? 'لوحة تحكم المسؤول (Admin Panel)' : 'Admin Dashboard'}</span>
                </button>
              )}

              <button
                onClick={() => {
                  setShowAccountModal(false);
                  if (onLogout) {
                    onLogout();
                  } else if (onOpenAuthModal) {
                    onOpenAuthModal();
                  }
                }}
                className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
              >
                <span className="material-symbols-outlined text-sm">logout</span>
                <span>{isAr ? 'تسجيل الخروج من الحساب' : 'Log Out of Account'}</span>
              </button>
            </div>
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
