import React, { useEffect, useRef, useState } from 'react';
import { UserRole, CityOption, GenderOption, LeaderProfile } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { LeapLogoSvg } from './LeapLogoSvg';
import {
  authenticateUser,
  registerNewAccount,
  redeemPasswordReset,
  AuthSession,
} from '../utils/authManager';
import { PUBLIC_REGISTRATION_ROLES, getRoleDefinition } from '../utils/roles';
import {useModalAccessibility} from '../utils/modalAccessibility';

interface AuthPortalModalProps {
  isOpen: boolean;
  initialTab?: 'login' | 'signup';
  onAuthSuccess: (session: AuthSession, newProfile?: LeaderProfile) => void;
}

export const AuthPortalModal: React.FC<AuthPortalModalProps> = ({
  isOpen,
  initialTab = 'login',
  onAuthSuccess,
}) => {
  const { language, setLanguage } = useLanguage();
  const isAr = language === 'ar';
  const dialogRef=useRef<HTMLDivElement>(null);
  useModalAccessibility(dialogRef,isOpen);
  useEffect(()=>{if(!isOpen)return;const gate=document.getElementById('leap-auth-portal-gate');const siblings=Array.from(gate?.parentElement?.children??[]).filter(node=>node!==gate) as HTMLElement[];siblings.forEach(node=>{node.setAttribute('aria-hidden','true');node.inert=true;});return()=>siblings.forEach(node=>{node.removeAttribute('aria-hidden');node.inert=false;});},[isOpen]);

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(initialTab);

  /**
   * Account recovery (finding L-02).
   *
   * A third mode rather than a fourth tab: recovery is a rare, remedial path reached from
   * the sign-in form, not a peer of signing in and registering, and putting it in the tab
   * bar would advertise it to everyone who is simply signing in.
   */
  const [recovering, setRecovering] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetLoading) return;
    setResetError('');
    if (resetPassword.trim().length < 15) {
      setResetError(isAr ? 'استخدم كلمة مرور من 15 حرفاً على الأقل.' : 'Use a password with at least 15 characters.');
      return;
    }
    setResetLoading(true);
    try {
      await redeemPasswordReset(resetToken.trim(), resetPassword);
      setResetDone(true);
      setResetToken(''); setResetPassword('');
    } catch (error) {
      setResetError(error instanceof Error ? error.message
        : (isAr ? 'تعذّر استخدام هذا الرمز.' : 'This reset token could not be used.'));
    } finally { setResetLoading(false); }
  };


  // Login Form State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Sign Up Form State
  const [signupName, setSignupName] = useState('');
  const [signupSurname, setSignupSurname] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupCity, setSignupCity] = useState<CityOption>('Aleppo');
  const [signupRole, setSignupRole] = useState<UserRole>('leader');
  const [signupGender, setSignupGender] = useState<GenderOption>('Male');
  const [signupMobile, setSignupMobile] = useState('');
  const [signupError, setSignupError] = useState('');
  const [signupSuccess, setSignupSuccess] = useState('');
  const [signupLoading, setSignupLoading] = useState(false);

  // Dedicated Pending Approval Confirmation State
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    profile: LeaderProfile;
    session: AuthSession;
    username: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginLoading) return;
    setLoginError(''); setLoginLoading(true);
    try {
      const result = await authenticateUser(loginIdentifier, loginPassword);
      if (result.success && result.session) { setLoginPassword(''); onAuthSuccess(result.session); }
      else setLoginError(result.error || 'Sign in failed.');
    } finally { setLoginLoading(false); }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupLoading) return;
    setSignupError('');
    if (signupPassword !== signupConfirmPassword) { setSignupError(isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.'); return; }
    if (signupPassword.trim().length < 15) { setSignupError(isAr ? 'استخدم كلمة مرور من 15 حرفاً على الأقل.' : 'Use a password with at least 15 characters.'); return; }
    setSignupLoading(true);
    try {
      const result = await registerNewAccount({ name: signupName, surname: signupSurname, username: signupUsername,
        email: signupEmail, password: signupPassword, role: signupRole, city: signupCity,
        gender: signupGender, mobileWhatsapp: signupMobile });
      if (!result.success || !result.session || !result.profile) { setSignupError(result.error || 'Registration failed.'); return; }
      setSignupPassword(''); setSignupConfirmPassword('');
      // Account, profile and session have already committed together on the server.
      onAuthSuccess(result.session, result.profile);
    } finally { setSignupLoading(false); }
  };

  return (
    <div
      id="leap-auth-portal-gate"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/85 backdrop-blur-md overflow-y-auto font-['Be_Vietnam_Pro'] animate-fade-in"
    >
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="auth-dialog-title" tabIndex={-1} className="bg-white text-[#073D55] max-w-xl w-full rounded-2xl md:rounded-3xl border-2 border-[#3AA5AF]/40 shadow-2xl overflow-hidden my-auto flex flex-col max-h-[94vh]">
        {/* Top Branding Banner */}
        <div className="relative bg-[#073D55] text-white p-4 sm:p-6 border-b-4 border-[#3AA5AF] shrink-0">
          <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none hidden sm:block">
            <LeapLogoSvg className="w-24 h-24 text-[#3AA5AF]" fill="#3AA5AF" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#3AA5AF]/20 border border-[#3AA5AF]/40 text-[#3AA5AF] flex items-center justify-center shrink-0 shadow-inner">
                <span aria-hidden="true" className="material-symbols-outlined text-2xl">verified_user</span>
              </div>
              <div className="min-w-0">
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[#3AA5AF] bg-[#3AA5AF]/15 px-2.5 py-0.5 rounded-md mb-1 border border-[#3AA5AF]/30">
                  {isAr ? 'منظومة LEAP القيادية • مركز الرجاء' : 'LEAP Leadership Portal • Hope Center'}
                </span>
                <h1 id="auth-dialog-title" className="font-['Cinzel'] font-black text-lg sm:text-2xl text-white tracking-tight leading-tight">
                  {isAr ? 'بوابة الدخول والاعتماد' : 'Authentication & Access'}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className="ms-auto px-3 py-1.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-slate-200 transition-colors border border-white/20 shrink-0 cursor-pointer flex items-center gap-1"
              title="Switch Language / تغيير اللغة"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">language</span>
              <span>{language === 'ar' ? 'English' : 'عربي'}</span>
            </button>
          </div>

          {/* Navigation Tabs (Login / Sign Up) - hidden if showing pending confirmation */}
          {!pendingConfirmation && (
            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/10 relative z-10">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('login');
                  setLoginError('');
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-[#3AA5AF] text-[#073D55] shadow-md font-black'
                    : 'bg-white/10 text-slate-200 hover:bg-white/15'
                }`}
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">login</span>
                <span>{isAr ? 'تسجيل الدخول' : 'Log In'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('signup');
                  setSignupError('');
                  setSignupSuccess('');
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'signup'
                    ? 'bg-[#3AA5AF] text-[#073D55] shadow-md font-black'
                    : 'bg-white/10 text-slate-200 hover:bg-white/15'
                }`}
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">person_add</span>
                <span>{isAr ? 'إنشاء حساب جديد' : 'Sign Up (Create Account)'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/60 grow">
          {/* CONFIRMATION SCREEN: PENDING ADMIN APPROVAL */}
          {pendingConfirmation ? (
            <div className="space-y-5 animate-fade-in">
              <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-5 text-amber-950 space-y-3 shadow-sm">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400 text-amber-700 flex items-center justify-center shrink-0">
                    <span aria-hidden="true" className="material-symbols-outlined text-2xl">hourglass_top</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-['Cinzel'] font-bold text-base text-[#073D55]">
                        {isAr ? 'تم استلام طلب التسجيل بنجاح' : 'Registration Received Successfully'}
                      </h3>
                      <span className="px-2.5 py-0.5 bg-amber-200 border border-amber-300 text-amber-900 text-[10px] font-black rounded-md uppercase tracking-wider">
                        {isAr ? 'بانتظار موافقة الإدارة' : 'Pending Admin Approval'}
                      </span>
                    </div>
                    <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                      {isAr
                        ? 'وفقاً لسياسة البرنامج، تتطلب جميع الحسابات الجديدة مراجعة واعتماداً من المالك الرئيسي أو المشرفين قبل نشر الملف أو تفعيل الصلاحيات الكاملة.'
                        : 'For security and compliance, all new sign-ups require review and approval from the Program Owner or Center Administrator before full active directory access is unlocked.'}
                    </p>
                  </div>
                </div>

                {/* Summary Details */}
                <div className="bg-white/80 rounded-xl p-3.5 border border-amber-200 text-xs space-y-2 mt-2 font-mono">
                  <div className="flex justify-between items-center text-slate-700">
                    <span className="font-sans font-bold">{isAr ? 'الاسم الكامل:' : 'Full Name:'}</span>
                    <span className="font-bold text-[#073D55]">{pendingConfirmation.profile.fullName}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-700">
                    <span className="font-sans font-bold">{isAr ? 'اسم المستخدم:' : 'Username:'}</span>
                    <span className="text-[#3AA5AF] font-bold">{pendingConfirmation.username}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-700">
                    <span className="font-sans font-bold">{isAr ? 'البريد الإلكتروني:' : 'Email:'}</span>
                    <span>{pendingConfirmation.profile.email}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-700">
                    <span className="font-sans font-bold">{isAr ? 'الدور المطلوب:' : 'Requested Role:'}</span>
                    <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-800 font-sans font-bold">
                      {getRoleDefinition(pendingConfirmation.profile.role).titleEn}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-700">
                    <span className="font-sans font-bold">{isAr ? 'المجموعة الأولية:' : 'Initial Group:'}</span>
                    <span className="font-bold text-slate-800">{pendingConfirmation.profile.group || 'G01'}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onAuthSuccess(pendingConfirmation.session, pendingConfirmation.profile);
                    setPendingConfirmation(null);
                  }}
                  className="w-full py-3 bg-[#073D55] hover:bg-[#052B3C] text-amber-300 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">visibility</span>
                  <span>{isAr ? 'معاينة الملف الشخصي (وضع الانتظار)' : 'Preview Profile (Pending Mode)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPendingConfirmation(null);
                    setActiveTab('login');
                    setSignupSuccess('');
                  }}
                  className="w-full py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                >
                  {isAr ? 'العودة إلى شاشة تسجيل الدخول' : 'Return to Login Screen'}
                </button>
              </div>
            </div>
          ) : recovering ? (
            <form onSubmit={handleResetSubmit} className="space-y-4 animate-fade-in">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-[#073D55] space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-amber-600 text-base">key</span>
                  <span>{isAr ? 'استعادة كلمة المرور' : 'Password Recovery'}</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {isAr
                    ? 'اطلب من أحد المشرفين إصدار رمز استعادة لك، ثم الصقه هنا مع كلمة المرور الجديدة. الرمز يُستخدم مرة واحدة وينتهي خلال 30 دقيقة.'
                    : 'Ask an administrator to issue you a recovery token, then paste it here with your new password. The token works once and expires after 30 minutes.'}
                </p>
              </div>

              {resetDone ? (
                <div role="status" className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 text-xs text-emerald-900 space-y-2">
                  <p className="font-bold">{isAr ? 'تم تغيير كلمة المرور.' : 'Your password has been changed.'}</p>
                  <p>
                    {isAr
                      ? 'يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة. تم إنهاء كل الجلسات المفتوحة على حسابك.'
                      : 'You can now sign in with your new password. Every session that was open on your account has been ended.'}
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label htmlFor="reset-token" className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                      {isAr ? 'رمز الاستعادة' : 'Recovery token'}
                    </label>
                    <input
                      id="reset-token"
                      type="text"
                      autoComplete="off"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder={isAr ? 'الصق الرمز الذي زوّدك به المشرف' : 'Paste the token your administrator gave you'}
                      required
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono text-[#073D55] focus:outline-none focus:border-[#3AA5AF] focus:ring-1 focus:ring-[#3AA5AF]"
                    />
                  </div>

                  <div>
                    <label htmlFor="reset-password" className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                      {isAr ? 'كلمة المرور الجديدة' : 'New password'}
                    </label>
                    <input
                      id="reset-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={15}
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      required
                      aria-describedby="reset-password-rule"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF] focus:ring-1 focus:ring-[#3AA5AF]"
                    />
                    <p id="reset-password-rule" className="text-[11px] text-slate-500 mt-1">
                      {isAr ? 'استخدم 15 حرفاً على الأقل.' : 'Use at least 15 characters.'}
                    </p>
                  </div>

                  {resetError && (
                    <div role="alert" className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-xs text-rose-900">
                      {resetError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full py-2.5 rounded-xl bg-[#3AA5AF] text-white text-sm font-bold hover:bg-[#2f8b94] disabled:opacity-60 transition-colors"
                  >
                    {resetLoading
                      ? (isAr ? 'جارٍ الحفظ…' : 'Saving…')
                      : (isAr ? 'تعيين كلمة المرور' : 'Set new password')}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => { setRecovering(false); setResetError(''); setResetDone(false); }}
                className="block mx-auto text-xs font-bold text-[#3AA5AF] hover:text-[#073D55] underline transition-colors cursor-pointer"
              >
                {isAr ? 'العودة إلى تسجيل الدخول' : 'Back to sign in'}
              </button>
            </form>
          ) : activeTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4 animate-fade-in">
              {/* Username or Email */}
              <div>
                <label htmlFor="login-identifier" className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  {isAr ? 'اسم المستخدم أو البريد الإلكتروني' : 'Username or Email Address'}
                </label>
                <div className="relative">
                  <span aria-hidden="true" className="material-symbols-outlined text-base absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    alternate_email
                  </span>
                  <input
                    id="login-identifier"
                    autoComplete="username"
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder={isAr ? 'أدخل اسم المستخدم أو البريد' : 'Enter username or email'}
                    required
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] font-medium focus:outline-none focus:border-[#3AA5AF] focus:ring-1 focus:ring-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="login-password" className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  {isAr ? 'كلمة المرور' : 'Password'}
                </label>
                <div className="relative">
                  <span aria-hidden="true" className="material-symbols-outlined text-base absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    lock
                  </span>
                  <input
                    id="login-password"
                    autoComplete="current-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-9 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] font-mono focus:outline-none focus:border-[#3AA5AF] focus:ring-1 focus:ring-[#3AA5AF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showLoginPassword?(isAr?'إخفاء كلمة المرور':'Hide password'):(isAr?'إظهار كلمة المرور':'Show password')}
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">
                      {showLoginPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {loginError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-start gap-2 animate-shake">
                  <span aria-hidden="true" className="material-symbols-outlined text-base shrink-0">error</span>
                  <span>{loginError}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3 bg-[#073D55] hover:bg-[#052B3C] text-amber-300 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">verified</span>
                <span>
                  {loginLoading
                    ? isAr
                      ? 'جاري التحقق...'
                      : 'Authenticating...'
                    : isAr
                    ? 'تسجيل الدخول إلى المنظومة'
                    : 'Sign In to LEAP Portal'}
                </span>
              </button>

              {/* Switch to Sign Up */}
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('signup')}
                  className="text-xs font-bold text-[#3AA5AF] hover:text-[#073D55] underline transition-colors cursor-pointer"
                >
                  {isAr ? 'ليس لديك حساب؟ اضغط هنا لإنشاء حساب جديد' : "Don't have an account? Sign up here"}
                </button>

                {/* Recovery (finding L-02). Placed here rather than in the tab bar: it is
                    the remedial path, reached by the person who has just failed to sign in. */}
                <button
                  type="button"
                  onClick={() => { setRecovering(true); setResetError(''); setResetDone(false); }}
                  className="block mx-auto mt-2 text-[11px] font-bold text-[#073D55]/70 hover:text-[#073D55] underline transition-colors cursor-pointer"
                >
                  {isAr ? 'نسيت كلمة المرور؟ استخدم رمز الاستعادة' : 'Forgot your password? Use a recovery token'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-3.5 animate-fade-in">
              <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-3 text-xs text-[#073D55] space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-[#073D55]">
                  <span aria-hidden="true" className="material-symbols-outlined text-cyan-600 text-base">person_add</span>
                  <span>{isAr ? 'تسجيل قائد أو متطوع جديد' : 'New Leader / Member Registration'}</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {isAr
                    ? 'سجّل حسابك في المنظومة للوصول إلى أدوات التطوير القيادي والتسجيل في المبادرات.'
                    : 'Register your account to access LEAP leadership development tools and community initiatives.'}
                </p>
              </div>

              {/* Names */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'الاسم الأول' : 'First Name'} *
                  </label>
                  <input
                    type="text"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="e.g. Elias"
                    required
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'الكنية / اسم العائلة' : 'Last Name (Surname)'} *
                  </label>
                  <input
                    type="text"
                    value={signupSurname}
                    onChange={(e) => setSignupSurname(e.target.value)}
                    placeholder="e.g. Haddad"
                    required
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Desired Username & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'اسم المستخدم' : 'Username'} *
                  </label>
                  <input
                    type="text"
                    value={signupUsername}
                    onChange={(e) => setSignupUsername(e.target.value)}
                    placeholder="e.g. elias_haddad"
                    required
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] font-mono focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'البريد الإلكتروني' : 'Email Address'} *
                  </label>
                  <input
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="elias@example.com"
                    required
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Password & Confirm */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="signup-password" className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'كلمة المرور' : 'Password'} *
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      aria-describedby="signup-password-rule"
                      autoComplete="new-password"
                      minLength={15}
                      type={showSignupPassword ? 'text' : 'password'}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] font-mono focus:outline-none focus:border-[#3AA5AF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">
                        {showSignupPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                  {/* The server requires fifteen characters and the form already checks
                      for them, but only on submit — so someone chose a password, was
                      refused, and had to guess what would satisfy it. Say it first. */}
                  <p id="signup-password-rule" className="mt-1 text-[11px] text-slate-500 leading-snug">
                    {isAr
                      ? 'استخدم 15 حرفاً على الأقل. عبارة من عدة كلمات أسهل في التذكر وأقوى.'
                      : 'Use at least 15 characters. A short phrase of a few words is easier to remember and harder to guess.'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'} *
                  </label>
                  <input
                    type="password"
                    value={signupConfirmPassword}
                    onChange={(e) => setSignupConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] font-mono focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* City & Gender & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'المحافظة / المدينة' : 'City / Governorate'}
                  </label>
                  <select
                    value={signupCity}
                    onChange={(e) => setSignupCity(e.target.value as CityOption)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] font-medium focus:outline-none focus:border-[#3AA5AF]"
                  >
                    <option value="Aleppo">{isAr ? 'حلب (Aleppo)' : 'Aleppo'}</option>
                    <option value="Damascus">{isAr ? 'دمشق (Damascus)' : 'Damascus'}</option>
                    <option value="Homs">{isAr ? 'حمص (Homs)' : 'Homs'}</option>
                    <option value="Lattakia">{isAr ? 'اللاذقية (Lattakia)' : 'Lattakia'}</option>
                    <option value="Tartus">{isAr ? 'طرطوس (Tartus)' : 'Tartus'}</option>
                    <option value="Hama">{isAr ? 'حماة (Hama)' : 'Hama'}</option>
                    <option value="Al-Hasakah">{isAr ? 'الحسكة (Al-Hasakah)' : 'Al-Hasakah'}</option>
                    <option value="Syria">{isAr ? 'أخرى (Syria)' : 'Other / Syria'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'الجنس' : 'Gender'}
                  </label>
                  <select
                    value={signupGender}
                    onChange={(e) => setSignupGender(e.target.value as GenderOption)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] font-medium focus:outline-none focus:border-[#3AA5AF]"
                  >
                    <option value="Male">{isAr ? 'ذكر' : 'Male'}</option>
                    <option value="Female">{isAr ? 'أنثى' : 'Female'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                    {isAr ? 'واتساب / هاتف' : 'Mobile / WhatsApp'}
                  </label>
                  <input
                    type="tel"
                    value={signupMobile}
                    onChange={(e) => setSignupMobile(e.target.value)}
                    placeholder="+963 9xx xxx xxx"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1.5">
                  {isAr ? 'نوع الدور المطلوب' : 'Desired Account Role'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PUBLIC_REGISTRATION_ROLES.map((roleKey) => {
                    const roleDef = getRoleDefinition(roleKey);
                    const isSelected = signupRole === roleKey;
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => setSignupRole(roleKey)}
                        className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                          isSelected
                            ? 'border-[#073D55] bg-[#E6F4F6] shadow-xs ring-2 ring-[#3AA5AF]'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-lg" style={{ color: roleDef.color }}>
                          {roleDef.icon}
                        </span>
                        <span className="text-[11px] font-bold text-[#073D55]">
                          {isAr ? roleDef.titleAr : roleDef.titleEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Alerts */}
              {signupError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-start gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base shrink-0">error</span>
                  <span>{signupError}</span>
                </div>
              )}

              {signupSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl flex items-start gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base shrink-0">check_circle</span>
                  <span>{signupSuccess}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={signupLoading}
                className="w-full py-3 bg-[#073D55] hover:bg-[#052B3C] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">how_to_reg</span>
                <span>
                  {signupLoading
                    ? isAr
                      ? 'جاري التسجيل...'
                      : 'Creating Account...'
                    : isAr
                    ? 'تسجيل الحساب والدخول'
                    : 'Register Account & Sign In'}
                </span>
              </button>

              {/* Switch to Login */}
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('login')}
                  className="text-xs font-bold text-[#3AA5AF] hover:text-[#073D55] underline transition-colors cursor-pointer"
                >
                  {isAr ? 'لديك حساب بالفعل؟ تسجيل الدخول' : 'Already have an account? Sign in here'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
