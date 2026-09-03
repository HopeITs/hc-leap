import React, { useMemo, useState } from 'react';
import { CityOption, GenderOption, LeaderProfile, UserRole } from '../types';
import type { AuthSession } from '../types/auth';
import { useLanguage } from '../context/LanguageContext';
import { LeapLogoSvg } from './LeapLogoSvg';
import { authenticateUser, redeemPasswordReset, registerNewAccount } from '../utils/authManager';
import { PUBLIC_REGISTRATION_ROLES, getRoleDefinition } from '../utils/roles';
import {
  PASSWORD_MIN_LENGTH,
  accountEmailSchema,
  accountNameSchema,
  accountPasswordSchema,
  accountPhoneSchema,
  usernameSchema,
} from '../utils/authValidation';

interface AuthPortalPageProps {
  initialTab?: 'login' | 'signup';
  embedded?: boolean;
  onAuthSuccess: (session: AuthSession, newProfile?: LeaderProfile) => void;
}

type SignupStep = 1 | 2 | 3 | 4;
type FieldErrors = Partial<Record<'name' | 'surname' | 'username' | 'email' | 'password' | 'confirmPassword' | 'phone', string>>;

function passwordStrength(password: string) {
  if (!password) return { score: 0, label: '', tone: 'bg-[#073D55]/10' };
  let score = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^\p{L}\p{N}\s]/u.test(password)) score++;
  const labels = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const tones = ['bg-rose-400', 'bg-rose-400', 'bg-amber-400', 'bg-[#3AA5AF]', 'bg-emerald-500'];
  return { score, label: labels[score], tone: tones[score] };
}

export const AuthPortalPage: React.FC<AuthPortalPageProps> = ({
  initialTab = 'login', embedded = false, onAuthSuccess,
}) => {
  const { language, setLanguage } = useLanguage();
  const isAr = language === 'ar';
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(initialTab);
  const [signupStep, setSignupStep] = useState<SignupStep>(1);
  const [recovering, setRecovering] = useState(false);

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [signupLoading, setSignupLoading] = useState(false);

  const [resetToken, setResetToken] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const strength = useMemo(() => passwordStrength(signupPassword), [signupPassword]);
  const PageRoot = embedded ? 'div' : 'main';
  const title = recovering
    ? (isAr ? 'استعادة كلمة المرور' : 'Recover password')
    : activeTab === 'login'
      ? (isAr ? 'تسجيل الدخول إلى LEAP' : 'Login to LEAP')
      : (isAr ? 'التسجيل في LEAP' : 'Signup to LEAP');

  const fieldClass = 'min-h-12 w-full rounded-xl border border-[#073D55]/18 bg-[#F9FCFC] px-4 text-[0.98rem] font-semibold text-[#073D55] shadow-inner shadow-[#073D55]/4 transition placeholder:font-medium placeholder:text-[#778C8E]/75 focus:border-[#073D55]/18 focus:bg-[#F9FCFC] focus:ring-0 disabled:opacity-60 lg:min-h-[3.25rem]';
  const labelClass = 'mb-1.5 block text-sm font-extrabold text-[#073D55]';
  const errorClass = 'mt-1.5 flex items-center gap-1.5 text-xs font-bold text-rose-700';
  const primaryButtonClass = 'flex min-h-12 w-full items-center justify-center rounded-xl bg-[#073D55] px-4 text-sm font-black text-white shadow-md shadow-[#073D55]/15 transition-colors hover:bg-[#052B3C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 lg:min-h-[3.25rem]';
  const secondaryButtonClass = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#3AA5AF]/55 bg-white px-3 text-sm font-extrabold text-[#073D55] transition-colors hover:border-[#3AA5AF] hover:bg-[#E6F4F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF] focus-visible:ring-offset-2 lg:min-h-[3.25rem]';

  const errorText = (key: keyof FieldErrors) => {
    const messages: Record<keyof FieldErrors, [string, string]> = {
      name: ['Enter a valid first name using letters only.', 'أدخل اسماً أول صحيحاً باستخدام الأحرف فقط.'],
      surname: ['Enter a valid last name using letters only.', 'أدخل اسم عائلة صحيحاً باستخدام الأحرف فقط.'],
      username: ['Use 3–40 lowercase letters, numbers, or underscores.', 'استخدم 3–40 حرفاً إنكليزياً صغيراً أو رقماً أو شرطة سفلية.'],
      email: ['Enter a valid email address.', 'أدخل عنوان بريد إلكتروني صالحاً.'],
      password: [`Use at least ${PASSWORD_MIN_LENGTH} non-space characters.`, `استخدم ${PASSWORD_MIN_LENGTH} أحرف غير فارغة على الأقل.`],
      confirmPassword: ['Passwords do not match.', 'كلمتا المرور غير متطابقتين.'],
      phone: ['Use 7–24 digits; spaces, parentheses, + and - are allowed.', 'استخدم 7–24 رقماً؛ ويمكن استخدام المسافات والأقواس و + و -.'],
    };
    return messages[key][isAr ? 1 : 0];
  };

  const validateStep = (step: SignupStep) => {
    const errors: FieldErrors = {};
    if (step === 1) {
      if (!accountNameSchema.safeParse(signupName).success) errors.name = errorText('name');
      if (!accountNameSchema.safeParse(signupSurname).success) errors.surname = errorText('surname');
      if (!usernameSchema.safeParse(signupUsername).success) errors.username = errorText('username');
      if (!accountEmailSchema.safeParse(signupEmail).success) errors.email = errorText('email');
    }
    if (step === 2) {
      if (!accountPasswordSchema.safeParse(signupPassword).success) errors.password = errorText('password');
      if (signupPassword !== signupConfirmPassword) errors.confirmPassword = errorText('confirmPassword');
    }
    if (step === 3 && !accountPhoneSchema.safeParse(signupMobile).success) errors.phone = errorText('phone');
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const advanceSignup = () => {
    setSignupError('');
    if (!validateStep(signupStep)) return;
    if (signupStep < 4) setSignupStep((signupStep + 1) as SignupStep);
  };

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loginLoading) return;
    setLoginError(''); setLoginLoading(true);
    try {
      const result = await authenticateUser(loginIdentifier.trim(), loginPassword);
      if (result.success && result.session) { setLoginPassword(''); onAuthSuccess(result.session); }
      else setLoginError(result.error || (isAr ? 'تعذّر تسجيل الدخول.' : 'Login failed.'));
    } finally { setLoginLoading(false); }
  };

  const handleSignupSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (signupStep < 4) { advanceSignup(); return; }
    if (signupLoading) return;
    setSignupError(''); setSignupLoading(true);
    try {
      const result = await registerNewAccount({
        name: signupName.trim(), surname: signupSurname.trim(), username: signupUsername.trim(),
        email: signupEmail.trim(), password: signupPassword, role: signupRole, city: signupCity,
        gender: signupGender, mobileWhatsapp: signupMobile.trim(),
      });
      if (!result.success || !result.session || !result.profile) {
        setSignupError(result.error || (isAr ? 'تعذّر إنشاء الحساب.' : 'Account creation failed.'));
        return;
      }
      setSignupPassword(''); setSignupConfirmPassword('');
      onAuthSuccess(result.session, result.profile);
    } finally { setSignupLoading(false); }
  };

  const handleResetSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (resetLoading) return;
    setResetError('');
    if (!accountPasswordSchema.safeParse(resetPassword).success) { setResetError(errorText('password')); return; }
    setResetLoading(true);
    try {
      await redeemPasswordReset(resetToken.trim(), resetPassword);
      setResetDone(true); setResetToken(''); setResetPassword('');
    } catch (error) {
      setResetError(error instanceof Error ? error.message : (isAr ? 'تعذّر استخدام الرمز.' : 'The recovery token could not be used.'));
    } finally { setResetLoading(false); }
  };

  const FieldError = ({ field }: { field: keyof FieldErrors }) => fieldErrors[field] ? (
    <p id={`${field}-error`} role="alert" className={errorClass}>
      <span aria-hidden="true" className="material-symbols-outlined text-base">error</span>{fieldErrors[field]}
    </p>
  ) : null;

  return (
    <PageRoot {...(!embedded && { id: 'main-content' })} className="auth-page relative isolate grid min-h-screen place-items-center overflow-x-clip bg-[#F4FAFC] px-4 py-6 text-[#073D55]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -start-36 -top-40 h-96 w-96 rounded-full bg-[#3AA5AF]/13 blur-3xl" />
        <div className="absolute -bottom-48 -end-40 h-[30rem] w-[30rem] rounded-full bg-amber-200/25 blur-3xl" />
      </div>

      <div className="grid w-full max-w-[72rem] overflow-hidden rounded-[1.75rem] border border-[#073D55]/10 bg-white shadow-2xl shadow-[#073D55]/12 lg:grid-cols-[minmax(18rem,0.7fr)_minmax(28rem,1fr)]">
        <aside className="relative hidden overflow-hidden bg-[#073D55] lg:block">
          <LeapLogoSvg className="pointer-events-none absolute -bottom-16 -end-10 h-[24rem] w-[19rem] opacity-[0.055]" fill="#FFFFFF" />
          <div className="relative z-10 flex items-center gap-5 px-[clamp(1.5rem,3vw,2.5rem)] py-[clamp(1.5rem,3vh,2.25rem)] text-white">
            <div className="grid h-24 w-24 shrink-0 place-items-center rounded-[1.5rem] border border-[#3AA5AF]/35 bg-[#3AA5AF]/10 shadow-xl shadow-black/15"><LeapLogoSvg className="h-14 w-11" fill="#3AA5AF" /></div>
            <div className="min-w-0"><p className="font-cinzel text-[clamp(2rem,2.8vw,2.75rem)] font-black leading-none tracking-[0.18em]">LEAP</p><p className="font-cinzel mt-2 text-[clamp(0.7rem,0.9vw,0.85rem)] font-bold uppercase tracking-[0.16em] text-[#91D0D5]">Hope Center Leadership</p></div>
          </div>
        </aside>

        <section aria-labelledby="auth-page-title" className="flex min-w-0 flex-col bg-white">
          <div className="mx-auto grid w-full max-w-2xl grow content-center gap-5 px-[clamp(1.25rem,4vw,3.25rem)] py-[clamp(1.5rem,3vh,2.25rem)] lg:min-h-[30.75rem]">
            {/* One row on desktop: title, then the language toggle at the end. On a phone the
                title would be squeezed to three words a line, so it wraps to its own line and
                the mark and the toggle keep the row above. */}
            <div className="flex flex-wrap items-center gap-3">
              <div aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#073D55] lg:hidden"><LeapLogoSvg className="h-6 w-4" fill="#3AA5AF" /></div>
              <button type="button" onClick={() => setLanguage(isAr ? 'en' : 'ar')} className="ms-auto flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-[#073D55]/15 bg-[#F4FAFC] px-3 text-sm font-extrabold transition-colors hover:bg-[#E6F4F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF] lg:order-2"><span aria-hidden="true" className="material-symbols-outlined text-lg text-[#3AA5AF]">language</span>{isAr ? 'English' : 'عربي'}</button>
              <h1 id="auth-page-title" className="font-cinzel w-full min-w-0 text-[clamp(1.6rem,3vw,2.15rem)] font-black leading-tight tracking-[-0.025em] text-[#073D55] lg:order-1 lg:w-auto lg:grow">{title}</h1>
            </div>

            {!recovering && <div className="grid grid-cols-2 rounded-xl border border-[#073D55]/10 bg-[#F4FAFC] p-1">
              <button type="button" aria-current={activeTab === 'login' ? 'page' : undefined} onClick={() => { setActiveTab('login'); setSignupError(''); setFieldErrors({}); }} className={`min-h-11 rounded-lg px-3 text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF] ${activeTab === 'login' ? 'bg-white shadow-sm ring-1 ring-[#073D55]/10' : 'text-[#60777A] hover:bg-white/70'}`}>{isAr ? 'تسجيل الدخول' : 'Login'}</button>
              <button type="button" aria-current={activeTab === 'signup' ? 'page' : undefined} onClick={() => { setActiveTab('signup'); setSignupStep(1); setSignupError(''); setFieldErrors({}); }} className={`min-h-11 rounded-lg px-3 text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF] ${activeTab === 'signup' ? 'bg-white shadow-sm ring-1 ring-[#073D55]/10' : 'text-[#60777A] hover:bg-white/70'}`}>{isAr ? 'إنشاء حساب' : 'Signup'}</button>
            </div>}

            {recovering ? (
              <form noValidate onSubmit={handleResetSubmit} className="grid content-start gap-5">
                {resetDone ? <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">{isAr ? 'تم تغيير كلمة المرور. يمكنك الآن تسجيل الدخول.' : 'Password changed. You can now login.'}</div> : <>
                  <div><label htmlFor="reset-token" className={labelClass}>{isAr ? 'رمز الاستعادة' : 'Recovery token'}</label><input id="reset-token" required autoComplete="off" value={resetToken} onChange={event => setResetToken(event.target.value)} placeholder={isAr ? 'أدخل رمز الاستعادة' : 'Enter recovery token'} className={`${fieldClass} font-mono`} /></div>
                  <div><label htmlFor="reset-password" className={labelClass}>{isAr ? 'كلمة المرور الجديدة' : 'New password'}</label><input id="reset-password" required type="password" autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} maxLength={128} value={resetPassword} onChange={event => setResetPassword(event.target.value)} placeholder={isAr ? 'أدخل كلمة مرور جديدة' : 'Enter a new password'} aria-describedby="reset-password-help" className={fieldClass} /><p id="reset-password-help" className="mt-1.5 text-xs font-bold text-[#60777A]">{isAr ? `استخدم ${PASSWORD_MIN_LENGTH} أحرف على الأقل.` : `Use at least ${PASSWORD_MIN_LENGTH} characters.`}</p></div>
                  {resetError && <p role="alert" className={errorClass}><span aria-hidden="true" className="material-symbols-outlined text-base">error</span>{resetError}</p>}
                  <button type="submit" disabled={resetLoading} className={primaryButtonClass}>{resetLoading ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'حفظ كلمة المرور' : 'Save password')}</button>
                </>}
                <button type="button" onClick={() => { setRecovering(false); setResetError(''); setResetDone(false); }} className={secondaryButtonClass}>{isAr ? 'العودة إلى تسجيل الدخول' : 'Back to login'}</button>
              </form>
            ) : activeTab === 'login' ? (
              <form noValidate onSubmit={handleLoginSubmit} className="grid content-start gap-5">
                <div><label htmlFor="login-identifier" className={labelClass}>{isAr ? 'اسم المستخدم أو البريد الإلكتروني' : 'Username or email'}</label><input id="login-identifier" required autoComplete="username" value={loginIdentifier} onChange={event => setLoginIdentifier(event.target.value)} placeholder={isAr ? 'أدخل اسم المستخدم أو البريد الإلكتروني' : 'Enter username or email'} className={fieldClass} /></div>
                <div><label htmlFor="login-password" className={labelClass}>{isAr ? 'كلمة المرور' : 'Password'}</label><div className="relative"><input id="login-password" required autoComplete="current-password" type={showLoginPassword ? 'text' : 'password'} value={loginPassword} onChange={event => setLoginPassword(event.target.value)} placeholder={isAr ? 'أدخل كلمة المرور' : 'Enter password'} className={`${fieldClass} pe-12`} /><button type="button" onClick={() => setShowLoginPassword(value => !value)} aria-label={showLoginPassword ? (isAr ? 'إخفاء كلمة المرور' : 'Hide password') : (isAr ? 'إظهار كلمة المرور' : 'Show password')} className="absolute end-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-[#778C8E] hover:bg-[#E6F4F6] hover:text-[#073D55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF]"><span aria-hidden="true" className="material-symbols-outlined text-xl">{showLoginPassword ? 'visibility_off' : 'visibility'}</span></button></div><div className="mt-2 flex"><button type="button" onClick={() => { setRecovering(true); setResetError(''); setResetDone(false); }} className="ms-auto rounded-md text-sm font-extrabold text-[#3AA5AF] underline-offset-4 transition-colors hover:text-[#073D55] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF] focus-visible:ring-offset-2">{isAr ? 'هل نسيت كلمة المرور؟' : 'Forgot password?'}</button></div></div>
                {loginError && <p role="alert" className={errorClass}><span aria-hidden="true" className="material-symbols-outlined text-base">error</span>{loginError}</p>}
                <button type="submit" disabled={loginLoading} className={primaryButtonClass}>{loginLoading ? (isAr ? 'جارٍ الدخول…' : 'Logging in…') : (isAr ? 'تسجيل الدخول' : 'Login')}</button>
              </form>
            ) : (
              <form noValidate onSubmit={handleSignupSubmit} className="grid content-start gap-5">
                <div className="grid gap-2" aria-label={isAr ? `الخطوة ${signupStep} من 4` : `Step ${signupStep} of 4`}><div className="flex items-center justify-between text-xs font-extrabold text-[#60777A]"><span>{isAr ? `الخطوة ${signupStep} من 4` : `Step ${signupStep} of 4`}</span>{signupStep === 2 && <span>{isAr ? `${PASSWORD_MIN_LENGTH}+ أحرف` : `${PASSWORD_MIN_LENGTH}+ characters`}</span>}</div><div aria-hidden="true" className="grid grid-cols-4 gap-2">{[1, 2, 3, 4].map(step => <span key={step} className={`h-1.5 rounded-full ${step <= signupStep ? 'bg-[#3AA5AF]' : 'bg-[#073D55]/10'}`} />)}</div></div>

                {signupStep === 1 && <div className="grid grid-cols-2 gap-5">
                  <div><label htmlFor="signup-name" className={labelClass}>{isAr ? 'الاسم الأول' : 'First name'}</label><input id="signup-name" required minLength={2} maxLength={80} value={signupName} onChange={event => setSignupName(event.target.value)} placeholder={isAr ? 'الاسم الأول' : 'First name'} aria-invalid={!!fieldErrors.name} aria-describedby={fieldErrors.name ? 'name-error' : undefined} className={fieldClass} /><FieldError field="name" /></div>
                  <div><label htmlFor="signup-surname" className={labelClass}>{isAr ? 'اسم العائلة' : 'Last name'}</label><input id="signup-surname" required minLength={2} maxLength={80} value={signupSurname} onChange={event => setSignupSurname(event.target.value)} placeholder={isAr ? 'اسم العائلة' : 'Last name'} aria-invalid={!!fieldErrors.surname} aria-describedby={fieldErrors.surname ? 'surname-error' : undefined} className={fieldClass} /><FieldError field="surname" /></div>
                  <div><label htmlFor="signup-username" className={labelClass}>{isAr ? 'اسم المستخدم' : 'Username'}</label><input id="signup-username" required minLength={3} maxLength={40} autoComplete="username" value={signupUsername} onChange={event => setSignupUsername(event.target.value.toLowerCase())} placeholder={isAr ? 'اختر اسم مستخدم' : 'Choose a username'} aria-invalid={!!fieldErrors.username} aria-describedby={fieldErrors.username ? 'username-error' : undefined} className={fieldClass} /><FieldError field="username" /></div>
                  <div><label htmlFor="signup-email" className={labelClass}>{isAr ? 'البريد الإلكتروني' : 'Email address'}</label><input id="signup-email" required type="email" maxLength={254} autoComplete="email" value={signupEmail} onChange={event => setSignupEmail(event.target.value)} placeholder={isAr ? 'أدخل البريد الإلكتروني' : 'Enter email address'} aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? 'email-error' : undefined} className={fieldClass} /><FieldError field="email" /></div>
                </div>}

                {signupStep === 2 && <div className="grid gap-5 sm:grid-cols-2">
                  <div><label htmlFor="signup-password" className={labelClass}>{isAr ? 'كلمة المرور' : 'Password'}</label><div className="relative"><input id="signup-password" required type={showSignupPassword ? 'text' : 'password'} minLength={PASSWORD_MIN_LENGTH} maxLength={128} autoComplete="new-password" value={signupPassword} onChange={event => setSignupPassword(event.target.value)} placeholder={isAr ? 'أنشئ كلمة مرور' : 'Create a password'} aria-invalid={!!fieldErrors.password} aria-describedby="password-strength password-error" className={`${fieldClass} pe-12`} /><button type="button" onClick={() => setShowSignupPassword(value => !value)} aria-label={showSignupPassword ? (isAr ? 'إخفاء كلمة المرور' : 'Hide password') : (isAr ? 'إظهار كلمة المرور' : 'Show password')} className="absolute end-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-[#778C8E] hover:bg-[#E6F4F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF]"><span aria-hidden="true" className="material-symbols-outlined text-xl">{showSignupPassword ? 'visibility_off' : 'visibility'}</span></button></div><FieldError field="password" /></div>
                  <div><label htmlFor="signup-confirm-password" className={labelClass}>{isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}</label><input id="signup-confirm-password" required type="password" minLength={PASSWORD_MIN_LENGTH} maxLength={128} autoComplete="new-password" value={signupConfirmPassword} onChange={event => setSignupConfirmPassword(event.target.value)} placeholder={isAr ? 'أعد إدخال كلمة المرور' : 'Re-enter password'} aria-invalid={!!fieldErrors.confirmPassword} aria-describedby={fieldErrors.confirmPassword ? 'confirmPassword-error' : undefined} className={fieldClass} /><FieldError field="confirmPassword" /></div>
                  <div id="password-strength" className="grid gap-2 sm:col-span-2" aria-live="polite"><div className="grid grid-cols-4 gap-2">{[1, 2, 3, 4].map(level => <span key={level} className={`h-1.5 rounded-full ${level <= strength.score ? strength.tone : 'bg-[#073D55]/10'}`} />)}</div><div className="flex items-center justify-between text-xs font-bold text-[#60777A]"><span>{isAr ? 'قوة كلمة المرور' : 'Password strength'}</span><span>{strength.label ? (isAr ? ({ Weak: 'ضعيفة', Fair: 'متوسطة', Good: 'جيدة', Strong: 'قوية' } as Record<string, string>)[strength.label] : strength.label) : '—'}</span></div></div>
                </div>}

                {signupStep === 3 && <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                  <div><label htmlFor="signup-city" className={labelClass}>{isAr ? 'المدينة' : 'City'}</label><div className="relative"><select id="signup-city" value={signupCity} onChange={event => setSignupCity(event.target.value as CityOption)} className={`${fieldClass} appearance-none pe-11`}><option value="Aleppo">{isAr ? 'حلب' : 'Aleppo'}</option><option value="Damascus">{isAr ? 'دمشق' : 'Damascus'}</option><option value="Homs">{isAr ? 'حمص' : 'Homs'}</option><option value="Lattakia">{isAr ? 'اللاذقية' : 'Lattakia'}</option><option value="Tartus">{isAr ? 'طرطوس' : 'Tartus'}</option><option value="Hama">{isAr ? 'حماة' : 'Hama'}</option><option value="Al-Hasakah">{isAr ? 'الحسكة' : 'Al-Hasakah'}</option><option value="Syria">{isAr ? 'أخرى' : 'Other'}</option></select><span aria-hidden="true" className="material-symbols-outlined pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xl text-[#3AA5AF]">expand_more</span></div></div>
                  <div><label htmlFor="signup-gender" className={labelClass}>{isAr ? 'الجنس' : 'Gender'}</label><div className="relative"><select id="signup-gender" value={signupGender} onChange={event => setSignupGender(event.target.value as GenderOption)} className={`${fieldClass} appearance-none pe-11`}><option value="Male">{isAr ? 'ذكر' : 'Male'}</option><option value="Female">{isAr ? 'أنثى' : 'Female'}</option></select><span aria-hidden="true" className="material-symbols-outlined pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xl text-[#3AA5AF]">expand_more</span></div></div>
                  <div className="col-span-2 sm:col-span-1"><label htmlFor="signup-phone" className={labelClass}>{isAr ? 'الهاتف (اختياري)' : 'Phone (optional)'}</label><input id="signup-phone" type="tel" maxLength={24} autoComplete="tel" value={signupMobile} onChange={event => setSignupMobile(event.target.value)} placeholder={isAr ? 'رقم الهاتف' : 'Phone number'} aria-invalid={!!fieldErrors.phone} aria-describedby={fieldErrors.phone ? 'phone-error' : undefined} className={fieldClass} /><FieldError field="phone" /></div>
                </div>}

                {signupStep === 4 && <fieldset><legend className={labelClass}>{isAr ? 'نوع الحساب' : 'Account role'}</legend><div className="grid grid-cols-2 gap-5">{PUBLIC_REGISTRATION_ROLES.map(roleKey => { const role = getRoleDefinition(roleKey); const selected = signupRole === roleKey; return <button key={roleKey} type="button" onClick={() => setSignupRole(roleKey)} aria-pressed={selected} className={`min-h-16 rounded-xl border px-2 py-3 text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3AA5AF] ${selected ? 'border-[#3AA5AF] bg-[#E6F4F6] text-[#073D55] ring-1 ring-[#3AA5AF]' : 'border-[#073D55]/12 bg-white text-[#60777A] hover:border-[#3AA5AF]/60 hover:bg-[#F4FAFC]'}`}>{isAr ? role.titleAr : role.titleEn}</button>; })}</div></fieldset>}

                {signupError && <p role="alert" className={errorClass}><span aria-hidden="true" className="material-symbols-outlined text-base">error</span>{signupError}</p>}
                <div className="grid grid-cols-2 gap-5"><button type="button" onClick={() => { setFieldErrors({}); if (signupStep === 1) setActiveTab('login'); else setSignupStep((signupStep - 1) as SignupStep); }} className={secondaryButtonClass}>{isAr ? 'السابق' : 'Back'}</button><button type="submit" disabled={signupLoading} className={primaryButtonClass}>{signupStep < 4 ? (isAr ? 'متابعة' : 'Continue') : signupLoading ? (isAr ? 'جارٍ الإنشاء…' : 'Creating…') : (isAr ? 'إنشاء الحساب' : 'Create account')}</button></div>
              </form>
            )}
          </div>
        </section>
      </div>
    </PageRoot>
  );
};
