import React, { useState } from 'react';
import { LeaderProfile, ProfileVisitPass, UserRole } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { VisitRequestModal } from './VisitRequestModal';
import { LeapLogoSvg } from './LeapLogoSvg';
import { LeaderAvatar } from './GhostAvatar';

interface VisitAccessGateProps {
  targetProfile: LeaderProfile;
  loggedInProfile?: LeaderProfile | null;
  userRole: UserRole;
  pendingPass?: ProfileVisitPass;
  onRequestVisit: (targetProfileId: string, message: string) => void;
  onBackToLobby: () => void;
}

export const VisitAccessGate: React.FC<VisitAccessGateProps> = ({
  targetProfile,
  loggedInProfile,
  userRole,
  pendingPass,
  onRequestVisit,
  onBackToLobby,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [isModalOpen, setIsModalOpen] = useState(false);

  const leaderName = targetProfile.fullName || `${targetProfile.name} ${targetProfile.surname}`;

  return (
    <div className="w-full bg-[#F4FAFC] min-h-[80vh] py-12 px-4 md:px-8 flex items-center justify-center font-['Be_Vietnam_Pro'] animate-fade-in">
      <div className="max-w-2xl w-full bg-white rounded-3xl border border-[#073D55]/15 shadow-xl overflow-hidden">
        {/* Top Decorative Banner */}
        <div className="bg-[#073D55] p-8 text-white relative overflow-hidden border-b-4 border-[#3AA5AF]">
          <div className="absolute right-4 top-0 bottom-0 opacity-15 pointer-events-none flex items-center">
            <LeapLogoSvg className="w-32 h-32 text-[#3AA5AF]" fill="#3AA5AF" />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left rtl:sm:text-right">
            <div className="relative">
              <LeaderAvatar
                photo={targetProfile.photo}
                gender={targetProfile.gender}
                alt={leaderName}
                className="w-20 h-20 rounded-2xl border-2 border-white/40 shadow-md"
                imgClassName="w-full h-full rounded-2xl object-cover"
              />
              <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 aspect-square bg-amber-400 text-[#073D55] rounded-lg shadow-sm flex items-center justify-center">
                <span aria-hidden="true" className="material-symbols-outlined text-base font-bold leading-none select-none">lock</span>
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#3AA5AF]/20 text-[#3AA5AF] border border-[#3AA5AF]/30 inline-block mb-1.5">
                {isAr ? 'ملف شخصي محمي' : 'Protected Profile'}
              </span>
              <h2 className="text-xl md:text-2xl font-bold font-['Cinzel'] text-white truncate">
                {leaderName}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                {targetProfile.city || 'Syria'} • {targetProfile.group || 'LEAP Leadership Cohort'}
              </p>
            </div>
          </div>
        </div>

        {/* Gate Body */}
        <div className="p-6 md:p-8 space-y-6">
          {/* Policy Box */}
          <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/10 rounded-2xl space-y-3">
            <div className="flex items-center gap-2.5 text-[#073D55]">
              <span aria-hidden="true" className="material-symbols-outlined text-xl text-[#3AA5AF]">admin_panel_settings</span>
              <h4 className="font-bold text-sm uppercase tracking-wide font-['Cinzel']">
                {isAr ? 'سياسة زيارة الملفات القيادية' : 'Profile Access Policy'}
              </h4>
            </div>

            <p className="text-xs text-[#073D55]/80 leading-relaxed">
              {isAr ? (
                <>
                  حرصاً على خصوصية بيانات القادة والمشاركين، <strong>المشرفون الإداريون والمدربون والمرافقون والمتطوعون</strong> يمتلكون حق الزيارة المباشرة. أما <strong>القادة والزوّار</strong> فيتطلب تصفح الملف الحصول على تصريح زيارة معتمد من صاحب الملف.
                </>
              ) : (
                <>
                  To respect personal reflections and private development milestones, <strong>Admins, Trainers/Companions, and Volunteers</strong> have direct unrestricted viewing permissions. <strong>Leaders and Guests</strong> require an approved visit pass granted by this leader.
                </>
              )}
            </p>
          </div>

          {/* Request Status or Action */}
          {pendingPass && pendingPass.status === 'pending' ? (
            <div className="p-5 bg-amber-50 border-2 border-amber-300 rounded-2xl text-amber-950 flex flex-col sm:flex-row items-center gap-4 animate-fade-in">
              <div className="w-12 h-12 rounded-xl bg-amber-400 text-[#073D55] flex items-center justify-center shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-2xl font-bold animate-pulse">hourglass_top</span>
              </div>
              <div className="flex-1 text-center sm:text-left rtl:sm:text-right">
                <h5 className="font-bold text-sm font-['Cinzel']">
                  {isAr ? 'طلب الزيارة قيد الانتظار' : 'Visit Request Pending Approval'}
                </h5>
                <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                  {isAr
                    ? `تم إرسال إشعار وطلب زيارة إلى القائد ${leaderName}. ستتمكن من تصفح كامل الملف فور قبول الطلب وتحديد مدة الزيارة.`
                    : `An approval request was sent to ${leaderName}. You will gain access once they approve the pass duration.`}
                </p>
                {pendingPass.message && (
                  <p className="text-[11px] text-amber-900/80 italic mt-2 bg-amber-100/60 p-2 rounded-lg">
                    "{pendingPass.message}"
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 bg-gradient-to-br from-white to-[#E6F4F6] border border-[#3AA5AF]/30 rounded-2xl text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#073D55] text-[#3AA5AF] flex items-center justify-center shadow-sm">
                <span aria-hidden="true" className="material-symbols-outlined text-2xl">vpn_key</span>
              </div>

              <div>
                <h4 className="font-bold text-base text-[#073D55] font-['Cinzel']">
                  {isAr ? 'هل تود زيارة هذا الملف القيادي؟' : 'Request Access to This Profile'}
                </h4>
                <p className="text-xs text-[#778C8E] max-w-md mx-auto mt-1">
                  {isAr
                    ? `أرسل طلباً مباشراً للقائد ${leaderName}. سيصل إشعار فوري للقائد لاختيار مدة الصلاحية المناسبة (يوم، أسبوع، شهر...).`
                    : `Send a direct request to ${leaderName}. They will receive an instant notification to choose a pass duration (1 day, 1 week, 1 month, etc.).`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-6 py-3 bg-[#073D55] hover:bg-[#0A5676] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-2 mx-auto cursor-pointer"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">send</span>
                <span>{isAr ? 'إرسال طلب تصريح زيارة' : 'Send Visit Request'}</span>
              </button>
            </div>
          )}

          {/* Footer Back Button */}
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={onBackToLobby}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#073D55] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">arrow_back</span>
              <span>{isAr ? 'العودة إلى دليل القادة' : 'Back to Leader Directory'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      <VisitRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        targetProfile={targetProfile}
        requesterProfile={loggedInProfile}
        requesterRole={userRole}
        onRequestSubmitted={(targetId, msg) => {
          onRequestVisit(targetId, msg);
        }}
      />
    </div>
  );
};
