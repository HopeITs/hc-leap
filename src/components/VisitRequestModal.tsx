import React, { useRef, useState } from 'react';
import { LeaderProfile, UserRole } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { LeaderAvatar } from './GhostAvatar';
import {useModalAccessibility} from '../utils/modalAccessibility';

interface VisitRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetProfile: LeaderProfile;
  requesterProfile?: LeaderProfile | null;
  requesterRole: UserRole;
  onRequestSubmitted: (targetProfileId: string, message: string) => Promise<void> | void;
}

export const VisitRequestModal: React.FC<VisitRequestModalProps> = ({
  isOpen,
  onClose,
  targetProfile,
  requesterProfile,
  requesterRole,
  onRequestSubmitted,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError,setSubmitError]=useState('');
  const dialogRef=useRef<HTMLDivElement>(null);useModalAccessibility(dialogRef,isOpen,onClose);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError('');
    try{await onRequestSubmitted(targetProfile.id,message);onClose();}
    catch(error){setSubmitError(error instanceof Error?error.message:'Request was not saved.');}
    finally{setIsSubmitting(false);}
  };

  const targetName = targetProfile.fullName || `${targetProfile.name} ${targetProfile.surname}`;
  const requesterName = requesterProfile
    ? requesterProfile.fullName || `${requesterProfile.name} ${requesterProfile.surname}`
    : (requesterRole === 'guest' ? (isAr ? 'زائر' : 'Guest') : (isAr ? 'قائد' : 'Leader'));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#073D55]/60 backdrop-blur-xs animate-fade-in font-['Be_Vietnam_Pro']">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={isAr?'طلب زيارة':'Request profile visit'} tabIndex={-1}
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-[#073D55]/15 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#073D55] text-white p-5 flex items-center justify-between border-b-2 border-[#3AA5AF]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3AA5AF]/20 border border-[#3AA5AF]/40 flex items-center justify-center text-[#3AA5AF]">
              <span aria-hidden="true" className="material-symbols-outlined text-2xl">key</span>
            </div>
            <div>
              <h3 className="font-bold text-base font-['Cinzel'] tracking-wide">
                {isAr ? 'طلب تصريح زيارة للملف الشخصي' : 'Request Profile Visit Pass'}
              </h3>
              <p className="text-xs text-slate-300">
                {isAr ? 'إرسال إشعار وطلب للموافقة للقائد' : 'Send an approval request to the leader'}
              </p>
            </div>
          </div>
          <button aria-label={isAr ? 'إغلاق' : 'Close'}
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {submitError&&<p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">{submitError}</p>}
          {/* Target Leader Mini Card */}
          <div className="flex items-center gap-3 p-3.5 bg-[#F4FAFC] border border-[#073D55]/10 rounded-xl">
            <LeaderAvatar
              photo={targetProfile.photo}
              gender={targetProfile.gender}
              alt={targetName}
              className="w-12 h-12 rounded-xl border border-[#3AA5AF]/40 shrink-0"
              imgClassName="w-full h-full rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#3AA5AF]">
                {isAr ? 'الملف المطلوب زيارته' : 'Target Profile'}
              </div>
              <div className="text-sm font-bold text-[#073D55] truncate font-['Cinzel']">
                {targetName}
              </div>
              <div className="text-xs text-[#778C8E] truncate">
                {targetProfile.city || 'Syria'} • {targetProfile.group || 'LEAP Program'}
              </div>
            </div>
          </div>

          {/* Access Policy Information Notice */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
            <span aria-hidden="true" className="material-symbols-outlined text-base text-amber-600 shrink-0 mt-0.5">info</span>
            <div>
              {isAr ? (
                <>
                  وفقاً لسياسة الخصوصية، يمتلك المشرفون والمدربون/المرافقون والمتطوعون صلاحية الزيارة المباشرة. بينما يحتاج القادة والزوّار إلى <strong>موافقة القائد وتحديد مدة الزيارة</strong> (يوم، أسبوع، شهر...).
                </>
              ) : (
                <>
                  By privacy policy, admins, trainers/companions, and volunteers have direct access. Leaders and guests require an <strong>approved visit pass from the leader</strong> who will choose the pass duration (1 day, 1 week, 1 month, etc.).
                </>
              )}
            </div>
          </div>

          {/* Optional Message Field */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
              {isAr ? 'رسالة أو سبب الزيارة (اختياري)' : 'Message or reason for visit (optional)'}
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isAr
                  ? 'مرحباً، أود الاطلاع على رؤيتك ومبادراتك القيادية لتبادل الخبرات...'
                  : 'Hello, I would like to explore your leadership initiatives and spiritual mission for collaboration...'
              }
              className="w-full text-xs p-3 bg-white border border-[#073D55]/20 rounded-xl focus:border-[#3AA5AF] focus:ring-1 focus:ring-[#3AA5AF] outline-none text-[#073D55] transition-all resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#073D55] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#073D55] text-white hover:bg-[#0A5676] text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">send</span>
              <span>{isAr ? 'إرسال طلب الزيارة' : 'Send Visit Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
