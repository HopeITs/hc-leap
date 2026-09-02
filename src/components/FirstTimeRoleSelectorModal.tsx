import React, { useRef, useState } from 'react';
import { UserRole, CityOption, LeaderProfile } from '../types';
import {
  PUBLIC_REGISTRATION_ROLES,
  getRoleDefinition,
  UserRoleDefinition,
} from '../utils/roles';
import { useLanguage } from '../context/LanguageContext';
import { LeapLogoSvg } from './LeapLogoSvg';
import {useModalAccessibility} from '../utils/modalAccessibility';

interface FirstTimeRoleSelectorModalProps {
  isOpen: boolean;
  currentRole: UserRole;
  profiles: LeaderProfile[];
  activeProfileId?: string;
  onSelectRole: (role: UserRole, options?: { assignedCity?: CityOption; profileId?: string }) => void;
  onClose?: () => void;
  isFirstTime?: boolean;
}

export const FirstTimeRoleSelectorModal: React.FC<FirstTimeRoleSelectorModalProps> = ({
  isOpen,
  currentRole,
  profiles,
  activeProfileId,
  onSelectRole,
  onClose,
  isFirstTime = true,
}) => {
  const { language, setLanguage } = useLanguage();
  const isAr = language === 'ar';
  const dialogRef=useRef<HTMLDivElement>(null);useModalAccessibility(dialogRef,isOpen,onClose);

  const defaultRole: UserRole = PUBLIC_REGISTRATION_ROLES.includes(currentRole) ? currentRole : 'leader';
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(activeProfileId || profiles[0]?.id || '');

  if (!isOpen) return null;

  const currentRoleDef: UserRoleDefinition = getRoleDefinition(selectedRole);

  const handleConfirm = () => {
    if (selectedRole === 'leader') {
      onSelectRole('leader', { profileId: selectedProfileId });
    } else {
      onSelectRole(selectedRole);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto font-['Be_Vietnam_Pro'] animate-fade-in">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={isAr?'اختيار الدور':'Select account role'} tabIndex={-1} className="bg-white text-[#073D55] max-w-3xl w-full rounded-2xl md:rounded-3xl border border-[#073D55]/20 shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="relative bg-[#073D55] text-white p-5 md:p-7 border-b-4 border-[#3AA5AF] shrink-0">
          <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none hidden sm:block">
            <LeapLogoSvg className="w-28 h-28 text-[#3AA5AF]" fill="#3AA5AF" />
          </div>

          <div className="flex items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#3AA5AF]/20 border border-[#3AA5AF]/40 text-[#3AA5AF] flex items-center justify-center shrink-0 shadow-inner">
                <span aria-hidden="true" className="material-symbols-outlined text-2xl">badge</span>
              </div>
              <div>
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[#3AA5AF] bg-[#3AA5AF]/10 px-2 py-0.5 rounded-md mb-1">
                  {isFirstTime
                    ? (isAr ? 'مرحباً بك في منصة LEAP القيادية' : 'Welcome to LEAP Leadership Portal')
                    : (isAr ? 'تعديل الدور والحساب' : 'Switch Role & Permissions')}
                </span>
                <h2 className="font-['Cinzel'] font-black text-lg sm:text-2xl text-white tracking-tight">
                  {isAr ? 'اختر دورك المطلوب' : 'Choose Your Desired Role'}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/20 text-slate-200 transition-colors border border-white/20"
                title="Switch Language / تغيير اللغة"
              >
                {language === 'ar' ? 'English' : 'عربي'}
              </button>

              {!isFirstTime && onClose && (
                <button aria-label={isAr ? 'إغلاق' : 'Close'}
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-lg">close</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-200/90 mt-2.5 max-w-xl font-normal leading-relaxed">
            {isAr
              ? 'يرجى تحديد دورك المطلوب في البرنامج. تخضع كافة الأدوار للاعتماد والمراجعة الإدارية من قبل مدير النظام قبل تفعيل الحساب.'
              : 'Select your desired role in the leadership program. All roles require administrator approval before activation.'}
          </p>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 md:p-6 overflow-y-auto space-y-5 grow bg-white">
          
          {/* 4 Public Role Cards Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black uppercase tracking-wider text-[#073D55] font-['Cinzel']">
                {isAr ? '1. اختر الدور المطلوب (يتطلب اعتماد الإدارة):' : '1. Select Desired Role (Subject to Admin Approval):'}
              </label>
              <span className="text-[10px] font-bold text-[#073D55] bg-[#E6F4F6] border border-[#3AA5AF]/40 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">verified_user</span>
                <span>{isAr ? 'اعتماد إداري مطلوب' : 'Approval Required'}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PUBLIC_REGISTRATION_ROLES.map((roleKey) => {
                const rDef = getRoleDefinition(roleKey);
                const isSelected = selectedRole === roleKey;

                return (
                  <div
                    key={roleKey}
                    onClick={() => setSelectedRole(roleKey)}
                    className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-3 select-none relative ${
                      isSelected
                        ? 'border-[#073D55] bg-[#F4FAFC] shadow-md ring-2 ring-[#3AA5AF]/40'
                        : 'border-[#073D55]/15 bg-white hover:border-[#3AA5AF]/60 hover:bg-[#F4FAFC]/60'
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#073D55] text-[#3AA5AF] flex items-center justify-center shadow-xs">
                        <span aria-hidden="true" className="material-symbols-outlined text-xs font-bold">check</span>
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center font-bold shrink-0 shadow-2xs border border-[#3AA5AF]/30"
                          style={{ backgroundColor: rDef.bgColor, color: rDef.color }}
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-lg">{rDef.icon}</span>
                        </div>
                        <span
                          className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border truncate tracking-wide"
                          style={{
                            backgroundColor: rDef.bgColor,
                            color: rDef.color,
                            borderColor: rDef.borderColor,
                          }}
                        >
                          {isAr ? rDef.badgeAr : rDef.badgeEn}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-xs text-[#073D55] line-clamp-1">
                          {isAr ? rDef.titleAr : rDef.titleEn}
                        </h4>
                        <p className="text-[11px] text-[#778C8E] mt-1 line-clamp-2 leading-relaxed">
                          {isAr ? rDef.descriptionAr : rDef.descriptionEn}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#073D55]/10 flex items-center justify-between text-[10px]">
                      <span className="text-[#778C8E] font-medium">
                        {rDef.requiresFullProfile
                          ? isAr ? 'الملف الكامل (16 قسماً)' : 'Full 16-Section Profile'
                          : isAr ? 'معلومات أساسية' : 'Basic Credentials'}
                      </span>
                      <span
                        className={`font-bold ${
                          isSelected ? 'text-[#073D55] font-black' : 'text-[#6E98A3]'
                        }`}
                      >
                        {isSelected ? (isAr ? 'محدد' : 'Selected') : (isAr ? 'اختيار' : 'Choose')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>


        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 md:p-6 bg-[#F4FAFC] border-t border-[#073D55]/10 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#778C8E]">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">info</span>
            <span>
              {isAr
                ? 'كافة الحسابات تخضع للموافقة والاعتماد الإداري.'
                : 'All accounts are subject to administrative review and approval.'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {!isFirstTime && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none px-4 py-2.5 border border-[#073D55]/30 hover:bg-white text-[#073D55] font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            )}

            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 sm:flex-none px-6 py-2.5 bg-[#073D55] hover:bg-[#0A5676] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer border border-[#3AA5AF]/30"
            >
              <span>{isAr ? 'تأكيد الدخول بهذا الدور' : 'Confirm & Enter Portal'}</span>
              <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
