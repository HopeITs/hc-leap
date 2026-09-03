import React from 'react';

import { LeaderProfile, UserRole, LeadershipExperienceItem, TrainingCourse } from '../types';
import { useLanguage } from '../context/LanguageContext';

/**
 * Sections 5-9: leadership experience, personal identity, spiritual growth, team performance and strategy.
 *
 * Split out of ProfileWizard, which was 2,711 lines. The sections were grouped by
 * subject rather than moved wholesale, so each file declares only the handlers it uses
 * instead of every component taking the same thirty-member bundle.
 *
 * The `viewMode`/`currentStep` guards stay on each section: the wizard shows one section
 * at a time, or all of them at once, and that choice belongs to the parent.
 */
export interface WizardSectionsLeadershipProps {
  formData: LeaderProfile;
  viewMode: 'phased' | 'all';
  currentStep: number;
  handleAddCourse: () => void;
  handleAddLeadership: () => void;
  handleCourseChange: (id: string, field: keyof TrainingCourse, value: string) => void;
  handleGrowthMapUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleIdentityChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleLeadershipChange: (id: string,
    field: keyof LeadershipExperienceItem,
    value: string) => void;
  handleRemoveCourse: (id: string) => void;
  handleRemoveGrowthMap: () => void;
  handleRemoveLeadership: (id: string) => void;
  handleSpiritualChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleTeamPerformanceChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

export const WizardSectionsLeadership: React.FC<WizardSectionsLeadershipProps> = ({
  formData,
  viewMode,
  currentStep,
  handleAddCourse,
  handleAddLeadership,
  handleCourseChange,
  handleGrowthMapUpload,
  handleIdentityChange,
  handleLeadershipChange,
  handleRemoveCourse,
  handleRemoveGrowthMap,
  handleRemoveLeadership,
  handleSpiritualChange,
  handleTeamPerformanceChange,
}) => {
  const { language, t } = useLanguage();
  const isAr = language === 'ar';
  return (
    <>
          {(viewMode === 'all' || currentStep === 4) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">workspace_premium</span>
                {t('wizardSectionsLeadership.5TrainingAndCerts')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 5%
              </span>
            </div>

            <div className="space-y-4">
              {(formData.trainingCourses || []).map((course, idx) => (
                <div
                  key={course.id}
                  className="p-4 bg-[#F4FAFC] rounded-xl border border-[#073D55]/15 space-y-3 relative group"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-[#073D55] uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-[#3AA5AF] text-[#073D55] text-[10px] font-extrabold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      Course / Certificate
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCourse(course.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 px-2 py-1 rounded bg-red-50"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">delete</span>
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        {t('wizardSectionsLeadership.courseName')}
                      </label>
                      <input
                        type="text"
                        value={course.courseName}
                        onChange={(e) => handleCourseChange(course.id, 'courseName', e.target.value)}
                        placeholder={t('wizardSectionsLeadership.eGAgileProjectLeadership')}
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        {t('wizardSectionsLeadership.organizingEntity')}
                      </label>
                      <input
                        type="text"
                        value={course.organizer}
                        onChange={(e) => handleCourseChange(course.id, 'organizer', e.target.value)}
                        placeholder="e.g. PMI / LEAP"
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        Year & Duration
                      </label>
                      <input
                        type="text"
                        value={course.duration ? `${course.year} (${course.duration})` : course.year}
                        onChange={(e) => handleCourseChange(course.id, 'duration', e.target.value)}
                        placeholder="e.g. 2023 (60 Hours)"
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddCourse}
                className="w-full py-2.5 border-2 border-dashed border-[#3AA5AF]/40 hover:border-[#3AA5AF] hover:bg-[#E6F4F6] text-[#073D55] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">add_circle</span>
                <span>{t('wizardSectionsLeadership.addTrainingCourseCertificate')}</span>
              </button>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 6. LEADERSHIP ROLES (5%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 5) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">groups</span>
                {t('wizardSectionsLeadership.6LeadershipRoles')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 5%
              </span>
            </div>

            <div className="space-y-4">
              {(formData.leadershipExperiences || []).map((exp, idx) => (
                <div
                  key={exp.id}
                  className="p-4 bg-[#F4FAFC] rounded-xl border border-[#073D55]/15 space-y-3 relative group"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-[#073D55] uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-[#3AA5AF] text-[#073D55] text-[10px] font-extrabold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      {t('wizardSectionsLeadership.leadershipRoleRecord')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveLeadership(exp.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 px-2 py-1 rounded bg-red-50"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">delete</span>
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        {t('wizardSectionsLeadership.leadershipRolePosition')}
                      </label>
                      <input
                        type="text"
                        value={exp.title}
                        onChange={(e) => handleLeadershipChange(exp.id, 'title', e.target.value)}
                        placeholder={t('wizardSectionsLeadership.eGYouthInitiativeCoordinator')}
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        Date / Period
                      </label>
                      <input
                        type="text"
                        value={exp.date}
                        onChange={(e) => handleLeadershipChange(exp.id, 'date', e.target.value)}
                        placeholder="e.g. 2022 - Present"
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        {t('wizardSectionsLeadership.roleDescriptionImpact')}
                      </label>
                      <textarea
                        rows={2}
                        value={exp.description}
                        onChange={(e) => handleLeadershipChange(exp.id, 'description', e.target.value)}
                        placeholder={t('wizardSectionsLeadership.descriptionOfDutiesTeamSizeAnd')}
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddLeadership}
                className="w-full py-2.5 border-2 border-dashed border-[#3AA5AF]/40 hover:border-[#3AA5AF] hover:bg-[#E6F4F6] text-[#073D55] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">add_circle</span>
                <span>{t('wizardSectionsLeadership.addLeadershipRoleEntry')}</span>
              </button>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 7. PERSONAL IDENTITY (15%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 6) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">badge</span>
                {t('wizardSectionsLeadership.7PersonalIdentity')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 15%
              </span>
            </div>

            <div className="space-y-5">
              {/* Who Am I */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.whoAmIDefinitionOfMyself')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.myDefinitionOfMyselfAndThe')}
                </p>
                <textarea
                  name="whoAmI"
                  rows={3}
                  value={formData.personalIdentity?.whoAmI || formData.personalReflection?.whoAmI || ''}
                  onChange={handleIdentityChange}
                  placeholder={t('wizardSectionsLeadership.iAmAResilientAndDriven')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Current Area of Leadership */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.currentAreaOfLeadership')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.theCurrentLeadershipOrServiceRoles')}
                </p>
                <textarea
                  name="currentAreaOfLeadership"
                  rows={2}
                  value={formData.personalIdentity?.currentAreaOfLeadership || formData.personalReflection?.currentAreaOfLeadership || ''}
                  onChange={handleIdentityChange}
                  placeholder={t('wizardSectionsLeadership.eGLeadingYouthOperationsDirecting')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Leadership Evolution */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.leadershipEvolution')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.howDidIViewLeadershipPreviously')}
                </p>
                <textarea
                  name="leadershipEvolution"
                  rows={3}
                  value={formData.personalIdentity?.leadershipEvolution || formData.personalReflection?.leadershipEvolution || ''}
                  onChange={handleIdentityChange}
                  placeholder={t('wizardSectionsLeadership.previouslyIViewedLeadershipAsAuthority')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Personal Values Test & Cross-Referenced */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    {t('wizardSectionsLeadership.personalValuesTestResults')}
                  </label>
                  <textarea
                    name="personalValuesTest"
                    rows={2}
                    value={formData.personalIdentity?.personalValuesTest || formData.personalReflection?.personalValuesTest || ''}
                    onChange={handleIdentityChange}
                    placeholder="e.g. Integrity, Responsibility, Compassion, Knowledge"
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    {t('wizardSectionsLeadership.personalValuesCrossReferenced')}
                  </label>
                  <textarea
                    name="personalValuesCrossReferenced"
                    rows={2}
                    value={formData.personalIdentity?.personalValuesCrossReferenced || formData.personalReflection?.personalValuesCrossReferenced || ''}
                    onChange={handleIdentityChange}
                    placeholder={t('wizardSectionsLeadership.eGServiceAuthenticHumilityContinuous')}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>
              </div>

              {/* Distinguishing Traits */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.distinguishingLeadershipTraits')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.theLeadershipTraitsIDiscoveredDuring')}
                </p>
                <textarea
                  name="distinguishingTraits"
                  rows={2}
                  value={formData.personalIdentity?.distinguishingTraits || formData.personalReflection?.distinguishingTraits || ''}
                  onChange={handleIdentityChange}
                  placeholder={t('wizardSectionsLeadership.eGCalmUnderPressureStructured')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 8. SPIRITUAL GROWTH (15%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 7) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">auto_awesome</span>
                {t('wizardSectionsLeadership.8SpiritualGrowth')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 15%
              </span>
            </div>

            <div className="space-y-5">
              {/* Spiritual Gifts */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.spiritualGifts')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.theGiftsIBelieveGodHas')}
                </p>
                <textarea
                  name="spiritualGifts"
                  rows={3}
                  value={formData.spiritualGrowth?.spiritualGifts || ''}
                  onChange={handleSpiritualChange}
                  placeholder="e.g. Leadership, Administration, Encouragement, Wisdom..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Spiritual Mission (SHAPE) */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.spiritualMissionShapeTraining')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.theSpiritualMissionIWasAble')}
                </p>
                <textarea
                  name="spiritualMission"
                  rows={3}
                  value={formData.spiritualGrowth?.spiritualMission || ''}
                  onChange={handleSpiritualChange}
                  placeholder={t('wizardSectionsLeadership.eGToCultivateServantLeadership')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Christian Leader Studied */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.christianLeaderStudiedKeyTakeaways')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.theNameOfTheFigureI')}
                </p>
                <textarea
                  name="christianLeaderStudied"
                  rows={3}
                  value={formData.spiritualGrowth?.christianLeaderStudied || ''}
                  onChange={handleSpiritualChange}
                  placeholder={t('wizardSectionsLeadership.eGNehemiahStrategicVisionPrayerful')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Spiritual Growth Map Image Upload */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.spiritualGrowthMapImageAttachment')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.visualRoadmapIllustrationOfPersonalSpiritual')}
                </p>

                {formData.spiritualGrowth?.spiritualGrowthMapUrl ? (
                  <div className="flex items-center gap-4 p-3 bg-white rounded-lg border border-[#073D55]/15">
                    <img
                      src={formData.spiritualGrowth.spiritualGrowthMapUrl}
                      alt={t('wizardSectionsLeadership.growthMap')}
                      className="w-16 h-16 object-cover rounded-lg border"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#073D55] truncate">
                        {formData.spiritualGrowth.spiritualGrowthMapName || 'Growth_Map_Image.jpg'}
                      </p>
                      <p className="text-[10px] text-emerald-600 font-bold">{t('wizardSectionsLeadership.imageAttached')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveGrowthMap}
                      className="text-red-500 hover:text-red-700 text-xs font-bold px-2 py-1 bg-red-50 rounded"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer flex items-center justify-center gap-2 p-3 bg-white border border-dashed border-[#3AA5AF] rounded-lg text-xs font-bold text-[#073D55] hover:bg-[#E6F4F6]">
                    <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">upload</span>
                    <span>{t('wizardSectionsLeadership.uploadSpiritualGrowthMapImage')}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleGrowthMapUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 9. TEAM PERFORMANCE (15%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 8) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">diversity_3</span>
                {t('wizardSectionsLeadership.9TeamPerformance')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 15%
              </span>
            </div>

            <div className="space-y-5">
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.theInitiativeIAmWorkingOn')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.theNameOfTheInitiativeAnd')}
                </p>
                <textarea
                  name="initiativeNameAndDescription"
                  rows={3}
                  value={formData.teamPerformance?.initiativeNameAndDescription || ''}
                  onChange={handleTeamPerformanceChange}
                  placeholder={t('wizardSectionsLeadership.eGAleppoCommunityYouthRestoration')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.myRoleInThisInitiative')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.theSpecificRoleAndFunctionalDuties')}
                </p>
                <textarea
                  name="roleInInitiative"
                  rows={2}
                  value={formData.teamPerformance?.roleInInitiative || ''}
                  onChange={handleTeamPerformanceChange}
                  placeholder={t('wizardSectionsLeadership.eGInitiativeLeadOperationsDirector')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsLeadership.whatThisInitiativeAddedToMe')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsLeadership.reflectOnThePersonalGrowthTeam')}
                </p>
                <textarea
                  name="personalImpactAdded"
                  rows={3}
                  value={formData.teamPerformance?.personalImpactAdded || ''}
                  onChange={handleTeamPerformanceChange}
                  placeholder={t('wizardSectionsLeadership.eGStrengthenedMyAbilityTo')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 10. THE STRATEGIC ASPECT (15%) */}
          {/* ========================================================================= */}
    </>
  );
};
