import React, { useState, useEffect } from 'react';
import { LeaderProfile, SiteSettings, ViewTab, UserRole, CityOption, ProfileVisitPass, VisitDuration } from './types';
import { INITIAL_PROFILES } from './data/mockProfiles';
import { DEFAULT_SITE_SETTINGS } from './data/defaultSettings';
import { DEFAULT_OWNER_PROFILE } from './data/ownerAccount';
import { LandingHomePage } from './components/LandingHomePage';
import { Navbar } from './components/Navbar';
import { LeaderLobby } from './components/LeaderLobby';
import { RegistrationPage } from './components/RegistrationPage';
import { ProfileWizard } from './components/ProfileWizard';
import { ProfileDisplay } from './components/ProfileDisplay';
import { AdminApprovalView } from './components/AdminApprovalView';
import { AboutUsView } from './components/AboutUsView';
import { LeadersLobbyView } from './components/LeadersLobbyView';
import { ResourceLibraryView } from './components/ResourceLibraryView';
import { MonthlyCalendarView } from './components/MonthlyCalendarView';
import { AuthPortalModal } from './components/AuthPortalModal';
import { Footer } from './components/Footer';
import { getProfileSlug } from './utils/slug';
import { loadProfilesFromStorage, saveProfilesToStorage } from './utils/storage';
import { isAnyAdmin } from './utils/roles';
import { normalizeGroupName, migrateProfilesGroups } from './utils/groupUtils';
import {
  getCurrentSession,
  saveCurrentSession,
  clearCurrentSession,
  promoteUserRole,
  updateAccountStatus,
  AuthSession,
} from './utils/authManager';
import {
  INITIAL_VISIT_PASSES,
  loadVisitPassesFromStorage,
  saveVisitPassesToStorage,
  createVisitPass,
  updateVisitPassStatus,
} from './utils/visitPermissions';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ErrorDebugModal } from './components/ErrorDebugModal';
import { ContactUsModal } from './components/ContactUsModal';
import {
  initGlobalErrorTracking,
  captureWarning,
  captureError,
} from './utils/errorTracker';

const PROFILES_STORAGE_KEY = 'leap_leadership_profiles_v1';
const SETTINGS_STORAGE_KEY = 'leap_site_settings_v1';
const ADMIN_STORAGE_KEY = 'leap_is_admin_v1';

function MainApp() {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  // Active user auth session (null on first visit until login)
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => {
    return getCurrentSession();
  });

  // Controls authentication portal modal (open if not logged in or requested)
  const [showAuthModal, setShowAuthModal] = useState<boolean>(() => {
    return !getCurrentSession();
  });

  const [profiles, setProfiles] = useState<LeaderProfile[]>(() => {
    const loaded = loadProfilesFromStorage(PROFILES_STORAGE_KEY, INITIAL_PROFILES);
    const { profiles: migratedProfiles } = migrateProfilesGroups(loaded);
    return migratedProfiles;
  });

  const [visitPasses, setVisitPasses] = useState<ProfileVisitPass[]>(() => {
    return loadVisitPassesFromStorage(INITIAL_VISIT_PASSES);
  });

  const [isVisitHubOpen, setIsVisitHubOpen] = useState(false);
  const [isDebugModalOpen, setIsDebugModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  // Initialize global error tracking on app boot
  useEffect(() => {
    initGlobalErrorTracking();
  }, []);

  // Global keyboard shortcut (Ctrl+Shift+D or Cmd+Shift+D) to toggle Debug Modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        setIsDebugModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.videoUrl && parsed.aboutUs) {
          // Sanitize any legacy 'Syria' keys from currentLeadersOfTheMonth and history
          if (parsed.currentLeadersOfTheMonth) {
            delete parsed.currentLeadersOfTheMonth['Syria'];
            delete parsed.currentLeadersOfTheMonth['syria'];
          }
          if (Array.isArray(parsed.leaderOfTheMonthHistory)) {
            parsed.leaderOfTheMonthHistory = parsed.leaderOfTheMonthHistory.filter(
              (h: any) => h.city !== 'Syria' && h.city !== 'syria'
            );
          }
          if (!parsed.contactUs) {
            parsed.contactUs = DEFAULT_SITE_SETTINGS.contactUs;
          }
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load site settings:', e);
    }
    return DEFAULT_SITE_SETTINGS;
  });

  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    const session = getCurrentSession();
    if (session) return session.isAdmin;
    try {
      const saved = localStorage.getItem(ADMIN_STORAGE_KEY);
      return saved === 'true';
    } catch (e) {
      return true;
    }
  });

  const [userRole, setUserRole] = useState<UserRole>(() => {
    const session = getCurrentSession();
    if (session) return session.role;
    try {
      const savedRole = localStorage.getItem('leap_user_role_v1') as UserRole;
      if (
        savedRole === 'master_admin' ||
        savedRole === 'system_admin' ||
        savedRole === 'leader' ||
        savedRole === 'trainer' ||
        savedRole === 'volunteer' ||
        savedRole === 'guest'
      ) {
        return savedRole;
      }
      if (savedRole === 'admin') return 'master_admin';
      return isAdmin ? 'master_admin' : 'leader';
    } catch (e) {
      return 'master_admin';
    }
  });

  const handleRoleChange = (role: UserRole) => {
    const normalizedRole = role === 'admin' ? 'master_admin' : role;
    setUserRole(normalizedRole);
    try {
      localStorage.setItem('leap_user_role_v1', normalizedRole);
    } catch (e) {
      console.error('Failed to save role', e);
    }
    const adminActive = isAnyAdmin(normalizedRole);
    setIsAdmin(adminActive);
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, String(adminActive));
    } catch (e) {}
  };

  // Currently authenticated/logged-in leader identity
  const [loggedInLeaderId, setLoggedInLeaderId] = useState<string>(() => {
    const session = getCurrentSession();
    if (session) return session.profileId;
    try {
      const saved = localStorage.getItem('leap_logged_in_leader_id_v1');
      if (saved) return saved;
    } catch (e) {}
    return profiles[0]?.id || DEFAULT_OWNER_PROFILE.id;
  });

  // Profile currently being viewed or edited
  const [activeProfileId, setActiveProfileId] = useState<string>(
    profiles[0]?.id || DEFAULT_OWNER_PROFILE.id
  );

  const [activeTab, setActiveTab] = useState<ViewTab>('home');

  // Handle successful login or signup from AuthPortalModal
  const handleAuthSuccess = (session: AuthSession, newProfile?: LeaderProfile) => {
    setAuthSession(session);
    setShowAuthModal(false);
    setUserRole(session.role);
    setIsAdmin(session.isAdmin);
    setLoggedInLeaderId(session.profileId);
    setActiveProfileId(session.profileId);

    if (newProfile) {
      setProfiles((prev) => {
        const exists = prev.some((p) => p.id === newProfile.id);
        return exists ? prev : [newProfile, ...prev];
      });
    }
  };

  // Handle user logout
  const handleLogout = () => {
    clearCurrentSession();
    setAuthSession(null);
    setShowAuthModal(true);
    setActiveTab('home');
  };

  // Handle user opening the auth portal modal explicitly
  const handleOpenAuthModal = () => {
    setShowAuthModal(true);
  };

  // Save logged in leader ID to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('leap_logged_in_leader_id_v1', loggedInLeaderId);
    } catch (e) {
      console.error('Failed to save logged-in leader ID:', e);
    }
  }, [loggedInLeaderId]);

  // Save profiles to localStorage whenever updated safely
  useEffect(() => {
    saveProfilesToStorage(PROFILES_STORAGE_KEY, profiles);
  }, [profiles]);

  // Save visitPasses to localStorage whenever updated
  useEffect(() => {
    saveVisitPassesToStorage(visitPasses);
  }, [visitPasses]);

  // Save siteSettings to localStorage whenever updated
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(siteSettings));
    } catch (e) {
      console.error('Failed to save site settings:', e);
    }
  }, [siteSettings]);

  // Save admin mode state
  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, String(isAdmin));
    } catch (e) {
      console.error('Failed to save admin state:', e);
    }
  }, [isAdmin]);

  // Check URL path and parameters on mount and handle popstate navigation
  useEffect(() => {
    const handleUrlSync = () => {
      const pathname = window.location.pathname;
      const searchParams = new URLSearchParams(window.location.search);
      const urlProfileParam = searchParams.get('profile') || searchParams.get('id');
      const urlTab = searchParams.get('tab') as ViewTab | null;

      // Extract candidate slug from path /leaders/name.surname or /leaders/id
      let pathSlug = '';
      if (pathname.includes('/leaders/')) {
        pathSlug = pathname.split('/leaders/')[1]?.split('/')[0]?.trim() || '';
      }

      const candidateSlug = pathSlug || urlProfileParam || '';

      if (candidateSlug) {
        const found = profiles.find((p) => {
          const slug = getProfileSlug(p);
          return (
            slug.toLowerCase() === candidateSlug.toLowerCase() ||
            p.id.toLowerCase() === candidateSlug.toLowerCase()
          );
        });

        if (found) {
          setActiveProfileId(found.id);
          setActiveTab(urlTab || 'profile-view');
          return;
        } else {
          // Resolve silent navigation failure: record diagnostic log and provide user notification
          captureWarning(`Navigation profile target not found: "${candidateSlug}"`, 'navigation', {
            candidateSlug,
            pathname,
            urlProfileParam,
            availableProfiles: profiles.map((p) => ({ id: p.id, slug: getProfileSlug(p) })),
          });
          setNavNotice(
            isAr
              ? `لم يتم العثور على القائد المطلوب (${candidateSlug}). تم توجيهك إلى دليل القادة.`
              : `Requested leader profile "${candidateSlug}" was not found. Redirected to Directory.`
          );
          setActiveTab('leaders');
          window.history.replaceState({}, '', '/?tab=leaders');
          return;
        }
      }

      if (urlTab) {
        if (urlTab === 'admin' && !isAdmin) {
          setActiveTab('leaders');
        } else if (urlTab === 'lobby') {
          setActiveTab('leaders');
        } else {
          setActiveTab(urlTab);
        }
      }
    };

    handleUrlSync();

    window.addEventListener('popstate', handleUrlSync);
    return () => window.removeEventListener('popstate', handleUrlSync);
  }, [profiles, isAdmin]);

  // Sync active profile & tab state to browser URL (/leaders/name.surname)
  useEffect(() => {
    const activeP = profiles.find((p) => p.id === activeProfileId);
    let targetPath = window.location.pathname;
    const searchParams = new URLSearchParams(window.location.search);

    if (activeTab === 'profile-view' || activeTab === 'wizard') {
      if (activeP) {
        const slug = getProfileSlug(activeP);
        targetPath = `/leaders/${slug}`;
        searchParams.delete('profile'); // Clean up old query params
      }
    } else if (activeTab === 'home') {
      targetPath = '/';
      searchParams.delete('profile');
      searchParams.delete('tab');
    } else {
      targetPath = '/';
      searchParams.set('tab', activeTab);
      searchParams.delete('profile');
    }

    const newSearch = searchParams.toString();
    const newUrl = `${targetPath}${newSearch ? '?' + newSearch : ''}`;

    if (window.location.pathname + window.location.search !== newUrl) {
      window.history.pushState({ path: newUrl }, '', newUrl);
    }
  }, [activeProfileId, activeTab, profiles]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;

  const isCurrentAccountPending =
    !isAdmin &&
    !isAnyAdmin(userRole) &&
    ((authSession && authSession.status === 'Pending Approval') ||
      (activeProfile && activeProfile.id === loggedInLeaderId && activeProfile.status === 'Pending Approval'));

  // Registration handler for first-time sign-up
  const handleRegisterComplete = (newProfile: LeaderProfile) => {
    setProfiles((prev) => [newProfile, ...prev]);
    setLoggedInLeaderId(newProfile.id);
    setActiveProfileId(newProfile.id);
    setActiveTab('profile-view'); // Redirect to profile view showing Pending Admin Approval status
  };

  // Approve a leader profile (Owner or Admin action)
  const handleApproveProfile = (id: string) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: 'Approved' } : p))
    );
    updateAccountStatus(id, 'Approved');
    if (authSession && authSession.profileId === id) {
      setAuthSession({ ...authSession, status: 'Approved' });
    }
  };

  // Reject a leader profile (Owner or Admin action)
  const handleRejectProfile = (id: string) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: 'Rejected' } : p))
    );
    updateAccountStatus(id, 'Rejected');
    if (authSession && authSession.profileId === id) {
      setAuthSession({ ...authSession, status: 'Rejected' });
    }
  };

  // Update a leader's group
  const handleUpdateProfileGroup = (id: string, group: string) => {
    const normalizedGroup = normalizeGroupName(group);
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, group: normalizedGroup } : p))
    );
  };

  // Site Settings update handler
  const handleUpdateSiteSettings = (newSettings: SiteSettings) => {
    setSiteSettings(newSettings);
    if (newSettings.defaultAvatarStyle) {
      try {
        localStorage.setItem('leap_active_avatar_style', newSettings.defaultAvatarStyle);
        window.dispatchEvent(new CustomEvent('leap-avatar-style-changed', { detail: newSettings.defaultAvatarStyle }));
      } catch {}
    }
  };

  // Profile Wizard Save Handler
  const handleSaveProfile = (updatedProfile: LeaderProfile, completeAndNavigate = false) => {
    const normalizedProfile = {
      ...updatedProfile,
      group: normalizeGroupName(updatedProfile.group) || 'G01',
    };
    setProfiles((prev) =>
      prev.map((p) => (p.id === normalizedProfile.id ? normalizedProfile : p))
    );
    if (completeAndNavigate) {
      setActiveTab('profile-view');
    }
  };

  // Select profile from list
  const handleSelectProfile = (id: string) => {
    setActiveProfileId(id);
    setActiveTab('profile-view');
  };

  // Visit Pass Handlers
  const handleRequestVisit = (targetProfileId: string, message: string) => {
    const requester = profiles.find((p) => p.id === loggedInLeaderId) || loggedInProfile;
    const target = profiles.find((p) => p.id === targetProfileId);
    const newPass = createVisitPass({
      type: 'request',
      requesterId: loggedInLeaderId,
      requesterName: requester?.fullName || `${requester?.name} ${requester?.surname}`,
      requesterRole: userRole,
      requesterPhoto: requester?.photo,
      requesterEmail: requester?.email,
      targetProfileId,
      targetLeaderName: target?.fullName,
      duration: '1_week',
      message,
      status: 'pending',
    });

    setVisitPasses((prev) => {
      const filtered = prev.filter(
        (p) => !(p.requesterId === loggedInLeaderId && p.targetProfileId === targetProfileId)
      );
      return [newPass, ...filtered];
    });
  };

  const handleApproveVisitRequest = (passId: string, duration: VisitDuration) => {
    setVisitPasses((prev) =>
      prev.map((p) =>
        p.id === passId ? updateVisitPassStatus(p, 'approved', duration) : p
      )
    );
  };

  const handleRejectVisitRequest = (passId: string) => {
    setVisitPasses((prev) =>
      prev.map((p) =>
        p.id === passId ? updateVisitPassStatus(p, 'rejected') : p
      )
    );
  };

  const handleRevokeVisitPass = (passId: string) => {
    setVisitPasses((prev) =>
      prev.map((p) =>
        p.id === passId ? updateVisitPassStatus(p, 'revoked') : p
      )
    );
  };

  const handleSendInvitation = (recipientProfileId: string, duration: VisitDuration, message: string) => {
    const currentLeader = profiles.find((p) => p.id === loggedInLeaderId) || loggedInProfile;
    const recipient = profiles.find((p) => p.id === recipientProfileId);

    const newPass = createVisitPass({
      type: 'invitation',
      requesterId: recipientProfileId,
      requesterName: recipient?.fullName || `${recipient?.name} ${recipient?.surname}`,
      requesterRole: recipient?.role || 'leader',
      requesterPhoto: recipient?.photo,
      requesterEmail: recipient?.email,
      targetProfileId: loggedInLeaderId,
      targetLeaderName: currentLeader?.fullName,
      duration,
      message,
      status: 'approved',
    });

    setVisitPasses((prev) => {
      const filtered = prev.filter(
        (p) => !(p.requesterId === recipientProfileId && p.targetProfileId === loggedInLeaderId)
      );
      return [newPass, ...filtered];
    });
  };

  const handleUpdateUserRole = (profileId: string, newRole: UserRole) => {
    // 1. Update in profiles state
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id === profileId) {
          return { ...p, role: newRole };
        }
        return p;
      })
    );

    // 2. Update in auth accounts and active session
    promoteUserRole(profileId, newRole);

    // 3. If currently logged in user is being changed, update active userRole and isAdmin state
    if (loggedInLeaderId === profileId) {
      setUserRole(newRole);
      const isAdm = newRole === 'master_admin' || newRole === 'system_admin';
      setIsAdmin(isAdm);
    }
  };

  const loggedInProfile = profiles.find((p) => p.id === loggedInLeaderId) || profiles[0] || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4FAFC] text-[#073D55] font-['Be_Vietnam_Pro'] antialiased">
      
      {/* Top Bar Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeProfile={loggedInProfile}
        profiles={profiles}
        isAdmin={isAdmin}
        onToggleAdmin={setIsAdmin}
        onSelectProfile={(id) => {
          setLoggedInLeaderId(id);
          setActiveProfileId(id);
        }}
        userRole={userRole}
        onSelectRole={handleRoleChange}
        visitPasses={visitPasses}
        onApproveVisitRequest={handleApproveVisitRequest}
        onRejectVisitRequest={handleRejectVisitRequest}
        onRevokeVisitPass={handleRevokeVisitPass}
        isVisitHubOpen={isVisitHubOpen}
        onSetVisitHubOpen={setIsVisitHubOpen}
        onLogout={handleLogout}
        onOpenAuthModal={handleOpenAuthModal}
      />

      {/* Primary Authentication & Registration Portal Modal */}
      <AuthPortalModal
        isOpen={showAuthModal}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Dismissible Navigation Notice Banner */}
      {navNotice && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-between animate-fade-in font-medium">
          <div className="flex items-center gap-2 max-w-4xl mx-auto">
            <span className="material-symbols-outlined text-amber-600 text-base shrink-0">info</span>
            <span>{navNotice}</span>
          </div>
          <button
            onClick={() => setNavNotice(null)}
            className="text-amber-800 hover:text-amber-950 font-bold px-2 py-0.5 rounded hover:bg-amber-500/20 text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Pending Account Approval Banner for Logged-In Users */}
      {isCurrentAccountPending && (
        <div className="bg-amber-100 border-b-2 border-amber-400 px-4 py-2.5 text-xs text-amber-950 flex items-center justify-between shadow-xs animate-fade-in font-medium">
          <div className="flex items-center gap-2.5 max-w-4xl mx-auto">
            <span className="material-symbols-outlined text-amber-700 text-base shrink-0">hourglass_top</span>
            <span>
              {isAr
                ? 'حسابك بانتظار موافقة المالك الرئيسي أو المشرفين. سيتم تفعيل كامل الصلاحيات والنشر في الدليل فور المراجعة والاعتماد.'
                : 'Your account is currently pending review & approval by the Program Owner or Administrator. Full directory access will be activated once approved.'}
            </span>
          </div>
          <span className="px-2 py-0.5 bg-amber-200 border border-amber-300 text-amber-900 text-[10px] font-black uppercase rounded shrink-0 hidden sm:inline-block">
            {isAr ? 'قيد المراجعة' : 'Pending Approval'}
          </span>
        </div>
      )}

      {/* Main App Content Views Protected by Unified Error Boundary */}
      <div className="flex-1">
        <ErrorBoundary
          onOpenDebugModal={() => setIsDebugModalOpen(true)}
          onReset={() => {
            setActiveTab('home');
            setActiveProfileId(profiles[0]?.id || DEFAULT_OWNER_PROFILE.id);
          }}
        >
          {activeTab === 'home' && (
            <LandingHomePage
              profiles={profiles}
              siteSettings={siteSettings}
              onSelectProfile={handleSelectProfile}
              onNavigateLobby={() => setActiveTab('leaders')}
              onNavigateRegister={() => setActiveTab('register')}
              onNavigateAbout={() => setActiveTab('about')}
              onNavigateCalendar={() => setActiveTab('calendar')}
            />
          )}

          {(activeTab === 'leaders' || activeTab === 'lobby') && (
            <LeaderLobby
              profiles={profiles}
              activeProfile={activeProfile}
              siteSettings={siteSettings}
              isAdmin={isAdmin}
              userRole={userRole}
              currentUserId={loggedInLeaderId}
              visitPasses={visitPasses}
              onOpenVisitHub={() => setIsVisitHubOpen(true)}
              onSelectProfile={handleSelectProfile}
              onNavigateRegister={() => setActiveTab('register')}
              onNavigateWizard={() => {
                // Set the wizard target to the logged-in leader's own profile unless admin
                if (!isAdmin && !isAnyAdmin(userRole)) {
                  setActiveProfileId(loggedInLeaderId);
                }
                setActiveTab('wizard');
              }}
              onNavigateAdmin={() => {
                if (isAdmin) {
                  setActiveTab('admin');
                }
              }}
            />
          )}

          {activeTab === 'register' && (
            <RegistrationPage
              onRegisterComplete={handleRegisterComplete}
              onCancel={() => setActiveTab('leaders')}
            />
          )}

          {activeTab === 'wizard' && activeProfile && (
            (() => {
              const canEdit = isAnyAdmin(userRole) || isAdmin || (loggedInLeaderId === activeProfile.id);
              if (!canEdit) {
                return (
                  <div className="max-w-lg mx-auto my-16 p-8 bg-white rounded-2xl border border-amber-300 shadow-md text-center">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <span className="material-symbols-outlined text-3xl">lock</span>
                    </div>
                    <h2 className="text-xl font-bold text-[#073D55] font-['Cinzel']">
                      Access Restricted / صلاحية مقيدة
                    </h2>
                    <p className="text-xs text-[#778C8E] mt-2 mb-6 leading-relaxed">
                      Leaders are only permitted to edit their own profile. You cannot modify profiles belonging to other leaders.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        onClick={() => {
                          setActiveProfileId(loggedInLeaderId);
                          setActiveTab('wizard');
                        }}
                        className="w-full sm:w-auto px-5 py-2.5 bg-[#073D55] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#0A5676] transition-colors cursor-pointer"
                      >
                        Edit My Profile
                      </button>
                      <button
                        onClick={() => setActiveTab('leaders')}
                        className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 text-[#073D55] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        Back to Directory
                      </button>
                    </div>
                  </div>
                );
              }
              return (
                <ProfileWizard
                  key={activeProfile.id}
                  profile={activeProfile}
                  onSaveProfile={handleSaveProfile}
                  onCancel={() => setActiveTab('profile-view')}
                  isAdmin={isAdmin}
                  userRole={userRole}
                />
              );
            })()
          )}

          {activeTab === 'profile-view' && activeProfile && (
            <ProfileDisplay
              key={activeProfile.id}
              profile={activeProfile}
              allProfiles={profiles}
              siteSettings={siteSettings}
              onSelectProfile={handleSelectProfile}
              onEditProfile={() => {
                const canEdit = isAnyAdmin(userRole) || isAdmin || (loggedInLeaderId === activeProfile.id);
                if (canEdit) {
                  setActiveTab('wizard');
                }
              }}
              onBackToLobby={() => setActiveTab('leaders')}
              onApproveProfile={handleApproveProfile}
              isAdmin={isAdmin}
              userRole={userRole}
              loggedInUserId={loggedInLeaderId}
              isOwner={loggedInLeaderId === activeProfile.id}
              visitPasses={visitPasses}
              onRequestVisit={handleRequestVisit}
              onSendInvitation={handleSendInvitation}
              onApproveVisitRequest={handleApproveVisitRequest}
              onRejectVisitRequest={handleRejectVisitRequest}
              onRevokeVisitPass={handleRevokeVisitPass}
              onOpenVisitHub={() => setIsVisitHubOpen(true)}
            />
          )}

          {activeTab === 'admin' && (
            isAdmin ? (
              <AdminApprovalView
                profiles={profiles}
                siteSettings={siteSettings}
                onApproveProfile={handleApproveProfile}
                onRejectProfile={handleRejectProfile}
                onSelectProfile={handleSelectProfile}
                onUpdateProfileGroup={handleUpdateProfileGroup}
                onUpdateSiteSettings={handleUpdateSiteSettings}
                onUpdateUserRole={handleUpdateUserRole}
                onBackToLobby={() => setActiveTab('leaders')}
                userRole={userRole}
                onSelectRole={handleRoleChange}
              />
            ) : (
              <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-2xl border border-rose-300 shadow-md text-center">
                <span className="material-symbols-outlined text-4xl text-rose-500 mb-2">lock</span>
                <h2 className="text-lg font-bold text-[#073D55] font-['Cinzel']">Admin Access Required</h2>
                <p className="text-xs text-[#778C8E] mt-1 mb-4">
                  You must log in as an administrator to access the Admin Panel tools.
                </p>
                <button
                  onClick={() => setActiveTab('leaders')}
                  className="px-6 py-2 bg-[#073D55] text-white text-xs font-bold uppercase rounded-lg"
                >
                  Return to Directory
                </button>
              </div>
            )
          )}

          {activeTab === 'about' && (
            <AboutUsView
              siteSettings={siteSettings}
              onNavigateLobby={() => setActiveTab('leaders')}
              onNavigateRegister={() => setActiveTab('register')}
            />
          )}

          {activeTab === 'leaders-lobby' && (
            <LeadersLobbyView onNavigateLobby={() => setActiveTab('leaders')} />
          )}

          {activeTab === 'resources' && (
            <ResourceLibraryView onNavigateLobby={() => setActiveTab('leaders')} />
          )}

          {activeTab === 'calendar' && (
            <MonthlyCalendarView
              profiles={profiles}
              activeProfile={activeProfile}
              isAdmin={isAdmin}
              userRole={userRole}
              onSelectProfile={handleSelectProfile}
              onNavigateLobby={() => setActiveTab('leaders')}
            />
          )}
        </ErrorBoundary>
      </div>

      {/* Footer with Contact Us modal trigger, CHC link, Leadership terms, and Diagnostic Debug trigger */}
      <Footer
        onOpenContactUs={() => setIsContactModalOpen(true)}
        siteSettings={siteSettings}
        onOpenDebugLogs={() => setIsDebugModalOpen(true)}
      />

      {/* Contact Us Modal */}
      <ContactUsModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        siteSettings={siteSettings}
      />

      {/* Unified Error & Diagnostics Debug Modal */}
      <ErrorDebugModal
        isOpen={isDebugModalOpen}
        onClose={() => setIsDebugModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <MainApp />
    </LanguageProvider>
  );
}
