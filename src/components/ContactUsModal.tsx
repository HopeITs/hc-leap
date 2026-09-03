import React, { useRef, useState } from 'react';
import { SiteSettings, ContactUsDetails } from '../types';
import { DEFAULT_SITE_SETTINGS } from '../data/defaultSettings';
import { useLanguage } from '../context/LanguageContext';
import { LeapLogoSvg } from './LeapLogoSvg';
import { copyToClipboard } from '../utils/clipboard';
import {submitProgramForm} from '../utils/programApi';
import {useModalAccessibility} from '../utils/modalAccessibility';

interface ContactUsModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteSettings?: SiteSettings;
}

export const ContactUsModal: React.FC<ContactUsModalProps> = ({
  isOpen,
  onClose,
  siteSettings,
}) => {
  const { language, t } = useLanguage();
  const dialogRef=useRef<HTMLDivElement>(null);useModalAccessibility(dialogRef,isOpen,onClose);

  const contact: ContactUsDetails = siteSettings?.contactUs || DEFAULT_SITE_SETTINGS.contactUs!;

  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting,setIsSubmitting]=useState(false);
  const [submitError,setSubmitError]=useState('');
  const [receiptId,setReceiptId]=useState('');

  if (!isOpen) return null;

  const handleCopy = async (text: string, type: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formMessage.trim()) return;
    setIsSubmitting(true);setSubmitError('');
    try{const result=await submitProgramForm({kind:'contact',name:formName,email:formEmail||undefined,subject:formSubject||undefined,message:formMessage});setReceiptId(result.receiptId);setIsSubmitted(true);setFormName('');setFormEmail('');setFormSubject('');setFormMessage('');}
    catch(error){setSubmitError(error instanceof Error?error.message:'Message was not received.');}
    finally{setIsSubmitting(false);}
  };

  const chcUrl = contact.chcWebsiteUrl || 'https://www.hcsyria.org';
  const leapUrl = contact.leapPublicUrl || 'https://www.hcsyria.org/projects/leap';

  return (
    <div
      id="contact-us-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-fade-in font-['Be_Vietnam_Pro']"
      onClick={onClose}
    >
      <div
        ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('contactUsModal.contactUs')} tabIndex={-1}
        id="contact-us-modal-card"
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-[#073D55]/15 overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Deep Navy Gradient */}
        <div className="bg-gradient-to-r from-[#073D55] to-[#0A4E6C] text-white p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#3AA5AF]/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
          
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-white/10 border border-[#3AA5AF]/40 flex items-center justify-center shrink-0 backdrop-blur-xs">
                <LeapLogoSvg className="w-7 h-7 text-[#3AA5AF]" fill="#3AA5AF" />
              </div>
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl sm:text-2xl text-white tracking-wide">
                  {contact.title || (t('contactUsModal.contactUs2'))}
                </h2>
                <p className="text-xs text-[#3AA5AF] font-medium mt-0.5">
                  {contact.subtitle || (t('contactUsModal.christianHopeCenterChcLeapProgram'))}
                </p>
              </div>
            </div>

            <button aria-label={t('contactUsModal.close')}
              id="close-contact-modal-btn"
              onClick={onClose}
              className="text-white/70 hover:text-white hover:bg-white/10 p-2 rounded-xl transition-colors cursor-pointer"
              title={t('contactUsModal.close')}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {contact.description && (
            <p className="text-xs sm:text-sm text-[#073D55]/90 leading-relaxed bg-[#F4FAFC] p-4 rounded-xl border border-[#3AA5AF]/20">
              {contact.description}
            </p>
          )}

          {/* Quick Direct Channels Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Email */}
            <div className="bg-white border border-[#073D55]/15 rounded-xl p-3.5 hover:border-[#3AA5AF]/60 transition-colors shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#073D55]">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">mail</span>
                  <span>{t('contactUsModal.emailAddress')}</span>
                </div>
                <button
                  onClick={() => handleCopy(contact.email, 'email')}
                  className="text-[11px] text-[#3AA5AF] hover:text-[#073D55] font-semibold flex items-center gap-1 cursor-pointer"
                  title={t('contactUsModal.copyEmail')}
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-xs">
                    {copiedType === 'email' ? 'check' : 'content_copy'}
                  </span>
                  <span>{copiedType === 'email' ? (t('contactUsModal.copied')) : (t('contactUsModal.copy'))}</span>
                </button>
              </div>
              <a
                href={`mailto:${contact.email}`}
                className="text-xs font-bold text-[#073D55] hover:text-[#3AA5AF] transition-colors break-all block"
              >
                {contact.email}
              </a>
            </div>

            {/* WhatsApp / Phone */}
            <div className="bg-white border border-[#073D55]/15 rounded-xl p-3.5 hover:border-[#3AA5AF]/60 transition-colors shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#073D55]">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">chat</span>
                  <span>{t('contactUsModal.whatsappPhone')}</span>
                </div>
                <button
                  onClick={() => handleCopy(contact.phoneWhatsapp, 'phone')}
                  className="text-[11px] text-[#3AA5AF] hover:text-[#073D55] font-semibold flex items-center gap-1 cursor-pointer"
                  title={t('contactUsModal.copyPhone')}
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-xs">
                    {copiedType === 'phone' ? 'check' : 'content_copy'}
                  </span>
                  <span>{copiedType === 'phone' ? (t('contactUsModal.copied')) : (t('contactUsModal.copy'))}</span>
                </button>
              </div>
              <a
                href={`https://wa.me/${contact.phoneWhatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-[#073D55] hover:text-[#3AA5AF] transition-colors block"
              >
                {contact.phoneWhatsapp}
              </a>
            </div>

            {/* Location / Address */}
            <div className="bg-white border border-[#073D55]/15 rounded-xl p-3.5 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-[#073D55] mb-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">place</span>
                <span>{t('contactUsModal.officeLocation')}</span>
              </div>
              <p className="text-xs text-[#073D55] font-medium leading-snug">
                {contact.address}
              </p>
            </div>

            {/* Working Hours */}
            <div className="bg-white border border-[#073D55]/15 rounded-xl p-3.5 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-[#073D55] mb-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">schedule</span>
                <span>{t('contactUsModal.workingHours')}</span>
              </div>
              <p className="text-xs text-[#073D55] font-medium leading-snug">
                {contact.workingHours}
              </p>
            </div>
          </div>

          {/* Official Web Links Banner */}
          <div className="bg-gradient-to-br from-[#E6F4F6] to-[#F4FAFC] border border-[#3AA5AF]/30 rounded-xl p-4 space-y-3">
            <h3 className="font-['Cinzel'] font-bold text-xs sm:text-sm text-[#073D55] uppercase tracking-wider flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">language</span>
              <span>{t('contactUsModal.officialPortalsWebLinks')}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* CHC Link */}
              <a
                href={chcUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 bg-white rounded-lg border border-[#073D55]/15 hover:border-[#3AA5AF] hover:shadow-xs transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#073D55] text-white flex items-center justify-center shrink-0 group-hover:bg-[#3AA5AF] transition-colors">
                    <span aria-hidden="true" className="material-symbols-outlined text-base">public</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#073D55] group-hover:text-[#3AA5AF] transition-colors truncate">
                      {t('contactUsModal.chcMainPortal')}
                    </p>
                    <p className="text-[10px] text-[#778C8E] truncate">www.hcsyria.org</p>
                  </div>
                </div>
                <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#778C8E] group-hover:text-[#3AA5AF] group-hover:translate-x-0.5 transition-all">
                  open_in_new
                </span>
              </a>

              {/* Online LEAP Web Link */}
              <a
                href={leapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 bg-white rounded-lg border border-[#073D55]/15 hover:border-[#3AA5AF] hover:shadow-xs transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#073D55] text-white flex items-center justify-center shrink-0 group-hover:bg-[#3AA5AF] transition-colors">
                    <span aria-hidden="true" className="material-symbols-outlined text-base">verified</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#073D55] group-hover:text-[#3AA5AF] transition-colors truncate">
                      {t('contactUsModal.onlineLeapWeb')}
                    </p>
                    <p className="text-[10px] text-[#778C8E] truncate">hcsyria.org/projects/leap</p>
                  </div>
                </div>
                <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#778C8E] group-hover:text-[#3AA5AF] group-hover:translate-x-0.5 transition-all">
                  open_in_new
                </span>
              </a>
            </div>
          </div>

          {/* Interactive Message Form */}
          <div className="bg-white border border-[#073D55]/15 rounded-xl p-4 sm:p-5">
            <h3 className="font-['Cinzel'] font-bold text-xs sm:text-sm text-[#073D55] uppercase tracking-wider mb-3 flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">send</span>
              <span>{t('contactUsModal.sendAMessageToLeapCoordination')}</span>
            </h3>

            {isSubmitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-center space-y-1">
                <span aria-hidden="true" className="material-symbols-outlined text-3xl text-emerald-600">check_circle</span>
                <p className="text-xs font-bold">{t('contactUsModal.messageSentSuccessfully')}</p>
                <p className="text-[11px] text-emerald-700">{t('contactUsModal.receivedByTheServerReceiptReceiptid', { receiptId })}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {submitError&&<p role="alert" className="rounded-lg bg-red-50 border border-red-300 p-3 text-red-800">{submitError}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#073D55] mb-1">
                      {t('contactUsModal.yourName')}
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder={t('contactUsModal.fullName')}
                      className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:bg-white focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#073D55] mb-1">
                      {t('contactUsModal.emailAddress')}
                    </label>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:bg-white focus:border-[#3AA5AF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#073D55] mb-1">
                    {t('contactUsModal.subject')}
                  </label>
                  <input
                    type="text"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    placeholder={t('contactUsModal.programInquiryVisitPassPartnership')}
                    className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:bg-white focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#073D55] mb-1">
                    {t('contactUsModal.message')}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder={t('contactUsModal.writeYourMessageHere')}
                    className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:bg-white focus:border-[#3AA5AF]"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-bold text-[#778C8E] hover:text-[#073D55] rounded-lg transition-colors cursor-pointer"
                  >
                    {t('contactUsModal.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">send</span>
                    <span>{isSubmitting?(t('contactUsModal.sending')):(t('contactUsModal.sendMessage'))}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
