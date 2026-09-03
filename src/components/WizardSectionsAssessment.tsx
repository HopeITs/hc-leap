import React from 'react';

import { LeaderProfile, UserRole } from '../types';
import { useLanguage } from '../context/LanguageContext';

/**
 * Sections 10-16: acquired experience, reflections, assessments, metrics and administrator notes.
 *
 * Split out of ProfileWizard, which was 2,711 lines. The sections were grouped by
 * subject rather than moved wholesale, so each file declares only the handlers it uses
 * instead of every component taking the same thirty-member bundle.
 *
 * The `viewMode`/`currentStep` guards stay on each section: the wizard shows one section
 * at a time, or all of them at once, and that choice belongs to the parent.
 */
export interface WizardSectionsAssessmentProps {
  formData: LeaderProfile;
  setFormData: React.Dispatch<React.SetStateAction<LeaderProfile>>;
  /** Whether this viewer may edit the private administrator and trainer notes. */
  canEditAdminNotes: boolean;
  canEditTrainersNotes: boolean;
  viewMode: 'phased' | 'all';
  currentStep: number;
  isUploadingPdf: boolean;
  handleAcquiredChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleEvaluationChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handlePdfUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handlePerformanceMetricsChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handlePrivateAdminNotesChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleReflectionNotesChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  handleRemovePdf: () => void;
  handleRemoveSmartGoalsPdf: () => void;
  handleSmartGoalsPdfUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleStrategicChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

export const WizardSectionsAssessment: React.FC<WizardSectionsAssessmentProps> = ({
  formData,
  setFormData,
  canEditAdminNotes,
  canEditTrainersNotes,
  viewMode,
  currentStep,
  isUploadingPdf,
  handleAcquiredChange,
  handleEvaluationChange,
  handlePdfUpload,
  handlePerformanceMetricsChange,
  handlePrivateAdminNotesChange,
  handleReflectionNotesChange,
  handleRemovePdf,
  handleRemoveSmartGoalsPdf,
  handleSmartGoalsPdfUpload,
  handleStrategicChange,
}) => {
  const { language, t } = useLanguage();
  const isAr = language === 'ar';
  return (
    <>
          {(viewMode === 'all' || currentStep === 9) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">ads_click</span>
                {t('wizardSectionsAssessment.10TheStrategicAspect')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 15%
              </span>
            </div>

            <div className="space-y-5">
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsAssessment.targetAudienceForTheSpiritualMission')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsAssessment.theSpecificGroupISeekTo')}
                </p>
                <textarea
                  name="targetAudience"
                  rows={2}
                  value={formData.strategicAspect?.targetAudience || ''}
                  onChange={handleStrategicChange}
                  placeholder={t('wizardSectionsAssessment.eGSyrianYouthYoungEngineers')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsAssessment.practicalApplication')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsAssessment.theActionableStepsIHaveTaken')}
                </p>
                <textarea
                  name="practicalApplication"
                  rows={3}
                  value={formData.strategicAspect?.practicalApplication || ''}
                  onChange={handleStrategicChange}
                  placeholder={t('wizardSectionsAssessment.1Conducted6YouthLeadershipCircles')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsAssessment.personalLeadershipVision')}
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  {t('wizardSectionsAssessment.theEnduringImpactIDesireTo')}
                </p>
                <textarea
                  name="personalLeadershipVision"
                  rows={3}
                  value={formData.strategicAspect?.personalLeadershipVision || ''}
                  onChange={handleStrategicChange}
                  placeholder={t('wizardSectionsAssessment.toFosterAGenerationOfResilient')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* SMART Goals PDF Attachment */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsAssessment.personalSmartGoalsPdfAttachment')}
                </label>

                {formData.strategicAspect?.smartGoalsPdfName ? (
                  <div className="flex items-center gap-4 p-3 bg-white rounded-lg border border-[#073D55]/15">
                    <span aria-hidden="true" className="material-symbols-outlined text-2xl text-red-500">picture_as_pdf</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#073D55] truncate">
                        {formData.strategicAspect.smartGoalsPdfName}
                      </p>
                      <p className="text-[10px] text-emerald-600 font-bold">{t('wizardSectionsAssessment.pdfAttached')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveSmartGoalsPdf}
                      className="text-red-500 hover:text-red-700 text-xs font-bold px-2 py-1 bg-red-50 rounded"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer flex items-center justify-center gap-2 p-3 bg-white border border-dashed border-[#3AA5AF] rounded-lg text-xs font-bold text-[#073D55] hover:bg-[#E6F4F6]">
                    <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">upload_file</span>
                    <span>{t('wizardSectionsAssessment.uploadPersonalSmartGoalsPdfDocument')}</span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handleSmartGoalsPdfUpload}
                      disabled={isUploadingPdf}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 11. ACQUIRED EXPERIENCES (10%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 10) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">stars</span>
                {t('wizardSectionsAssessment.11AcquiredExperiences')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 10%
              </span>
            </div>

            <div className="space-y-5">
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsAssessment.acquiredExperiencesCurrentFuturePotential')}
                </label>
                <textarea
                  name="acquiredExperiences"
                  rows={2}
                  value={formData.acquiredExperiences?.acquiredExperiences || ''}
                  onChange={handleAcquiredChange}
                  placeholder={t('wizardSectionsAssessment.coreGrowthInsightsAndPotentialLeadership')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    {t('wizardSectionsAssessment.skillsAcquiredDuringProgram')}
                  </label>
                  <textarea
                    name="acquiredSkillsDuringProgram"
                    rows={3}
                    value={formData.acquiredExperiences?.acquiredSkillsDuringProgram || ''}
                    onChange={handleAcquiredChange}
                    placeholder={t('wizardSectionsAssessment.eGStrategicDecisionMakingAdaptive')}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    {t('wizardSectionsAssessment.preExistingPersonalSkills')}
                  </label>
                  <textarea
                    name="preExistingPersonalSkills"
                    rows={3}
                    value={formData.acquiredExperiences?.preExistingPersonalSkills || ''}
                    onChange={handleAcquiredChange}
                    placeholder={t('wizardSectionsAssessment.eGEngineeringDesignQuantitativeAnalysis')}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsAssessment.personalTurningPointDuringProgram')}
                </label>
                <textarea
                  name="turningPoint"
                  rows={2}
                  value={formData.acquiredExperiences?.turningPoint || ''}
                  onChange={handleAcquiredChange}
                  placeholder={t('wizardSectionsAssessment.aDefiningBreakthroughOrMomentOf')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    {t('wizardSectionsAssessment.impactfulLeadershipSituations')}
                  </label>
                  <textarea
                    name="impactfulLeadershipSituations"
                    rows={2}
                    value={formData.acquiredExperiences?.impactfulLeadershipSituations || ''}
                    onChange={handleAcquiredChange}
                    placeholder={t('wizardSectionsAssessment.describeALeadershipChallengeWhereYou')}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    {t('wizardSectionsAssessment.favoriteMomentsInProgram')}
                  </label>
                  <textarea
                    name="bestMomentsDuringProgram"
                    rows={2}
                    value={formData.acquiredExperiences?.bestMomentsDuringProgram || ''}
                    onChange={handleAcquiredChange}
                    placeholder={t('wizardSectionsAssessment.cherishedMemoriesBondingRetreatsBreakthroughDiscussions')}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 12. PERSONAL REFLECTION (CLOSED) (5%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 11) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base">psychology</span>
                  {t('wizardSectionsAssessment.12PersonalReflectionClosed')}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[11px]">lock</span>
                  <span>{t('wizardSectionsAssessment.closedMentorsLeaderOnly')}</span>
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 5%
              </span>
            </div>

            <div className="bg-amber-50/50 p-4 md:p-5 rounded-xl border border-amber-200/80 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-sm text-amber-700">lock_open</span>
                <span>{t('wizardSectionsAssessment.confidentialPersonalReflectionSelfEvaluationNotes')}</span>
              </label>
              <p className="text-[11px] text-[#778C8E] font-medium leading-relaxed">
                {t('wizardSectionsAssessment.aPrivateClosedSpaceForThe')}
              </p>
              <textarea
                name="personalReflectionNotes"
                rows={5}
                value={formData.personalReflection?.personalReflectionNotes || ''}
                onChange={handleReflectionNotesChange}
                placeholder={t('wizardSectionsAssessment.recordYourClosedPersonalReflectionsIntrospective')}
                className="w-full p-3 bg-white border border-amber-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
              />
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 13. SELF-DISCOVERY & ASSESSMENTS */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 12) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">analytics</span>
                13. Self-Discovery & Assessments
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-300">
                {t('wizardSectionsAssessment.psychometricTools')}
              </span>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    {t('wizardSectionsAssessment.discPersonalityDescription')}
                  </label>
                  <p className="text-[11px] text-[#778C8E] font-medium">
                    {t('wizardSectionsAssessment.briefDescriptionOfTheLeaderS')}
                  </p>
                  <textarea
                    name="discPersonalityDescription"
                    rows={3}
                    value={formData.personalReflection?.discPersonalityDescription || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        personalReflection: {
                          ...prev.personalReflection,
                          discPersonalityDescription: e.target.value,
                        },
                      }))
                    }
                    placeholder={t('wizardSectionsAssessment.eGHighDWithStrong')}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    {t('wizardSectionsAssessment.discPersonalityAnalysis')}
                  </label>
                  <p className="text-[11px] text-[#778C8E] font-medium">
                    {t('wizardSectionsAssessment.personalAnalysisOfPersonalityTypeAnd')}
                  </p>
                  <textarea
                    name="discPersonalityAnalysis"
                    rows={3}
                    value={formData.personalReflection?.discPersonalityAnalysis || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        personalReflection: {
                          ...prev.personalReflection,
                          discPersonalityAnalysis: e.target.value,
                        },
                      }))
                    }
                    placeholder={t('wizardSectionsAssessment.eGMyPersonalityThrivesIn')}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>
              </div>

              {/* Crystal Test PDF Upload */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  {t('wizardSectionsAssessment.crystalPersonalityAssessmentPdfAttachment')}
                </label>

                {formData.personalReflection?.crystalTestPdfName ? (
                  <div className="flex items-center gap-4 p-3 bg-white rounded-lg border border-[#073D55]/15">
                    <span aria-hidden="true" className="material-symbols-outlined text-2xl text-red-500">picture_as_pdf</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#073D55] truncate">
                        {formData.personalReflection.crystalTestPdfName}
                      </p>
                      <p className="text-[10px] text-emerald-600 font-bold">{t('wizardSectionsAssessment.pdfAttached')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePdf}
                      className="text-red-500 hover:text-red-700 text-xs font-bold px-2 py-1 bg-red-50 rounded"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer flex items-center justify-center gap-2 p-3 bg-white border border-dashed border-[#3AA5AF] rounded-lg text-xs font-bold text-[#073D55] hover:bg-[#E6F4F6]">
                    <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">upload_file</span>
                    <span>{t('wizardSectionsAssessment.uploadCrystalPersonalityReportPdf')}</span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfUpload}
                      disabled={isUploadingPdf}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 14. ATTENDANCE & PERFORMANCE (CLOSED) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 13) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base">fact_check</span>
                  14. Attendance & Performance (closed)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-teal-100 text-teal-900 border border-teal-300 flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[11px]">lock</span>
                  <span>{t('wizardSectionsAssessment.adminProfileOwnerOnly')}</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-teal-50/40 p-5 rounded-2xl border border-teal-200/80">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm text-teal-700">percent</span>
                  <span>{t('wizardSectionsAssessment.attendanceRate')}</span>
                </label>
                <input
                  type="text"
                  name="attendanceRate"
                  value={formData.performanceMetrics?.attendanceRate || ''}
                  onChange={handlePerformanceMetricsChange}
                  placeholder="e.g. 98%"
                  className="w-full p-3 bg-white border border-teal-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm text-teal-700">event_available</span>
                  <span>{t('wizardSectionsAssessment.annualLeaves')}</span>
                </label>
                <input
                  type="text"
                  name="annualLeaves"
                  value={formData.performanceMetrics?.annualLeaves || ''}
                  onChange={handlePerformanceMetricsChange}
                  placeholder="e.g. 3 days"
                  className="w-full p-3 bg-white border border-teal-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm text-teal-700">star</span>
                  <span>{t('wizardSectionsAssessment.taskGradesMilestoneEvaluations')}</span>
                </label>
                <textarea
                  name="taskGrades"
                  rows={2}
                  value={formData.performanceMetrics?.taskGrades || ''}
                  onChange={handlePerformanceMetricsChange}
                  placeholder={t('wizardSectionsAssessment.eGA96AverageOutstanding')}
                  className="w-full p-3 bg-white border border-teal-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 15. PERSONAL LEADERSHIP EVALUATION (CLOSED) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 14) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base">verified_user</span>
                  {t('wizardSectionsAssessment.15PersonalLeadershipEvaluationClosed')}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[11px]">lock</span>
                  <span>{t('wizardSectionsAssessment.privateSection')}</span>
                </span>
              </div>
            </div>

            <div className="space-y-5">
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm text-emerald-600">thumb_up</span>
                  <span>{t('wizardSectionsAssessment.keyStrengths')}</span>
                </label>
                <textarea
                  name="strengths"
                  rows={3}
                  value={formData.personalLeadershipEvaluation?.strengths || ''}
                  onChange={handleEvaluationChange}
                  placeholder={t('wizardSectionsAssessment.describeKeyStrengthsThatAssistIn')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm text-amber-600">trending_up</span>
                  <span>{t('wizardSectionsAssessment.areasForImprovement')}</span>
                </label>
                <textarea
                  name="areasForImprovement"
                  rows={3}
                  value={formData.personalLeadershipEvaluation?.areasForImprovement || ''}
                  onChange={handleEvaluationChange}
                  placeholder={t('wizardSectionsAssessment.aspectsThatNeedDevelopmentHabitsBeing')}
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm text-amber-700">admin_panel_settings</span>
                    <span>{t('wizardSectionsAssessment.administrationRecommendationsForDevelopment')}</span>
                  </label>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200/80 text-amber-900 border border-amber-300">
                    {t('wizardSectionsAssessment.adminProvided')}
                  </span>
                </div>
                <textarea
                  name="adminRecommendations"
                  rows={3}
                  value={formData.personalLeadershipEvaluation?.adminRecommendations || ''}
                  onChange={handleEvaluationChange}
                  placeholder={t('wizardSectionsAssessment.recommendationsProvidedByAdministrationForGrowth')}
                  className="w-full p-3 bg-white border border-amber-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 16. PRIVATE ADMIN NOTES (CLOSED) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 15) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base">lock_person</span>
                  {t('wizardSectionsAssessment.16PrivateAdminNotesClosed')}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-slate-800 text-amber-400 border border-slate-700 flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[11px]">visibility_off</span>
                  <span>{t('wizardSectionsAssessment.managementTrainersOnly')}</span>
                </span>
              </div>
            </div>

            <div className="bg-slate-50/95 rounded-2xl border border-slate-300 p-5 md:p-6 space-y-5">
              {/* Admin Notes & Evaluation Results */}
              <div className="bg-purple-50/80 p-4 rounded-xl border border-purple-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-purple-950 flex items-center gap-1.5">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm text-purple-700">admin_panel_settings</span>
                    <span>{t('wizardSectionsAssessment.adminNotesEvaluationResultsManagementOnly')}</span>
                  </label>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-200 text-purple-900 border border-purple-300">
                    {canEditAdminNotes ? 'Management Access' : 'View Restricted'}
                  </span>
                </div>
                {canEditAdminNotes ? (
                  <textarea
                    name="adminNotesAndEvaluation"
                    rows={4}
                    value={formData.privateAdminNotes?.adminNotesAndEvaluation || ''}
                    onChange={handlePrivateAdminNotesChange}
                    placeholder={t('wizardSectionsAssessment.officialAdministrationEvaluationNotesAndScores')}
                    className="w-full p-3 bg-white border border-purple-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-purple-600 mt-1"
                  />
                ) : (
                  <div className="p-3 bg-white/70 border border-purple-200 rounded-lg text-xs text-purple-900 font-medium italic flex items-center gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm text-purple-500">lock</span>
                    <span>{t('wizardSectionsAssessment.adminEvaluationNotesAreReservedFor')}</span>
                  </div>
                )}
              </div>

              {/* Trainers' Notes */}
              <div className="bg-blue-50/80 p-4 rounded-xl border border-blue-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-blue-950 flex items-center gap-1.5">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm text-blue-700">clinical_notes</span>
                    <span>Trainers' Notes (Management & Trainers)</span>
                  </label>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-200 text-blue-900 border border-blue-300">
                    {canEditTrainersNotes ? 'Authorized' : 'View Restricted'}
                  </span>
                </div>
                {canEditTrainersNotes ? (
                  <textarea
                    name="trainersNotes"
                    rows={4}
                    value={formData.privateAdminNotes?.trainersNotes || ''}
                    onChange={handlePrivateAdminNotesChange}
                    placeholder={t('wizardSectionsAssessment.trainerObservationsProgressNotesAndCoaching')}
                    className="w-full p-3 bg-white border border-blue-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-blue-600 mt-1"
                  />
                ) : (
                  <div className="p-3 bg-white/70 border border-blue-200 rounded-lg text-xs text-blue-900 font-medium italic flex items-center gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm text-blue-500">lock</span>
                    <span>{t('wizardSectionsAssessment.trainerObservationsAreAccessibleToAppointed')}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          )}

    </>
  );
};
