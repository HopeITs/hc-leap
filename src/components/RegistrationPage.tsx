import React, { useState } from 'react';
import { CityOption, GenderOption, LeaderProfile, UserRole } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { PUBLIC_REGISTRATION_ROLES, getRoleDefinition } from '../utils/roles';
import { LeaderAvatar, GhostAvatar } from './GhostAvatar';
import { compressImage } from '../utils/imageCompressor';
import { registerNewAccount } from '../utils/authManager';

interface RegistrationPageProps {
  onRegisterComplete: (profile: LeaderProfile) => void;
  onCancel?: () => void;
  initialRole?: UserRole;
}

export const RegistrationPage: React.FC<RegistrationPageProps> = ({
  onRegisterComplete,
  onCancel,
  initialRole = 'leader',
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const validInitialRole: UserRole = PUBLIC_REGISTRATION_ROLES.some((r) => r === initialRole)
    ? (initialRole as UserRole)
    : 'leader';

  const [formData, setFormData] = useState<{
    role: UserRole;
    name: string;
    surname: string;
    fatherName: string;
    motherName: string;
    birthLocation: string;
    birthDate: string;
    gender: GenderOption;
    address: string;
    city: CityOption;
    email: string;
    photo: string;
    nationalId: string;
    mobileWhatsapp: string;
  }>({
    role: validInitialRole,
    name: '',
    surname: '',
    fatherName: '',
    motherName: '',
    birthLocation: 'Syria',
    birthDate: '1998-05-15',
    gender: 'Male' as GenderOption,
    address: '',
    city: 'Syria' as CityOption,
    email: '',
    photo: '',
    nationalId: '',
    mobileWhatsapp: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedBase64 = await compressImage(file, 500, 500, 0.8);
        setFormData((prev) => ({ ...prev, photo: compressedBase64 }));
      } catch (err) {
        console.error('Failed to compress image:', err);
      }
    }
  };

  const handleDeletePhoto = () => {
    setFormData((prev) => ({ ...prev, photo: '' }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = isAr ? 'الاسم مطلوب' : 'Name is required';
    if (!formData.surname.trim()) newErrors.surname = isAr ? 'الكنية مطلوبة' : 'Surname is required';
    if (!formData.fatherName.trim()) newErrors.fatherName = isAr ? 'اسم الأب مطلوب' : 'Father name is required';
    if (!formData.motherName.trim()) newErrors.motherName = isAr ? 'اسم الأم مطلوب' : 'Mother name is required';
    if (!formData.birthLocation.trim()) newErrors.birthLocation = isAr ? 'مكان الولادة مطلوب' : 'Birth location is required';
    if (!formData.birthDate) newErrors.birthDate = isAr ? 'تاريخ الولادة مطلوب' : 'Birth date is required';
    if (!formData.address.trim()) newErrors.address = isAr ? 'العنوان مطلوب' : 'Address is required';
    if (!formData.email.trim()) newErrors.email = isAr ? 'البريد الإلكتروني مطلوب' : 'Email is required';
    if (!formData.nationalId.trim()) newErrors.nationalId = isAr ? 'الرقم الوطني مطلوب' : 'National ID is required';
    if (!formData.mobileWhatsapp.trim()) newErrors.mobileWhatsapp = isAr ? 'رقم الهاتف / واتساب مطلوب' : 'Mobile / Whatsapp is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const fullName = `${formData.name} ${formData.surname}`.trim();
    const newId = `lead-${Date.now()}`;

    // Auto-create registered auth account for this user
    const usernameCandidate =
      formData.email.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '_') || `user_${Date.now()}`;
    registerNewAccount({
      name: formData.name.trim(),
      surname: formData.surname.trim(),
      fullName,
      username: usernameCandidate,
      email: formData.email.trim(),
      password: 'password123',
      role: formData.role,
      city: formData.city,
      mobileWhatsapp: formData.mobileWhatsapp.trim(),
      nationalId: formData.nationalId.trim(),
      status: 'Pending Approval',
    });

    const newProfile: LeaderProfile = {
      id: newId,
      ...formData,
      fullName,
      status: 'Pending Approval',
      cohort: '2026 Leadership Cohort',
      group: 'G01',
      completionPercentage: formData.role === 'leader' ? 100 : 0,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
    };

    onRegisterComplete(newProfile);
  };

  const selectedRoleDef = getRoleDefinition(formData.role);

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-8 animate-fade-in font-['Be_Vietnam_Pro']">
      {/* Header Banner */}
      <div className="relative bg-[#073D55] text-white p-6 md:p-8 rounded-2xl border-b-4 border-[#3AA5AF] overflow-hidden mb-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 min-h-[160px]">
        {/* Background Decorative Graphic */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none hidden md:flex items-center justify-center">
          <span className="material-symbols-outlined text-[180px] text-[#3AA5AF]">person_add</span>
        </div>

        <div className="relative z-10 max-w-2xl">
          <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight font-['Cinzel'] tracking-tight">
            {isAr ? 'تسجيل حساب جديد بالبرنامج' : 'Program Account Registration'}
          </h1>
          <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-medium mt-2">
            {isAr
              ? 'أكمل تسجيل بياناتك الأساسية واختيار دورك. تتطلب كافة الحسابات والأدوار مراجعة واعتماداً إدارياً قبل التفعيل في النظام.'
              : 'Complete your initial registration and select your role. All roles and new accounts require administrator approval before becoming active in the system.'}
          </p>
        </div>

        {/* Approval Notice Badge */}
        <div className="relative z-10 bg-amber-500/20 border border-amber-400/40 text-amber-200 px-4 py-2.5 rounded-xl flex items-center gap-2.5 backdrop-blur-sm shrink-0">
          <span className="material-symbols-outlined text-amber-300 text-xl">verified_user</span>
          <div className="text-xs">
            <p className="font-bold text-white">{isAr ? 'اعتماد إداري مطلوب' : 'Admin Approval Required'}</p>
            <p className="text-[11px] text-amber-200/90">{isAr ? 'كافة الأدوار تخضع لموافقة الإدارة' : 'All roles need admin approval'}</p>
          </div>
        </div>
      </div>

      {/* Main Form Container */}
      <div className="bg-white border border-[#3AA5AF]/20 rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
        
        {/* Role Selection Section */}
        <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-xs uppercase font-extrabold tracking-wider text-[#073D55] flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-[#3AA5AF]">badge</span>
              <span>{isAr ? '* اختر نوع الحساب / الدور المطلوب:' : '* Select Account Type / Desired Role:'}</span>
            </label>
            <span
              className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border"
              style={{
                backgroundColor: selectedRoleDef.bgColor,
                color: selectedRoleDef.color,
                borderColor: selectedRoleDef.borderColor,
              }}
            >
              {isAr ? selectedRoleDef.badgeAr : selectedRoleDef.badgeEn}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {PUBLIC_REGISTRATION_ROLES.map((roleKey) => {
              const rDef = getRoleDefinition(roleKey);
              const isSelected = formData.role === roleKey;
              return (
                <div
                  key={roleKey}
                  onClick={() => setFormData((prev) => ({ ...prev, role: roleKey }))}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-3 ${
                    isSelected
                      ? 'border-[#073D55] bg-teal-50 shadow-sm ring-1 ring-[#3AA5AF]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-base shrink-0 shadow-2xs"
                    style={{ backgroundColor: rDef.bgColor, color: rDef.color }}
                  >
                    <span className="material-symbols-outlined">{rDef.icon}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#073D55] truncate">
                      {isAr ? rDef.titleAr : rDef.titleEn}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {isAr ? rDef.subtitleAr : rDef.subtitleEn}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Admin Approval Notice Banner */}
          <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-center gap-2.5 text-amber-900 text-xs mt-2">
            <span className="material-symbols-outlined text-amber-600 text-base shrink-0">info</span>
            <span>
              {isAr
                ? 'ملاحظة: كافة الأدوار المسجلة (مستخدم متدرب، مدربون ومرافقون، متطوعو المنظمة، زائر) تخضع للاعتماد والمراجعة الإدارية من قبل مدير النظام قبل التفعيل.'
                : 'Note: All selectable roles (Trainee, Trainer & Companion, Volunteer, Guest) require review and approval by an administrator before activation.'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Profile Photo & Ghost Avatar Selection Preview */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 bg-[#F4FAFC] rounded-2xl border border-[#073D55]/10">
            <div className="w-24 h-24 aspect-square rounded-2xl bg-gradient-to-br from-[#E6F4F6] to-white border-2 border-[#3AA5AF]/40 overflow-hidden shadow-xs relative group shrink-0">
              {formData.photo && formData.photo.trim() !== '' ? (
                <img
                  src={formData.photo}
                  alt="Avatar Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <GhostAvatar gender={formData.gender} className="w-full h-full" />
              )}

              {/* Hover Overlay */}
              <div className="absolute inset-0 bg-[#073D55]/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 backdrop-blur-xs">
                <label
                  title={isAr ? "تحميل صورة" : "Upload Photo"}
                  className="cursor-pointer bg-[#3AA5AF] hover:bg-[#2e8891] text-white w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-transform hover:scale-110"
                >
                  <span className="material-symbols-outlined text-base">photo_camera</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {formData.photo && formData.photo.trim() !== '' && (
                  <button
                    type="button"
                    onClick={handleDeletePhoto}
                    title={isAr ? "حذف الصورة" : "Remove Photo"}
                    className="cursor-pointer bg-red-600 hover:bg-red-700 text-white w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-transform hover:scale-110"
                  >
                    <span className="material-symbols-outlined text-base">delete</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 text-center sm:text-left rtl:sm:text-right">
              <div className="text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1">
                {isAr ? 'الصورة الشخصية (اختيارية)' : 'Profile Photo (Optional)'}
              </div>
              <p className="text-xs text-[#778C8E] mb-2.5">
                {formData.photo
                  ? (isAr ? 'تم تحميل صورة مخصصة بنجاح.' : 'Custom profile photo selected.')
                  : (isAr
                      ? `سيتم استخدام الرمز الافتراضي (${formData.gender === 'Female' ? 'أنثى' : 'ذكر'}) حتى تقوم بتحميل صورة.`
                      : `A default ${formData.gender} silhouette ghost avatar will be used until you upload a photo.`)}
              </p>
              <div className="flex items-center justify-center sm:justify-start rtl:sm:justify-start gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3AA5AF] hover:bg-[#2e8891] text-white text-xs font-bold rounded-lg shadow-xs transition-colors">
                  <span className="material-symbols-outlined text-sm">upload</span>
                  <span>{formData.photo ? (isAr ? 'تغيير الصورة' : 'Change Photo') : (isAr ? 'رفع صورة' : 'Upload Photo')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {formData.photo && (
                  <button
                    type="button"
                    onClick={handleDeletePhoto}
                    className="px-2.5 py-1.5 bg-slate-200 hover:bg-red-100 text-slate-700 hover:text-red-700 text-xs font-bold rounded-lg transition-colors"
                  >
                    {isAr ? 'إزالة' : 'Remove'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            
            {/* Name */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * {isAr ? 'الاسم الأول' : 'Name'}
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder={isAr ? 'الاسم الأول' : 'First Name'}
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.name ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.name && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.name}</p>}
            </div>

            {/* Surname */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Surname
              </label>
              <input
                type="text"
                name="surname"
                value={formData.surname}
                onChange={handleChange}
                placeholder="Last Name"
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.surname ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.surname && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.surname}</p>}
            </div>

            {/* Father Name */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Father Name
              </label>
              <input
                type="text"
                name="fatherName"
                value={formData.fatherName}
                onChange={handleChange}
                placeholder="Father's Name"
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.fatherName ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.fatherName && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.fatherName}</p>}
            </div>

            {/* Mother Name */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Mother Name
              </label>
              <input
                type="text"
                name="motherName"
                value={formData.motherName}
                onChange={handleChange}
                placeholder="Mother's Name"
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.motherName ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.motherName && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.motherName}</p>}
            </div>

            {/* Birth Location */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Birth Location
              </label>
              <input
                type="text"
                name="birthLocation"
                value={formData.birthLocation}
                onChange={handleChange}
                placeholder="City, Country"
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.birthLocation ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.birthLocation && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.birthLocation}</p>}
            </div>

            {/* Birth Date (easy calendar choose) */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Birth Date
              </label>
              <input
                type="date"
                name="birthDate"
                value={formData.birthDate}
                onChange={handleChange}
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.birthDate ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.birthDate && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.birthDate}</p>}
            </div>

            {/* Gender */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Gender
              </label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] font-bold"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            {/* Address */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Address
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Street, District"
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.address ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.address && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.address}</p>}
            </div>

            {/* City / Location */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                City / Location
              </label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="City or Region"
                className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] font-semibold"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="email@domain.com"
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.email ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.email && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.email}</p>}
            </div>

            {/* National ID number */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * National ID Number
              </label>
              <input
                type="text"
                name="nationalId"
                value={formData.nationalId}
                onChange={handleChange}
                placeholder="11-digit ID"
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs font-mono focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.nationalId ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.nationalId && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.nationalId}</p>}
            </div>

            {/* Mobile / Whatsapp */}
            <div>
              <label className="block text-xs uppercase font-bold tracking-wider text-[#073D55] mb-1">
                * Mobile / Whatsapp
              </label>
              <input
                type="tel"
                name="mobileWhatsapp"
                value={formData.mobileWhatsapp}
                onChange={handleChange}
                placeholder="+963 9xx xxx xxx"
                className={`w-full p-2.5 bg-[#F4FAFC] border rounded text-xs font-mono focus:outline-none focus:border-[#3AA5AF] text-[#073D55] ${
                  errors.mobileWhatsapp ? 'border-red-500' : 'border-[#073D55]/20'
                }`}
              />
              {errors.mobileWhatsapp && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.mobileWhatsapp}</p>}
            </div>

          </div>

          {/* Action Buttons */}
          <div className="pt-5 border-t border-[#073D55]/10 flex flex-col sm:flex-row justify-end items-center gap-4">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full sm:w-auto px-5 py-2.5 border border-[#073D55]/30 text-[#073D55] rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-[#E6F4F6]"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 bg-[#3AA5AF] text-[#073D55] rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-[#4cbcc7] transition-colors flex items-center justify-center gap-2 shadow-sm font-semibold"
            >
              <span>Submit Sign Up for Admin Approval</span>
              <span className="material-symbols-outlined text-sm">how_to_reg</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
