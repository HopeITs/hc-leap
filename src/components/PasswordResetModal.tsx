import React, { useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useModalAccessibility } from '../utils/modalAccessibility';
import { copyToClipboard } from '../utils/clipboard';

/**
 * The state of one recovery request, owned by the administration view.
 *
 * Modelled as a union rather than three loose booleans so the panel cannot be asked to
 * render an impossible combination — issuing and failed at once, or issued with no token.
 */
export type PasswordResetState =
  | { status: 'issuing' }
  | { status: 'issued'; token: string; expiresInMinutes: number }
  | { status: 'failed'; message: string };

interface PasswordResetModalProps {
  open: boolean;
  participantName: string;
  state: PasswordResetState;
  onClose: () => void;
}

/**
 * Shows an administrator-issued recovery token exactly once (finding L-02).
 *
 * The token is a credential with a short life, so this panel is deliberately blunt about
 * three things: that it appears once, that it expires, and that it should travel through
 * a channel the administrator trusts. An administrator who assumes they can come back for
 * it later will hand out a dead token and the participant stays locked out — which is the
 * failure this whole feature exists to prevent.
 *
 * Nothing here is written to storage. The token lives in the parent's state for as long
 * as the panel is open and goes when it closes.
 */
export const PasswordResetModal: React.FC<PasswordResetModalProps> = ({ open, participantName, state, onClose }) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const panelRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  useModalAccessibility(panelRef, open, onClose);

  if (!open) return null;

  const handleCopy = async () => {
    if (state.status !== 'issued') return;
    setCopied(await copyToClipboard(state.token));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04222e]/70 p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="password-reset-title"
        tabIndex={-1}
        className="w-full max-w-lg bg-white rounded-2xl border border-[#073D55]/15 shadow-xl overflow-hidden"
      >
        <div className="bg-[#073D55] px-6 py-4 text-white flex items-center gap-3">
          <span aria-hidden="true" className="material-symbols-outlined text-2xl">key</span>
          <div>
            <h2 id="password-reset-title" className="font-['Cinzel'] font-bold text-lg">
              {isAr ? 'استعادة كلمة المرور' : 'Password Recovery'}
            </h2>
            <p className="text-xs text-slate-300">{participantName}</p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {state.status === 'issuing' && (
            <p className="text-sm text-[#073D55]/80" role="status">
              {isAr ? 'جارٍ إصدار رمز الاستعادة…' : 'Issuing a recovery token…'}
            </p>
          )}

          {state.status === 'failed' && (
            <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-sm text-rose-900">
              {state.message}
            </div>
          )}

          {state.status === 'issued' && (
            <>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 leading-relaxed">
                {isAr
                  ? `يظهر هذا الرمز مرة واحدة فقط ولا يمكن عرضه مجدداً. ينتهي خلال ${state.expiresInMinutes} دقيقة ويُستخدم مرة واحدة. سلّمه للمشارك بنفسك أو عبر قناة تثق بها.`
                  : `This token is shown once and cannot be retrieved again. It expires in ${state.expiresInMinutes} minutes and works only once. Hand it to the participant in person, or through a channel you trust.`}
              </div>

              <div>
                <span className="block text-[10px] font-black uppercase tracking-wider text-[#073D55]/60 mb-1.5">
                  {isAr ? 'رمز الاستعادة' : 'Recovery token'}
                </span>
                <p className="font-mono text-xs break-all bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl p-3 text-[#073D55] select-all">
                  {state.token}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="w-full py-2.5 rounded-xl bg-[#3AA5AF] text-white text-sm font-bold hover:bg-[#2f8b94] transition-colors"
              >
                {copied
                  ? (isAr ? 'تم النسخ' : 'Copied')
                  : (isAr ? 'نسخ الرمز' : 'Copy token')}
              </button>

              <p className="text-xs text-[#073D55]/70 leading-relaxed">
                {isAr
                  ? 'يفتح المشارك صفحة تعيين كلمة مرور جديدة، ويلصق الرمز، ويختار كلمة مرور من 15 حرفاً على الأقل. ستنتهي جميع جلساته المفتوحة.'
                  : 'The participant opens the password reset page, pastes this token and chooses a password of at least 15 characters. Every session already open on their account will end.'}
              </p>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl border border-[#073D55]/20 text-[#073D55] text-sm font-bold hover:bg-[#F4FAFC] transition-colors"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
