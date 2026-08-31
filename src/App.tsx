import React, { useState, useEffect, useRef } from 'react';
import {navigationGuard} from './utils/navigationGuard';
import {canAccessView} from './utils/accessPolicy';
import { LeaderProfile, SiteSettings, ViewTab, UserRole, ProfileVisitPass, VisitDuration } from './types';
import { DEFAULT_SITE_SETTINGS } from './data/defaultSettings';
const LandingHomePage = React.lazy(() => import('./components/LandingHomePage').then(module => ({default:module.LandingHomePage})));
import { Navbar } from './components/Navbar';
const LeaderLobby = React.lazy(() => import('./components/LeaderLobby').then(module => ({default:module.LeaderLobby})));
const RegistrationPage = React.lazy(() => import('./components/RegistrationPage').then(module => ({default:module.RegistrationPage})));
const ProfileWizard = React.lazy(() => import('./components/ProfileWizard').then(module => ({default:module.ProfileWizard})));
const ProfileDisplay = React.lazy(() => import('./components/ProfileDisplay').then(module => ({default:module.ProfileDisplay})));
const AdminApprovalView = React.lazy(() => import('./components/AdminApprovalView').then(module => ({default:module.AdminApprovalView})));
const AboutUsView = React.lazy(() => import('./components/AboutUsView').then(module => ({default:module.AboutUsView})));
const LeadersLobbyView = React.lazy(() => import('./components/LeadersLobbyView').then(module => ({default:module.LeadersLobbyView})));
const ResourceLibraryView = React.lazy(() => import('./components/ResourceLibraryView').then(module => ({default:module.ResourceLibraryView})));
const MonthlyCalendarView = React.lazy(() => import('./components/MonthlyCalendarView').then(module => ({default:module.MonthlyCalendarView})));
import { AuthPortalModal } from './components/AuthPortalModal';
import { Footer } from './components/Footer';
import { getProfileSlug } from './utils/slug';
import { readNavigation, navigationUrl } from './utils/navigation';
import { loadSiteSettingsFromStorage, saveSiteSettingsToStorage } from './utils/storage';
import { isAnyAdmin } from './utils/roles';
import { fetchProfiles, saveProfile } from './utils/profileApi';
import { normalizeGroupName } from './utils/groupUtils';
import {
  refreshCurrentSession,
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
} from './utils/errorTracker';

const SETTINGS_STORAGE_KEY = 'leap_site_settings_v1';

function MainApp() {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [profiles, setProfiles] = useState<LeaderProfile[]>([]);
  const userRole = authSession?.role ?? 'guest';
  const isAdmin = authSession?.status === 'Approved' && authSession.isAdmin === true;
  const loggedInLeaderId = authSession?.profileId ?? '';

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
    return loadSiteSettingsFromStorage(DEFAULT_SITE_SETTINGS, SETTINGS_STORAGE_KEY);
  });
  // These modules remain local until their separate server migration is verified.
  useEffect(() => { saveSiteSettingsToStorage(siteSettings, SETTINGS_STORAGE_KEY); }, [siteSettings]);
  useEffect(() => { saveVisitPassesToStorage(visitPasses); }, [visitPasses]);

  // Profile currently being viewed or edited
  const [activeProfileId, updateActiveProfileId] = useState<string>(() => readNavigation(new URL(window.location.href)).profile);

  const [activeTab, updateActiveTab] = useState<ViewTab>(() => readNavigation(new URL(window.location.href)).tab);
  const routeRef=useRef({tab:activeTab,profile:activeProfileId});
  routeRef.current={tab:activeTab,profile:activeProfileId};
  const setActiveTab: React.Dispatch<React.SetStateAction<ViewTab>> = value => {
    const next=typeof value==='function'?value(routeRef.current.tab):value;
    if(next!==routeRef.current.tab && !navigationGuard.canLeave(() => setActiveTab(next))) return;
    routeRef.current.tab=next; updateActiveTab(next);
  };
  const setActiveProfileId: React.Dispatch<React.SetStateAction<string>> = value => {
    const next=typeof value==='function'?value(routeRef.current.profile):value;
    if(next!==routeRef.current.profile && !navigationGuard.canLeave(() => setActiveProfileId(next))) return;
    routeRef.current.profile=next; updateActiveProfileId(next);
  };

  const reloadProfiles = async () => { const next = await fetchProfiles(); setProfiles(next); return next; };
  const showOperationError = (error: unknown) => setNavNotice(error instanceof Error ? error.message : 'The operation failed. Please try again.');

  const handleAuthSuccess = async (session: AuthSession, _newProfile?: LeaderProfile) => {
    setAuthSession(session); setShowAuthModal(false); setActiveProfileId(session.profileId); setActiveTab('profile-view');
    try { await reloadProfiles(); } catch (error) { showOperationError(error); }
  };
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const session = await refreshCurrentSession();
        if (cancelled) return;
        setAuthSession(session); setShowAuthModal(!session);
        if (session) {
          const next = await fetchProfiles();
          if (!cancelled) { setProfiles(next); setActiveProfileId(id => id || session.profileId); }
        }
      } catch (error) { if (!cancelled) { showOperationError(error); setShowAuthModal(true); } }
      finally { if (!cancelled) setSessionLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);
  const handleLogout = async () => {
    if(!navigationGuard.canLeave(() => { void handleLogout(); })) return;
    try {
      await clearCurrentSession();
      setAuthSession(null); setProfiles([]); setVisitPasses([]); setActiveProfileId('');
      setShowAuthModal(true); setActiveTab('home');
    } catch (error) { showOperationError(error); }
  };
  const handleOpenAuthModal = () => setShowAuthModal(true);

  // History is read only on initial render and popstate, not on every data update.
  useEffect(() => {
      const restore = () => {
        const next = readNavigation(new URL(window.location.href));
        if(!navigationGuard.canLeave(() => { setActiveTab(next.tab); setActiveProfileId(next.profile); })) {
        window.history.pushState({},'',navigationUrl(routeRef.current.tab,routeRef.current.profile));
        return;
      }
        setActiveTab(next.tab); setActiveProfileId(next.profile);
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  useEffect(() => {
    if (sessionLoading) return;
    const target = navigationUrl(activeTab, activeProfileId);
    if (window.location.pathname + window.location.search !== target) window.history.pushState({}, '', target);
  }, [activeTab, activeProfileId, sessionLoading]);
  useEffect(() => {
    if (sessionLoading || !authSession || !activeProfileId || !profiles.length) return;
    if (profiles.some(profile => profile.id === activeProfileId)) return;
    // Legacy name URLs resolve only when unambiguous. New links always use immutable IDs.
    const matches = profiles.filter(profile => getProfileSlug(profile) === activeProfileId);
    if (matches.length === 1) {
      setActiveProfileId(matches[0].id);
      window.history.replaceState({}, '', navigationUrl(activeTab, matches[0].id));
    } else {
      setNavNotice(isAr ? 'الملف غير متاح أو الرابط غير صالح.' : 'This profile is unavailable or the link is ambiguous.');
      setActiveProfileId(''); setActiveTab('leaders');
    }
  }, [profiles, sessionLoading, activeProfileId, authSession, activeTab, isAr]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || null;

  const isCurrentAccountPending =
    !isAdmin &&
    !isAnyAdmin(userRole) &&
    ((authSession && authSession.status === 'Pending Approval') ||
      (activeProfile && activeProfile.id === loggedInLeaderId && activeProfile.status === 'Pending Approval'));

  const handleApproveProfile = async (id: string) => {
    try { await updateAccountStatus(id, 'Approved'); await reloadProfiles(); }
    catch (error) { showOperationError(error); }
  };
  const handleRejectProfile = async (id: string) => {
    try { await updateAccountStatus(id, 'Rejected'); await reloadProfiles(); }
    catch (error) { showOperationError(error); }
  };
  const handleUpdateProfileGroup = async (id: string, group: string) => {
    const previous = profiles.find(p => p.id === id);
    if (!previous) return;
    try { const saved = await saveProfile(previous, { ...previous, group: normalizeGroupName(group) }); setProfiles(list => list.map(p => p.id === id ? saved : p)); }
    catch (error) { showOperationError(error); }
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

  const handleSaveProfile = async (updatedProfile: LeaderProfile, completeAndNavigate = false) => {
    const previous = profiles.find(p => p.id === updatedProfile.id);
    if (!previous) throw new Error('Profile is unavailable. Please reload.');
    const saved = await saveProfile(previous, updatedProfile);
    setProfiles(list => list.map(p => p.id === saved.id ? saved : p));
    if (completeAndNavigate) setActiveTab('profile-view');
  };

  // Select profile from list
  const handleSelectProfile = (id: string) => {
    if(!navigationGuard.canLeave(() => handleSelectProfile(id))) return;
    setActiveProfileId(id);
    setActiveTab('profile-view');
  };

  // Visit Pass Handlers
  const handleRequestVisit = (targetProfileId: string, message: string) => {
    if(authSession?.status !== 'Approved') { showOperationError(new Error('Account approval is required.')); return; }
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

  const handleApproveVisitRequest = (passId: string, duration: VisitDuration = '1_week') => {
    if(authSession?.status !== 'Approved') { showOperationError(new Error('Account approval is required.')); return; }
    setVisitPasses((prev) =>
      prev.map((p) =>
        p.id === passId ? updateVisitPassStatus(p, 'approved', duration) : p
      )
    );
  };

  const handleRejectVisitRequest = (passId: string) => {
    if(authSession?.status !== 'Approved') { showOperationError(new Error('Account approval is required.')); return; }
    setVisitPasses((prev) =>
      prev.map((p) =>
        p.id === passId ? updateVisitPassStatus(p, 'rejected') : p
      )
    );
  };

  const handleRevokeVisitPass = (passId: string) => {
    if(authSession?.status !== 'Approved') { showOperationError(new Error('Account approval is required.')); return; }
    setVisitPasses((prev) =>
      prev.map((p) =>
        p.id === passId ? updateVisitPassStatus(p, 'revoked') : p
      )
    );
  };

  const handleSendInvitation = (recipientProfileId: string, duration: VisitDuration, message: string) => {
    if(authSession?.status !== 'Approved') { showOperationError(new Error('Account approval is required.')); return; }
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

  const handleUpdateUserRole = async (profileId: string, role: UserRole) => {
    await promoteUserRole(profileId, role);
    await reloadProfiles();
  };

  const loggedInProfile = profiles.find((p) => p.id === loggedInLeaderId) || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4FAFC] text-[#073D55] font-['Be_Vietnam_Pro'] antialiased">
      
      {/* Top Bar Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeProfile={loggedInProfile}
        profiles={profiles}
        isAdmin={isAdmin}
        onSelectProfile={handleSelectProfile}
        userRole={userRole}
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
        isOpen={!sessionLoading && showAuthModal}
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
        {sessionLoading && <p role="status" className="p-8 text-center">Connecting securely… / جارٍ الاتصال الآمن</p>}
        <ErrorBoundary
          onOpenDebugModal={() => setIsDebugModalOpen(true)}
          onReset={() => {
            setActiveTab('home');
            setActiveProfileId(profiles[0]?.id || '');
          }}
        >
          <React.Suspense fallback={<p role="status" className="p-8 text-center">Loading page… / جارٍ تحميل الصفحة</p>}>
          {canAccessView(authSession,activeTab,activeProfileId) ? <>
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
              onAuthSuccess={handleAuthSuccess}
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
                currentUserId={loggedInLeaderId}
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
              currentUserId={loggedInLeaderId}
              isAdmin={isAdmin}
              userRole={userRole}
              onSelectProfile={handleSelectProfile}
              onNavigateLobby={() => setActiveTab('leaders')}
            />
          )}
          </> : <div role="status" className="max-w-lg mx-auto my-12 rounded-2xl border border-amber-300 bg-white p-8 text-center">
            <h2 className="text-xl font-bold">{isAr ? 'موافقة الحساب مطلوبة' : 'Account approval required'}</h2>
            <p className="my-4">{isAr ? 'يمكنك إكمال ملفك الشخصي أثناء انتظار المراجعة.' : 'You can complete your own profile while your account is reviewed.'}</p>
            {authSession && <button className="rounded-lg bg-[#073D55] px-4 py-2 text-white" onClick={()=>{setActiveProfileId(loggedInLeaderId);setActiveTab('wizard');}}>Edit my profile / تعديل ملفي</button>}
          </div>}
          </React.Suspense>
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
