import React from 'react';

import { LeaderProfile, UserRole, WorkExperience } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { GhostAvatar } from './GhostAvatar';

/**
 * Sections 1-4: personal credentials, leadership philosophy, education and work.
 *
 * Split out of ProfileWizard, which was 2,711 lines. The sections were grouped by
 * subject rather than moved wholesale, so each file declares only the handlers it uses
 * instead of every component taking the same thirty-member bundle.
 *
 * The `viewMode`/`currentStep` guards stay on each section: the wizard shows one section
 * at a time, or all of them at once, and that choice belongs to the parent.
 */
export interface WizardSectionsIdentityProps {
  formData: LeaderProfile;
  viewMode: 'phased' | 'all';
  currentStep: number;
  profile: LeaderProfile;
  handleAddWork: () => void;
  handleDeletePhoto: () => void;
  handleEducationChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  handlePhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleRemoveWork: (id: string) => void;
  handleWorkChange: (id: string, field: keyof WorkExperience, value: string) => void;
}

export const WizardSectionsIdentity: React.FC<WizardSectionsIdentityProps> = ({
  formData,
  viewMode,
  currentStep,
  profile,
  handleAddWork,
  handleDeletePhoto,
  handleEducationChange,
  handleInputChange,
  handlePhotoUpload,
  handleRemoveWork,
  handleWorkChange,
}) => {
  const { t } = useLanguage();
  return (
    <>
          {(viewMode === 'all' || currentStep === 0) && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">account_circle</span>
                {t('wizardSectionsIdentity.1PersonalCredentials')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 1%
              </span>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-start mb-6">
              {/* Profile Photo & Male/Female Ghost Avatar */}
              <div className="shrink-0">
                <div className="w-32 h-32 md:w-36 md:h-36 aspect-square rounded-2xl bg-gradient-to-br from-[#E6F4F6] to-white border-2 border-[#3AA5AF]/40 overflow-hidden shadow-sm relative group">
                  {formData.photo && formData.photo.trim() !== '' ? (
                    <img
                      src={formData.photo}
                      alt={t('wizardSectionsIdentity.leaderProfile')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <GhostAvatar gender={formData.gender} className="w-full h-full" />
                  )}

                  {/* Hover Actions Bar */}
                  <div className="absolute inset-0 bg-[#073D55]/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-xs">
                    <label
                      title={t('wizardSectionsIdentity.uploadPhoto')}
                      className="cursor-pointer bg-[#3AA5AF] hover:bg-[#2e8891] text-white w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110 border-2 border-white"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-lg font-bold">photo_camera</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {formData.photo && formData.photo.trim() !== '' && (
                      <button aria-label={t('wizardSectionsIdentity.deletePhotoRevertToGhostAvatar')}
                        type="button"
                        onClick={handleDeletePhoto}
                        title={t('wizardSectionsIdentity.deletePhotoRevertToGhostAvatar')}
                        className="cursor-pointer bg-red-600 hover:bg-red-700 text-white w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110 border-2 border-white"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-lg">delete</span>
                      </button>
                    )}
                  </div>

                  {/* Non-hover indicator buttons */}
                  <div className="absolute bottom-2 right-2 flex items-center gap-1 group-hover:hidden">
                    <label
                      title={t('wizardSectionsIdentity.uploadPhoto')}
                      className="cursor-pointer bg-[#3AA5AF] text-[#073D55] w-7 h-7 rounded-full flex items-center justify-center shadow-md border border-white"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-sm font-bold">
                        {formData.photo ? 'edit' : 'add_a_photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {formData.photo && formData.photo.trim() !== '' && (
                      <button aria-label={t('wizardSectionsIdentity.removePhoto')}
                        type="button"
                        onClick={handleDeletePhoto}
                        title={t('wizardSectionsIdentity.removePhoto')}
                        className="cursor-pointer bg-red-500 text-white w-7 h-7 rounded-full flex items-center justify-center shadow-md border border-white"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-xs">delete</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-1.5 text-center">
                  <span className="text-[10px] font-semibold text-[#778C8E]">
                    {formData.photo && formData.photo.trim() !== ''
                      ? (t('wizardSectionsIdentity.customPhotoUploaded'))
                      : (t('wizardSectionsIdentity.defaultGendermaleGhost', { genderFemaleأنثىذكر: formData.gender === 'Female' ? 'أنثى' : 'ذكر', gender: formData.gender || 'Male' }))}
                  </span>
                </div>
              </div>

              {/* Names & Gender */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                    {t('wizardSectionsIdentity.nameFirstName')}
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Elias"
                    className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                    {t('wizardSectionsIdentity.surnameLastName')}
                  </label>
                  <input
                    type="text"
                    name="surname"
                    required
                    value={formData.surname}
                    onChange={handleInputChange}
                    placeholder="e.g. Haddad"
                    className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                    {t('wizardSectionsIdentity.fatherName')}
                  </label>
                  <input
                    type="text"
                    name="fatherName"
                    required
                    value={formData.fatherName}
                    onChange={handleInputChange}
                    placeholder="e.g. George"
                    className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                    {t('wizardSectionsIdentity.motherName')}
                  </label>
                  <input
                    type="text"
                    name="motherName"
                    required
                    value={formData.motherName}
                    onChange={handleInputChange}
                    placeholder="e.g. Maryam"
                    className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label htmlFor="wizard-gender" className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                    * Gender
                  </label>
                  <select
                    id="wizard-gender"
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold uppercase tracking-wider focus:outline-none focus:border-[#3AA5AF]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                    {t('wizardSectionsIdentity.nationalId')}
                  </label>
                  <input
                    type="text"
                    name="nationalId"
                    value={formData.nationalId}
                    onChange={handleInputChange}
                    placeholder="e.g. 0102030405"
                    className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>
              </div>
            </div>

            {/* Birth, Contact & Location Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#073D55]/10">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  {t('wizardSectionsIdentity.birthLocation')}
                </label>
                <input
                  type="text"
                  name="birthLocation"
                  value={formData.birthLocation}
                  onChange={handleInputChange}
                  placeholder="e.g. Aleppo, Syria"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label htmlFor="wizard-birth-date" className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  {t('wizardSectionsIdentity.birthDate')}
                </label>
                <input
                  id="wizard-birth-date"
                  type="date"
                  name="birthDate"
                  value={formData.birthDate}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label htmlFor="wizard-city" className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  * City
                </label>
                <select
                  id="wizard-city"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold uppercase tracking-wider focus:outline-none focus:border-[#3AA5AF]"
                >
                  <option value="Aleppo">Aleppo</option>
                  <option value="Damascus">Damascus</option>
                  <option value="Homs">Homs</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  {t('wizardSectionsIdentity.emailAddress')}
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  readOnly
                  title={t('wizardSectionsIdentity.accountEmailIsManagedSeparatelyFrom')}
                  onChange={handleInputChange}
                  placeholder="e.g. elias.haddad@example.com"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  * Mobile / WhatsApp
                </label>
                <input
                  type="tel"
                  name="mobileWhatsapp"
                  value={formData.mobileWhatsapp}
                  onChange={handleInputChange}
                  placeholder="e.g. +963 944 123 456"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  {t('wizardSectionsIdentity.residentialAddress')}
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder={t('wizardSectionsIdentity.eGAlAziziyahDistrict')}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 2. PHILOSOPHY & MODEL (4%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 1) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">format_quote</span>
                2. Philosophy & Model
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 4%
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1">
                  {t('wizardSectionsIdentity.guidingLeadershipQuoteOrVerse')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium mb-2">
                  {t('wizardSectionsIdentity.aVerseOrQuoteThatGuides')}
                </p>
                <textarea
                  name="leadershipQuote"
                  rows={4}
                  value={formData.leadershipQuote || ''}
                  onChange={handleInputChange}
                  placeholder={t('wizardSectionsIdentity.eGTheGreatestAmongYou')}
                  className="w-full p-3 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1">
                  {t('wizardSectionsIdentity.leadershipRoleModel')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium mb-2">
                  {t('wizardSectionsIdentity.aLeadershipRoleModelYouLook')}
                </p>
                <textarea
                  name="leadershipRoleModel"
                  rows={4}
                  value={formData.leadershipRoleModel || ''}
                  onChange={handleInputChange}
                  placeholder={t('wizardSectionsIdentity.eGDrPaulBrandNehemiah')}
                  className="w-full p-3 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 3. EDUCATION (5%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 2) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">school</span>
                3. Education
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 5%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="wizard-academic-qualification" className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  {t('wizardSectionsIdentity.academicQualificationDegree')}
                </label>
                <select
                  id="wizard-academic-qualification"
                  name="academicQualification"
                  value={formData.education?.academicQualification || "Bachelor's Degree"}
                  onChange={handleEducationChange}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:outline-none focus:border-[#3AA5AF]"
                >
                  <option value="High School Diploma">{t('wizardSectionsIdentity.highSchoolDiploma')}</option>
                  <option value="Associate Degree / Diploma">{t('wizardSectionsIdentity.associateDegreeDiploma')}</option>
                  <option value="Bachelor's Degree">Bachelor's Degree</option>
                  <option value="Master's Degree">Master's Degree</option>
                  <option value="PhD / Doctorate">PhD / Doctorate</option>
                  <option value="Professional Certification">{t('wizardSectionsIdentity.professionalCertification')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  {t('wizardSectionsIdentity.fieldOfStudyMajor')}
                </label>
                <input
                  type="text"
                  name="fieldOfStudy"
                  value={formData.education?.fieldOfStudy || ''}
                  onChange={handleEducationChange}
                  placeholder={t('wizardSectionsIdentity.eGCivilEngineering')}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  {t('wizardSectionsIdentity.academicYearUniversity')}
                </label>
                <input
                  type="text"
                  name="academicYear"
                  value={formData.education?.academicYear || ''}
                  onChange={handleEducationChange}
                  placeholder={t('wizardSectionsIdentity.eG2022AleppoUniversity')}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 4. WORK EXPERIENCE (5%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 3) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">work</span>
                {t('wizardSectionsIdentity.4WorkExperience')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 5%
              </span>
            </div>

            <div className="space-y-4">
              {(formData.workExperiences || []).map((work, idx) => (
                <div
                  key={work.id}
                  className="p-4 bg-[#F4FAFC] rounded-xl border border-[#073D55]/15 space-y-3 relative group"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-[#073D55] uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-[#3AA5AF] text-[#073D55] text-[10px] font-extrabold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      {t('wizardSectionsIdentity.workExperienceRecord')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveWork(work.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 px-2 py-1 rounded bg-red-50"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">delete</span>
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        {t('wizardSectionsIdentity.jobTitle')}
                      </label>
                      <input
                        type="text"
                        value={work.jobTitle}
                        onChange={(e) => handleWorkChange(work.id, 'jobTitle', e.target.value)}
                        placeholder={t('wizardSectionsIdentity.eGSeniorProjectManager')}
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        Workplace / Organization
                      </label>
                      <input
                        type="text"
                        value={work.workplace}
                        onChange={(e) => handleWorkChange(work.id, 'workplace', e.target.value)}
                        placeholder={t('wizardSectionsIdentity.eGAleppoReliefDevelopment')}
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        {t('wizardSectionsIdentity.startDatePeriod')}
                      </label>
                      <input
                        type="text"
                        value={work.startDate}
                        onChange={(e) => handleWorkChange(work.id, 'startDate', e.target.value)}
                        placeholder="e.g. 2021 - Present"
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        {t('wizardSectionsIdentity.jobDescription')}
                      </label>
                      <textarea
                        rows={2}
                        value={work.jobDescription}
                        onChange={(e) => handleWorkChange(work.id, 'jobDescription', e.target.value)}
                        placeholder={t('wizardSectionsIdentity.keyResponsibilitiesAndDailyAccomplishments')}
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddWork}
                className="w-full py-2.5 border-2 border-dashed border-[#3AA5AF]/40 hover:border-[#3AA5AF] hover:bg-[#E6F4F6] text-[#073D55] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">add_circle</span>
                <span>{t('wizardSectionsIdentity.addWorkExperienceEntry')}</span>
              </button>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 5. TRAINING AND CERTS (5%) */}
          {/* ========================================================================= */}
    </>
  );
};
