import React, { useRef, useState } from 'react';
import { LeaderProfile, ProfileVisitPass, VisitDuration, UserRole } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { DURATION_OPTIONS, formatRemainingTime, isPassActive } from '../utils/visitPermissions';
import { LeaderAvatar } from './GhostAvatar';
import {useModalAccessibility} from '../utils/modalAccessibility';

interface VisitNotificationsHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
  currentRole: UserRole;
  profiles: LeaderProfile[];
  visitPasses: ProfileVisitPass[];
  onApproveRequest: (passId: string, duration: VisitDuration) => void;
  onRejectRequest: (passId: string) => void;
  onRevokePass: (passId: string) => void;
  onSelectProfile: (profileId: string) => void;
  onOpenInviteModal: () => void;
}

export const VisitNotificationsHubModal: React.FC<VisitNotificationsHubModalProps> = ({
  isOpen,
  onClose,
  currentUserId,
  currentRole,
  profiles,
  visitPasses,
  onApproveRequest,
  onRejectRequest,
  onRevokePass,
  onSelectProfile,
  onOpenInviteModal,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const dialogRef=useRef<HTMLDivElement>(null);useModalAccessibility(dialogRef,isOpen,onClose);

  const [activeTab, setActiveTab] = useState<'requests' | 'invitations' | 'active-passes' | 'my-requests'>('requests');
  const [selectedDurations, setSelectedDurations] = useState<Record<string, VisitDuration>>({});

  if (!isOpen) return null;

  // 1. Pending visit requests received by the current leader
  const incomingRequests = visitPasses.filter(
    (p) => p.targetProfileId === currentUserId && p.type === 'request' && p.status === 'pending'
  );

  // 2. Invitations received by the current user from other leaders
  const receivedInvitations = visitPasses.filter(
    (p) => p.requesterId === currentUserId && p.type === 'invitation' && isPassActive(p)
  );

  // 3. Active passes given by the current leader to others
  const activePassesGiven = visitPasses.filter(
    (p) => p.targetProfileId === currentUserId && isPassActive(p)
  );

  // 4. Requests sent by current user to other leaders
  const mySentRequests = visitPasses.filter(
    (p) => p.requesterId === currentUserId && p.type === 'request'
  );

  const getProfile = (id: string) => profiles.find((p) => p.id === id);

  const handleDurationChange = (passId: string, duration: VisitDuration) => {
    setSelectedDurations((prev) => ({ ...prev, [passId]: duration }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#073D55]/60 backdrop-blur-xs animate-fade-in font-['Be_Vietnam_Pro']">
      <div
        ref={dialogRef} role="dialog" aria-modal="true" aria-label={isAr?'إشعارات الزيارة':'Visit notifications'} tabIndex={-1}
        className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-[#073D55]/15 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="bg-[#073D55] text-white p-5 md:p-6 flex items-center justify-between border-b-2 border-[#3AA5AF] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#3AA5AF]/20 border border-[#3AA5AF]/40 flex items-center justify-center text-[#3AA5AF]">
              <span aria-hidden="true" className="material-symbols-outlined text-2xl">notifications_active</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base md:text-lg font-['Cinzel'] tracking-wide">
                  {isAr ? 'مركز إشعارات وتصاريح الزيارة' : 'Visit Requests & Access Hub'}
                </h3>
                {incomingRequests.length > 0 && (
                  <span className="bg-amber-400 text-[#073D55] text-xs px-2.5 py-0.5 rounded-full font-black animate-pulse">
                    {incomingRequests.length} {isAr ? 'جديد' : 'New'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'إدارة طلبات زيارة الملف، منح الصلاحيات، ومتابعة الدعوات'
                  : 'Manage incoming profile requests, set pass duration, and review invitations'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInviteModal();
              }}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 bg-[#3AA5AF] text-[#073D55] hover:bg-[#4cbcc7] rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">person_add</span>
              <span>{isAr ? 'دعوة قائد' : 'Invite Leader'}</span>
            </button>

            <button aria-label={isAr ? 'إغلاق' : 'Close'}
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="bg-[#F4FAFC] border-b border-[#073D55]/10 px-4 pt-3 flex gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'requests'
                ? 'border-[#073D55] text-[#073D55] font-black'
                : 'border-transparent text-[#778C8E] hover:text-[#073D55]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base text-amber-500">mark_email_unread</span>
            <span>{isAr ? 'الطلبات الواردة' : 'Incoming Requests'}</span>
            {incomingRequests.length > 0 && (
              <span className="bg-amber-400 text-[#073D55] text-[10px] px-1.5 py-0.2 rounded-full font-black">
                {incomingRequests.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('invitations')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'invitations'
                ? 'border-[#073D55] text-[#073D55] font-black'
                : 'border-transparent text-[#778C8E] hover:text-[#073D55]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">drafts</span>
            <span>{isAr ? 'الدعوات الموجهة لي' : 'Invitations for Me'}</span>
            {receivedInvitations.length > 0 && (
              <span className="bg-[#3AA5AF] text-[#073D55] text-[10px] px-1.5 py-0.2 rounded-full font-black">
                {receivedInvitations.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('active-passes')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'active-passes'
                ? 'border-[#073D55] text-[#073D55] font-black'
                : 'border-transparent text-[#778C8E] hover:text-[#073D55]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base text-emerald-600">verified_user</span>
            <span>{isAr ? 'التصاريح الممنوحة' : 'Active Passes Given'}</span>
            <span className="text-[10px] text-slate-400">({activePassesGiven.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('my-requests')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'my-requests'
                ? 'border-[#073D55] text-[#073D55] font-black'
                : 'border-transparent text-[#778C8E] hover:text-[#073D55]'
            }`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-base text-slate-500">outbox</span>
            <span>{isAr ? 'طلباتي المرسلة' : 'My Sent Requests'}</span>
            <span className="text-[10px] text-slate-400">({mySentRequests.length})</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          
          {/* TAB 1: INCOMING REQUESTS */}
          {activeTab === 'requests' && (
            <div className="space-y-4 animate-fade-in">
              {incomingRequests.length > 0 ? (
                incomingRequests.map((pass) => {
                  const reqProfile = getProfile(pass.requesterId);
                  const requesterName = pass.requesterName || reqProfile?.fullName || 'Participant';
                  const currentDuration = selectedDurations[pass.id] || '1_week';

                  return (
                    <div
                      key={pass.id}
                      className="p-5 bg-white border border-[#073D55]/15 rounded-2xl shadow-xs hover:border-[#3AA5AF] transition-all space-y-4"
                    >
                      {/* Requester Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <LeaderAvatar
                            photo={pass.requesterPhoto || reqProfile?.photo}
                            gender={reqProfile?.gender}
                            alt={requesterName}
                            className="w-12 h-12 rounded-xl shrink-0"
                            imgClassName="w-full h-full rounded-xl object-cover border border-[#3AA5AF]/30"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-[#073D55] font-['Cinzel']">
                                {requesterName}
                              </h4>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
                                {pass.requesterRole.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="text-xs text-[#778C8E]">
                              {pass.requesterEmail || reqProfile?.email} • {reqProfile?.city || 'Syria'}
                            </p>
                          </div>
                        </div>

                        <div className="text-[11px] text-[#778C8E] flex items-center gap-1 shrink-0">
                          <span aria-hidden="true" className="material-symbols-outlined text-sm">schedule</span>
                          <span>{new Date(pass.requestedAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      {/* Message */}
                      {pass.message && (
                        <div className="p-3 bg-[#F4FAFC] rounded-xl border border-[#073D55]/10 text-xs text-[#073D55] italic">
                          "{pass.message}"
                        </div>
                      )}

                      {/* Approval Controls */}
                      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <label className="text-xs font-bold text-[#073D55] shrink-0 uppercase tracking-wide">
                            {isAr ? 'مدة الصلاحية:' : 'Validity:'}
                          </label>
                          <select
                            value={currentDuration}
                            onChange={(e) => handleDurationChange(pass.id, e.target.value as VisitDuration)}
                            className="text-xs font-bold py-2 px-3 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-[#073D55] focus:border-[#3AA5AF] outline-none cursor-pointer"
                          >
                            {DURATION_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {isAr ? opt.labelAr : opt.labelEn}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRejectRequest(pass.id)}
                            className="flex-1 sm:flex-none px-4 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer"
                          >
                            {isAr ? 'رفض' : 'Decline'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onApproveRequest(pass.id, currentDuration)}
                            className="flex-1 sm:flex-none px-5 py-2 rounded-xl bg-[#073D55] text-white hover:bg-[#0A5676] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                          >
                            <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">check_circle</span>
                            <span>{isAr ? 'قبول ومنح التصريح' : 'Approve & Grant Pass'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-[#F4FAFC] rounded-2xl border border-dashed border-[#073D55]/20 p-8">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-white text-[#3AA5AF] flex items-center justify-center shadow-xs mb-3">
                    <span aria-hidden="true" className="material-symbols-outlined text-2xl">inbox</span>
                  </div>
                  <h4 className="font-bold text-sm text-[#073D55] font-['Cinzel']">
                    {isAr ? 'لا توجد طلبات زيارة جديدة حالياً' : 'No Pending Visit Requests'}
                  </h4>
                  <p className="text-xs text-[#778C8E] mt-1 max-w-sm mx-auto">
                    {isAr
                      ? 'عندما يطلب قائد أو زائر تصفح ملفك، ستظهر طلباتهم هنا للموافقة وتحديد مدة الزيارة.'
                      : 'When leaders or guests request to visit your profile, their requests will appear here for your approval.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: INVITATIONS RECEIVED */}
          {activeTab === 'invitations' && (
            <div className="space-y-4 animate-fade-in">
              {receivedInvitations.length > 0 ? (
                receivedInvitations.map((pass) => {
                  const targetProf = getProfile(pass.targetProfileId);
                  const leaderName = pass.targetLeaderName || targetProf?.fullName || 'Leader';

                  return (
                    <div
                      key={pass.id}
                      className="p-5 bg-white border border-[#073D55]/15 rounded-2xl shadow-xs hover:border-[#3AA5AF] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <LeaderAvatar
                          photo={targetProf?.photo}
                          gender={targetProf?.gender}
                          alt={leaderName}
                          className="w-12 h-12 rounded-xl shrink-0"
                          imgClassName="w-full h-full rounded-xl object-cover border border-[#3AA5AF]/30"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-[#073D55] font-['Cinzel']">
                              {leaderName}
                            </h4>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                              {isAr ? 'دعوة نشطة' : 'Active Invitation'}
                            </span>
                          </div>
                          <p className="text-xs text-[#778C8E] mt-0.5">
                            {formatRemainingTime(pass.expiresAt, isAr)}
                          </p>
                          {pass.message && (
                            <p className="text-xs text-[#073D55]/80 italic mt-1.5">
                              "{pass.message}"
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProfile(pass.targetProfileId);
                        }}
                        className="px-5 py-2.5 bg-[#073D55] text-white hover:bg-[#0A5676] text-xs font-bold uppercase tracking-wider rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">visibility</span>
                        <span>{isAr ? 'زيارة الملف الآن' : 'Visit Profile Now'}</span>
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-[#F4FAFC] rounded-2xl border border-dashed border-[#073D55]/20 p-8">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-white text-[#3AA5AF] flex items-center justify-center shadow-xs mb-3">
                    <span aria-hidden="true" className="material-symbols-outlined text-2xl">mail</span>
                  </div>
                  <h4 className="font-bold text-sm text-[#073D55] font-['Cinzel']">
                    {isAr ? 'لا توجد دعوات موجهة إليك حالياً' : 'No Received Invitations'}
                  </h4>
                  <p className="text-xs text-[#778C8E] mt-1 max-w-sm mx-auto">
                    {isAr
                      ? 'عندما يدعوك قادة آخرون لتصفح ملفاتهم، ستجد دعواتهم وتصاريحهم المباشرة هنا.'
                      : 'When other leaders invite you to explore their profiles, their invitations will appear here.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ACTIVE PASSES GIVEN TO OTHERS */}
          {activeTab === 'active-passes' && (
            <div className="space-y-4 animate-fade-in">
              {activePassesGiven.length > 0 ? (
                activePassesGiven.map((pass) => {
                  const visitorProf = getProfile(pass.requesterId);
                  const visitorName = pass.requesterName || visitorProf?.fullName || 'Leader';

                  return (
                    <div
                      key={pass.id}
                      className="p-4 bg-white border border-[#073D55]/15 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <LeaderAvatar
                          photo={pass.requesterPhoto || visitorProf?.photo}
                          gender={visitorProf?.gender}
                          alt={visitorName}
                          className="w-10 h-10 rounded-xl shrink-0"
                          imgClassName="w-full h-full rounded-xl object-cover border border-slate-200"
                        />
                        <div>
                          <div className="text-xs font-bold text-[#073D55]">{visitorName}</div>
                          <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            <span>{formatRemainingTime(pass.expiresAt, isAr)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                          {pass.type === 'invitation' ? (isAr ? 'بدعوة منك' : 'Invited') : (isAr ? 'بطلب زيارة' : 'Requested')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRevokePass(pass.id)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          {isAr ? 'إلغاء التصريح' : 'Revoke Pass'}
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-[#F4FAFC] rounded-2xl border border-dashed border-[#073D55]/20 p-8">
                  <p className="text-xs text-[#778C8E]">
                    {isAr ? 'لم تمنح أي تصاريح نشطة حالياً.' : 'No active passes granted yet.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MY SENT REQUESTS */}
          {activeTab === 'my-requests' && (
            <div className="space-y-4 animate-fade-in">
              {mySentRequests.length > 0 ? (
                mySentRequests.map((pass) => {
                  const targetProf = getProfile(pass.targetProfileId);
                  const leaderName = pass.targetLeaderName || targetProf?.fullName || 'Leader';
                  const isApproved = isPassActive(pass);

                  return (
                    <div
                      key={pass.id}
                      className="p-4 bg-white border border-[#073D55]/15 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <LeaderAvatar
                          photo={targetProf?.photo}
                          gender={targetProf?.gender}
                          alt={leaderName}
                          className="w-10 h-10 rounded-xl shrink-0"
                          imgClassName="w-full h-full rounded-xl object-cover border border-slate-200"
                        />
                        <div>
                          <div className="text-xs font-bold text-[#073D55]">{leaderName}</div>
                          <div className="text-[11px] text-[#778C8E]">
                            {isAr ? 'تاريخ الإرسال: ' : 'Sent: '}
                            {new Date(pass.requestedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isApproved ? (
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                            {isAr ? 'معتمد' : 'Approved'} • {formatRemainingTime(pass.expiresAt, isAr)}
                          </span>
                        ) : pass.status === 'pending' ? (
                          <span className="px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                            {isAr ? 'قيد انتظار موافقة القائد' : 'Pending Leader Approval'}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                            {isAr ? 'مرفوض' : 'Declined'}
                          </span>
                        )}

                        {isApproved && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProfile(pass.targetProfileId);
                            }}
                            className="px-3 py-1.5 bg-[#073D55] text-white hover:bg-[#0A5676] text-[11px] font-bold rounded-lg cursor-pointer transition-colors"
                          >
                            {isAr ? 'زيارة' : 'Visit'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-[#F4FAFC] rounded-2xl border border-dashed border-[#073D55]/20 p-8">
                  <p className="text-xs text-[#778C8E]">
                    {isAr ? 'لم تقم بإرسال أي طلبات زيارة بعد.' : 'No sent visit requests yet.'}
                  </p>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-[#F4FAFC] border-t border-[#073D55]/10 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-[#778C8E]">
            {isAr ? 'نظام تصاريح الزيارة المحمي' : 'LEAP Secure Visit System'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-[#073D55] text-xs font-bold transition-colors cursor-pointer"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
