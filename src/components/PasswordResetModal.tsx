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
  const { t } = useLanguage();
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
              {t('passwordResetModal.passwordRecovery')}
            </h2>
            <p className="text-xs text-slate-300">{participantName}</p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {state.status === 'issuing' && (
            <p className="text-sm text-[#073D55]/80" role="status">
              {t('passwordResetModal.issuingARecoveryToken')}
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
                {t('passwordResetModal.thisTokenIsShownOnceAnd', { expiresInMinutes: state.expiresInMinutes })}
              </div>

              <div>
                <span className="block text-[10px] font-black uppercase tracking-wider text-[#073D55]/60 mb-1.5">
                  {t('passwordResetModal.recoveryToken')}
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
                  ? (t('passwordResetModal.copied'))
                  : (t('passwordResetModal.copyToken'))}
              </button>

              <p className="text-xs text-[#073D55]/70 leading-relaxed">
                {t('passwordResetModal.theParticipantOpensThePasswordReset')}
              </p>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl border border-[#073D55]/20 text-[#073D55] text-sm font-bold hover:bg-[#F4FAFC] transition-colors"
          >
            {t('passwordResetModal.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
