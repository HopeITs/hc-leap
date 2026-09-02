import React, { useRef, useState } from 'react';
import { LeaderProfile, VisitDuration, ProfileVisitPass } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { DURATION_OPTIONS } from '../utils/visitPermissions';
import { LeaderAvatar } from './GhostAvatar';
import {useModalAccessibility} from '../utils/modalAccessibility';

interface InviteVisitModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLeaderProfile: LeaderProfile;
  allProfiles: LeaderProfile[];
  existingPasses?: ProfileVisitPass[];
  onSendInvitation: (
    recipientProfileId: string,
    duration: VisitDuration,
    message: string
  ) => Promise<void> | void;
}

export const InviteVisitModal: React.FC<InviteVisitModalProps> = ({
  isOpen,
  onClose,
  currentLeaderProfile,
  allProfiles,
  onSendInvitation,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const dialogRef=useRef<HTMLDivElement>(null);useModalAccessibility(dialogRef,isOpen,onClose);

  const otherProfiles = allProfiles.filter((p) => p.id !== currentLeaderProfile.id);
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>(
    otherProfiles[0]?.id || ''
  );
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedDuration, setSelectedDuration] = useState<VisitDuration>('1_week');
  const [message, setMessage] = useState('');
  const [isSubmitting,setIsSubmitting]=useState(false);
  const [submitError,setSubmitError]=useState('');

  if (!isOpen) return null;

  const filteredCandidates = otherProfiles.filter((p) => {
    const name = p.fullName || `${p.name} ${p.surname}`;
    return (
      !searchFilter.trim() ||
      name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.email.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (p.city && p.city.toLowerCase().includes(searchFilter.toLowerCase()))
    );
  });

  const selectedCandidate = otherProfiles.find((p) => p.id === selectedRecipientId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipientId) return;
    setIsSubmitting(true);setSubmitError('');
    try{await onSendInvitation(selectedRecipientId,selectedDuration,message);onClose();}
    catch(error){setSubmitError(error instanceof Error?error.message:'Invitation was not saved.');}
    finally{setIsSubmitting(false);}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#073D55]/60 backdrop-blur-xs animate-fade-in font-['Be_Vietnam_Pro']">
      <div
        ref={dialogRef} role="dialog" aria-modal="true" aria-label={isAr?'دعوة لزيارة الملف':'Invite profile visit'} tabIndex={-1}
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-[#073D55]/15 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#073D55] text-white p-5 flex items-center justify-between border-b-2 border-[#3AA5AF] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3AA5AF]/20 border border-[#3AA5AF]/40 flex items-center justify-center text-[#3AA5AF]">
              <span aria-hidden="true" className="material-symbols-outlined text-2xl">person_add</span>
            </div>
            <div>
              <h3 className="font-bold text-base font-['Cinzel'] tracking-wide">
                {isAr ? 'دعوة لزيارة ملفي القيادي' : 'Invite to Visit My Profile'}
              </h3>
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'منح تصريح زيارة مباشر لقائد أو مسؤول مع تحديد مدة الصلاحية'
                  : 'Grant a direct visit pass to a leader or admin with chosen validity'}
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

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {submitError&&<p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">{submitError}</p>}
          {/* Step 1: Select Recipient */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-2">
              {isAr ? '١. اختر القائد أو المسؤول المراد دعوته' : '1. Select Leader or Admin to Invite'}
            </label>
            
            {/* Search Input */}
            <div className="relative mb-3">
              <span aria-hidden="true" className="material-symbols-outlined absolute left-3 rtl:right-3 rtl:left-auto top-2.5 text-[#3AA5AF] text-lg">
                search
              </span>
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder={isAr ? 'بحث بالاسم، البريد أو المدينة...' : 'Search by name, email or city...'}
                className="w-full text-xs pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl focus:border-[#3AA5AF] outline-none text-[#073D55]"
              />
            </div>

            {/* Quick Profiles Radio List */}
            <div className="max-h-40 overflow-y-auto space-y-2 border border-[#073D55]/10 p-2 rounded-xl bg-slate-50">
              {filteredCandidates.length > 0 ? (
                filteredCandidates.map((cand) => {
                  const isSelected = cand.id === selectedRecipientId;
                  const candName = cand.fullName || `${cand.name} ${cand.surname}`;
                  return (
                    <label
                      key={cand.id}
                      onClick={() => setSelectedRecipientId(cand.id)}
                      className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#073D55] text-white shadow-xs'
                          : 'bg-white text-[#073D55] hover:bg-[#E6F4F6] border border-slate-100'
                      }`}
                    >
                      <LeaderAvatar
                        photo={cand.photo}
                        gender={cand.gender}
                        alt={candName}
                        className="w-8 h-8 rounded-full shrink-0"
                        imgClassName="w-full h-full rounded-full object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate">{candName}</div>
                        <div className={`text-[10px] truncate ${isSelected ? 'text-teal-200' : 'text-slate-500'}`}>
                          {cand.city || 'Syria'} • {cand.role ? cand.role.replace('_', ' ') : 'Leader'}
                        </div>
                      </div>
                      <div className="shrink-0">
                        <span aria-hidden="true" className={`material-symbols-outlined text-lg ${isSelected ? 'text-[#3AA5AF]' : 'text-slate-300'}`}>
                          {isSelected ? 'check_circle' : 'radio_button_unchecked'}
                        </span>
                      </div>
                    </label>
                  );
                })
              ) : (
                <div className="text-center py-4 text-xs text-slate-500">
                  {isAr ? 'لم يتم العثور على قادة مطابقين للبحث' : 'No leaders matching filter'}
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Duration / Validity Picker */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-2">
              {isAr ? '٢. حدد مدة صلاحية تصريح الزيارة' : '2. Select Visit Pass Duration'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DURATION_OPTIONS.map((opt) => {
                const isSelected = selectedDuration === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedDuration(opt.id)}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#3AA5AF] text-[#073D55] border-[#3AA5AF] font-black shadow-xs'
                        : 'bg-[#F4FAFC] text-[#073D55] border-[#073D55]/15 hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold">{isAr ? opt.labelAr : opt.labelEn}</div>
                    <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-[#073D55]/80 font-bold' : 'text-slate-500'}`}>
                      {opt.badge}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Optional Invitation Message */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
              {isAr ? '٣. رسالة ترحيبية بالدعوة (اختياري)' : '3. Welcome Invitation Message (Optional)'}
            </label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isAr
                  ? 'أدعوك للاطلاع على ملفي الشخصي ومشاريعي القيادية لتعزيز التعاون وتبادل الأفكار...'
                  : 'I invite you to review my leadership initiatives and reflection profile for mutual growth...'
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
              disabled={!selectedRecipientId}
              className="px-5 py-2.5 rounded-xl bg-[#073D55] text-white hover:bg-[#0A5676] disabled:opacity-50 text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">send</span>
              <span>{isAr ? 'إرسال الدعوة ومنح التصريح' : 'Send Invitation & Grant Pass'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
