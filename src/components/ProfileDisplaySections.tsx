import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { LeaderProfile } from '../types';

interface SectionProps {
  profile: LeaderProfile;
}

// 1. Personal Credentials (1%)
export const CredentialsDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  const name = profile.name || profile.fullName?.split(' ')[0] || '';
  const surname = profile.surname || profile.fullName?.split(' ').slice(1).join(' ') || '';
  const fullName = profile.fullName || `${name} ${surname}`.trim();

  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">account_circle</span>
          <span>{t('profileDisplaySections.1PersonalCredentials')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 1%
        </span>
      </div>

      <div className="bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-[#073D55]">
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">{t('profileDisplaySections.fullName')}</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">{fullName || 'Not specified'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Father's Name</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">{profile.fatherName || 'Not specified'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Mother's Name</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">{profile.motherName || 'Not specified'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Gender</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">{profile.gender || 'Not specified'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">{t('profileDisplaySections.birthDate')}</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5 font-mono">{profile.birthDate || 'Not specified'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">{t('profileDisplaySections.birthLocationCity')}</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">
            {profile.birthLocation ? `${profile.birthLocation} (${profile.city || ''})` : (profile.city || 'Not specified')}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">{t('profileDisplaySections.nationalId')}</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5 font-mono">{profile.nationalId || 'Not specified'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Address</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">{profile.address || 'Not specified'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Email & Mobile</span>
          <span className="text-xs font-bold text-[#073D55] block mt-0.5 truncate">{profile.email || 'N/A'}</span>
          <span className="text-xs font-mono text-[#3AA5AF] block">{profile.mobileWhatsapp || 'N/A'}</span>
        </div>
      </div>
    </div>
  );
};

// 2. Philosophy & Model (4%)
export const PhilosophyDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">format_quote</span>
          <span>{t('profileDisplaySections.2LeadershipPhilosophyRoleModel')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 4%
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-gradient-to-br from-[#073D55] to-[#052B3C] text-white rounded-xl space-y-2 relative overflow-hidden shadow-sm">
          <span aria-hidden="true" className="material-symbols-outlined text-4xl text-[#3AA5AF]/30 absolute right-3 bottom-2 pointer-events-none">
            format_quote
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#3AA5AF] block">
            {t('profileDisplaySections.guidingVerseLeadershipQuote')}
          </span>
          <p className="text-xs font-serif text-[#C0C0C0] leading-relaxed relative z-10">
            "{profile.leadershipQuote || 'The best of leaders are those who serve others with humility.'}"
          </p>
        </div>

        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-2 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#778C8E] block">
              {t('profileDisplaySections.leadershipRoleModel')}
            </span>
            <p className="text-sm font-bold text-[#073D55] mt-1 flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">stars</span>
              <span>{profile.leadershipRoleModel || 'Not specified'}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// 3. Education (5%)
export const EducationDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">school</span>
          <span>{t('profileDisplaySections.3EducationalBackground')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 5%
        </span>
      </div>

      <div className="bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-[#073D55]">
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">{t('profileDisplaySections.academicQualificationDegree')}</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">
            {profile.education?.academicQualification || 'Not specified'}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">{t('profileDisplaySections.fieldOfStudyMajor')}</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">
            {profile.education?.fieldOfStudy || 'Not specified'}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">{t('profileDisplaySections.academicYearStatus')}</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">
            {profile.education?.academicYear || 'Not specified'}
          </span>
        </div>
      </div>
    </div>
  );
};

// 4. Work Experience (5%)
export const WorkDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">work</span>
          <span>{t('profileDisplaySections.4CurrentJobWorkExperience')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 5%
        </span>
      </div>

      {(!profile.workExperiences || profile.workExperiences.length === 0) ? (
        <p className="text-xs text-[#778C8E] bg-[#F4FAFC] p-4 rounded-xl text-center border border-dashed border-[#073D55]/15">
          {t('profileDisplaySections.noWorkExperienceListed')}
        </p>
      ) : (
        <div className="space-y-3">
          {profile.workExperiences.map((w) => (
            <div key={w.id} className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-[#073D55]">{w.jobTitle || 'Job Position'}</h3>
                <span className="px-2.5 py-0.5 bg-[#073D55]/10 text-[#073D55] text-[10px] font-bold rounded-md font-mono">
                  {w.startDate || 'Period N/A'}
                </span>
              </div>
              {w.workplace && (
                <p className="text-xs font-semibold text-[#3AA5AF] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">apartment</span>
                  <span>{w.workplace}</span>
                </p>
              )}
              {w.jobDescription && (
                <p className="text-xs text-[#778C8E] pt-1 leading-relaxed">{w.jobDescription}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 5. Training and Certs (5%)
export const TrainingDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">workspace_premium</span>
          <span>{t('profileDisplaySections.5TrainingCoursesCertifications')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 5%
        </span>
      </div>

      {(!profile.trainingCourses || profile.trainingCourses.length === 0) ? (
        <p className="text-xs text-[#778C8E] bg-[#F4FAFC] p-4 rounded-xl text-center border border-dashed border-[#073D55]/15">
          {t('profileDisplaySections.noTrainingCoursesListed')}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {profile.trainingCourses.map((c) => (
            <div key={c.id} className="p-3.5 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-xs text-[#073D55] leading-snug">{c.courseName || 'Course'}</h3>
                <span className="text-[10px] font-bold text-[#3AA5AF] bg-white px-2 py-0.5 rounded border border-[#3AA5AF]/30 shrink-0">
                  {c.year || 'N/A'}
                </span>
              </div>
              {c.organizer && (
                <p className="text-[11px] text-[#778C8E] font-medium flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">verified_user</span>
                  <span>{c.organizer}</span>
                </p>
              )}
              {c.duration && (
                <p className="text-[10px] text-[#073D55] font-mono font-bold pt-0.5">
                  Duration: {c.duration}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 6. Leadership Roles (5%)
export const LeadershipRolesDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">groups</span>
          <span>{t('profileDisplaySections.6LeadershipExperienceRoles')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 5%
        </span>
      </div>

      {(!profile.leadershipExperiences || profile.leadershipExperiences.length === 0) ? (
        <p className="text-xs text-[#778C8E] bg-[#F4FAFC] p-4 rounded-xl text-center border border-dashed border-[#073D55]/15">
          {t('profileDisplaySections.noLeadershipRolesListed')}
        </p>
      ) : (
        <div className="space-y-3">
          {profile.leadershipExperiences.map((l) => (
            <div key={l.id} className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-[#073D55]">{l.title || 'Leadership Role'}</h3>
                <span className="px-2.5 py-0.5 bg-[#3AA5AF]/20 text-[#073D55] text-[10px] font-bold rounded-md font-mono">
                  {l.date || 'Date N/A'}
                </span>
              </div>
              {l.description && (
                <p className="text-xs text-[#778C8E] pt-1 leading-relaxed">{l.description}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 7. Personal Identity (15%)
export const PersonalIdentityDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  const identity = profile.personalIdentity || profile.personalReflection || {};

  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">badge</span>
          <span>{t('profileDisplaySections.7PersonalIdentity')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 15%
        </span>
      </div>

      <div className="space-y-4">
        {/* Who am I? */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">person_pin</span>
            <span>{t('profileDisplaySections.whoAmI')}</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.myDefinitionOfMyselfAndThe')}
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {identity.whoAmI || 'Not specified.'}
          </p>
        </div>

        {/* Current Area of Leadership or Service */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">volunteer_activism</span>
            <span>{t('profileDisplaySections.currentAreaOfLeadershipOrService')}</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theCurrentLeadershipOrServiceRoles')}
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {identity.currentAreaOfLeadership || 'Not specified.'}
          </p>
        </div>

        {/* Evolution of my concept of leadership */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">trending_up</span>
            <span>{t('profileDisplaySections.evolutionOfMyConceptOfLeadership')}</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.howDidIViewLeadershipPreviously')}
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {identity.leadershipEvolution || 'Not specified.'}
          </p>
        </div>

        {/* My Personal Values */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">favorite</span>
            <span>{t('profileDisplaySections.myPersonalValues')}</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3 bg-white border border-[#073D55]/10 rounded-lg">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
                {t('profileDisplaySections.accordingToTestResults')}
              </span>
              <p className="text-xs font-semibold text-[#073D55] mt-1">
                {identity.personalValuesTest || 'Not specified.'}
              </p>
            </div>

            <div className="p-3 bg-white border border-[#073D55]/10 rounded-lg">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
                {t('profileDisplaySections.afterCrossReferencingWithTestResults')}
              </span>
              <p className="text-xs font-semibold text-[#073D55] mt-1">
                {identity.personalValuesCrossReferenced || 'Not specified.'}
              </p>
            </div>
          </div>
        </div>

        {/* My distinguishing leadership traits */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">verified</span>
            <span>{t('profileDisplaySections.myDistinguishingLeadershipTraits')}</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theLeadershipTraitsIDiscoveredDuring')}
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {identity.distinguishingTraits || 'Not specified.'}
          </p>
        </div>
      </div>
    </div>
  );
};

// 8. Spiritual Growth (15%)
export const SpiritualGrowthDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">auto_awesome</span>
          <span>{t('profileDisplaySections.8SpiritualGrowthFormation')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 15%
        </span>
      </div>

      <div className="space-y-4">
        {/* Spiritual Gifts */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">redeem</span>
            <span>{t('profileDisplaySections.spiritualGifts')}</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theGiftsIBelieveGodHas')}
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {profile.spiritualGrowth?.spiritualGifts || 'Not specified.'}
          </p>
        </div>

        {/* My Spiritual Mission */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">explore</span>
            <span>{t('profileDisplaySections.mySpiritualMission')}</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theSpiritualMissionIWasAble')}
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {profile.spiritualGrowth?.spiritualMission || 'Not specified.'}
          </p>
        </div>

        {/* The Christian Leader I Studied */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">auto_stories</span>
            <span>{t('profileDisplaySections.theChristianLeaderIStudied')}</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theNameOfTheFigureI')}
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {profile.spiritualGrowth?.christianLeaderStudied || 'Not specified.'}
          </p>
        </div>

        {/* Spiritual Growth Map Card */}
        <div className="p-4 bg-[#E6F4F6] border border-[#3AA5AF]/40 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">map</span>
                <span>{t('profileDisplaySections.spiritualGrowthMap')}</span>
              </h3>
              <p className="text-[10px] text-[#778C8E] font-medium mt-0.5">
                {t('profileDisplaySections.visualIllustrationOfStepsOfGrowth')}
              </p>
            </div>
            {profile.spiritualGrowth?.spiritualGrowthMapUrl && (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-300 flex items-center gap-1 shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-xs">check_circle</span>
                {t('profileDisplaySections.growthMapOnFile')}
              </span>
            )}
          </div>

          {profile.spiritualGrowth?.spiritualGrowthMapUrl ? (
            <div className="bg-white p-3 rounded-lg border border-[#3AA5AF]/30 space-y-3">
              <div className="relative rounded-lg overflow-hidden border border-[#073D55]/10 bg-[#F4FAFC] flex justify-center items-center">
                <img
                  src={profile.spiritualGrowth.spiritualGrowthMapUrl}
                  alt={t('profileDisplaySections.spiritualGrowthMap')}
                  className="max-h-80 w-auto object-contain rounded-md"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-bold text-[#073D55] truncate">
                  {profile.spiritualGrowth.spiritualGrowthMapName || 'Spiritual_Growth_Map.jpg'}
                </span>
                <a
                  href={profile.spiritualGrowth.spiritualGrowthMapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 bg-[#3AA5AF] text-[#073D55] rounded text-xs font-bold uppercase tracking-wider hover:bg-[#4cbcc7] transition-colors flex items-center gap-1 shrink-0 shadow-xs"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-xs">open_in_new</span>
                  <span>{t('profileDisplaySections.expandImage')}</span>
                </a>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#778C8E]">{t('profileDisplaySections.noSpiritualGrowthMapUploaded')}</p>
          )}
        </div>
      </div>
    </div>
  );
};

// 9. Team Performance (15%)
export const TeamPerformanceDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">diversity_3</span>
          <span>{t('profileDisplaySections.9TeamPerformanceCollaboration')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 15%
        </span>
      </div>

      <div className="space-y-5 text-xs text-[#073D55]">
        {/* The Initiative I am Working On */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">rocket_launch</span>
            <span>{t('profileDisplaySections.theInitiativeIAmWorkingOn')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theNameOfTheInitiativeI')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.teamPerformance?.initiativeNameAndDescription || 'Not specified yet.'}
          </p>
        </div>

        {/* My Role in this Initiative */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">assignment_ind</span>
            <span>{t('profileDisplaySections.myRoleInThisInitiative')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theRoleIPlayInThis')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.teamPerformance?.roleInInitiative || 'Not specified yet.'}
          </p>
        </div>

        {/* What this Initiative Added to Me Personally */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">favorite</span>
            <span>{t('profileDisplaySections.whatThisInitiativeAddedToMe')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.writeAboutTheImpactThisInitiative')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.teamPerformance?.personalImpactAdded || 'Not specified yet.'}
          </p>
        </div>
      </div>
    </div>
  );
};

// 10. The Strategic Aspect (15%)
export const StrategicAspectDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">ads_click</span>
          <span>{t('profileDisplaySections.10TheStrategicAspect')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 15%
        </span>
      </div>

      <div className="space-y-5 text-xs text-[#073D55]">
        {/* Target Audience */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">groups_3</span>
            <span>{t('profileDisplaySections.targetAudienceForTheSpiritualMission')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theGroupISeekToServe')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.strategicAspect?.targetAudience || 'Not specified yet.'}
          </p>
        </div>

        {/* Practical Application */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">checklist</span>
            <span>{t('profileDisplaySections.practicalApplication')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theStepsIHaveTakenTo')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.strategicAspect?.practicalApplication || 'Not specified yet.'}
          </p>
        </div>

        {/* Personal Leadership Vision */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">visibility</span>
            <span>{t('profileDisplaySections.personalLeadershipVision')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.theImpactIDesireToAchieve')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.strategicAspect?.personalLeadershipVision || 'Not specified yet.'}
          </p>
        </div>

        {/* Personal SMART Goals PDF Card */}
        <div className="p-4 bg-[#E6F4F6] border border-[#3AA5AF]/40 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">picture_as_pdf</span>
                <span>{t('profileDisplaySections.personalSmartGoals')}</span>
              </h3>
              <p className="text-[11px] text-[#778C8E] font-medium mt-0.5">
                {t('profileDisplaySections.goalsDocumentInPdfFormat')}
              </p>
            </div>
            {profile.strategicAspect?.smartGoalsPdfName && (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-300 flex items-center gap-1 shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-xs">check_circle</span>
                {t('profileDisplaySections.smartGoalsPdfOnFile')}
              </span>
            )}
          </div>

          {profile.strategicAspect?.smartGoalsPdfName ? (
            <div className="bg-white p-3 rounded-lg border border-[#3AA5AF]/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-hidden">
                <span aria-hidden="true" className="material-symbols-outlined text-rose-600 text-xl shrink-0">picture_as_pdf</span>
                <div className="truncate">
                  <p className="text-xs font-bold text-[#073D55] truncate">
                    {profile.strategicAspect.smartGoalsPdfName}
                  </p>
                  <p className="text-[10px] text-[#778C8E]">{t('profileDisplaySections.personalSmartGoalsDocumentPdf')}</p>
                </div>
              </div>

              {profile.strategicAspect.smartGoalsPdfUrl ? (
                <a
                  href={profile.strategicAspect.smartGoalsPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 bg-[#3AA5AF] text-[#073D55] rounded text-xs font-bold uppercase tracking-wider hover:bg-[#4cbcc7] transition-colors flex items-center gap-1 shrink-0 shadow-xs"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-xs">visibility</span>
                  <span>{t('profileDisplaySections.viewPdf')}</span>
                </a>
              ) : (
                <span className="text-[11px] text-[#778C8E] font-medium">{t('profileDisplaySections.pdfFileAttached')}</span>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#778C8E]">{t('profileDisplaySections.noPersonalSmartGoalsPdfDocument')}</p>
          )}
        </div>
      </div>
    </div>
  );
};

// 11. Acquired Experiences (10%)
export const AcquiredExperiencesDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">stars</span>
          <span>{t('profileDisplaySections.11AcquiredExperiences')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 10%
        </span>
      </div>

      <div className="space-y-5 text-xs text-[#073D55]">
        {/* Acquired Experiences */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">trending_up</span>
            <span>{t('profileDisplaySections.acquiredExperiences')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.focusesOnCurrentAndFuturePotential')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.acquiredExperiences?.acquiredExperiences || 'Not specified yet.'}
          </p>
        </div>

        {/* Acquired Skills */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5 border-b border-[#073D55]/10 pb-2">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">psychology</span>
            <span>{t('profileDisplaySections.acquiredSkills')}</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-3 rounded-lg border border-[#073D55]/10 space-y-1">
              <span className="text-[11px] font-bold text-[#073D55] uppercase tracking-wider block">
                {t('profileDisplaySections.skillsAcquiredDuringTheProgram')}
              </span>
              <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
                {profile.acquiredExperiences?.acquiredSkillsDuringProgram || 'Not specified yet.'}
              </p>
            </div>

            <div className="bg-white p-3 rounded-lg border border-[#073D55]/10 space-y-1">
              <span className="text-[11px] font-bold text-[#073D55] uppercase tracking-wider block">
                {t('profileDisplaySections.preExistingPersonalSkills')}
              </span>
              <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
                {profile.acquiredExperiences?.preExistingPersonalSkills || 'Not specified yet.'}
              </p>
            </div>
          </div>
        </div>

        {/* Turning Point */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">alt_route</span>
            <span>{t('profileDisplaySections.turningPoint')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.aPersonalTurningPointDuringThe')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.acquiredExperiences?.turningPoint || 'Not specified yet.'}
          </p>
        </div>

        {/* Impactful Leadership Situations */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">workspace_premium</span>
            <span>{t('profileDisplaySections.impactfulLeadershipSituations')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.aLeadershipSituationWhereIMade')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.acquiredExperiences?.impactfulLeadershipSituations || 'Not specified yet.'}
          </p>
        </div>

        {/* Best Moments During Program */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">celebration</span>
            <span>{t('profileDisplaySections.bestMomentsDuringTheProgram')}</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.favoriteMomentsDuringMyTimeIn')}
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.acquiredExperiences?.bestMomentsDuringProgram || 'Not specified yet.'}
          </p>
        </div>
      </div>
    </div>
  );
};

// 12. Personal Reflection (closed) (5%)
export const PersonalReflectionDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">psychology</span>
          <span>{t('profileDisplaySections.12PersonalReflectionClosed')}</span>
        </h2>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
            Weight: 5%
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
            <span aria-hidden="true" className="material-symbols-outlined text-xs">lock</span>
            <span>{t('profileDisplaySections.closedSection')}</span>
          </span>
        </div>
      </div>

      <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-2">
        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
          {t('profileDisplaySections.personalReflectionNotesDeepInsights')}
        </span>
        <p className="text-xs text-[#073D55] leading-relaxed font-medium whitespace-pre-line">
          {profile.personalReflection?.personalReflectionNotes || 'No personal reflection notes recorded yet.'}
        </p>
      </div>
    </div>
  );
};

// 13. Self-Discovery & Assessments
export const AssessmentsDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">analytics</span>
          <span>13. Self-Discovery & Assessments</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-800 border border-slate-300">
          {t('profileDisplaySections.discCrystalProfile')}
        </span>
      </div>

      <div className="space-y-4">
        {/* DISC Personality description & analysis */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">analytics</span>
            <span>{t('profileDisplaySections.myPersonalityAccordingToTheDisc')}</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3 bg-white border border-[#073D55]/10 rounded-lg">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
                {t('profileDisplaySections.descriptionBasedOnTest')}
              </span>
              <p className="text-xs font-semibold text-[#073D55] mt-1">
                {profile.personalReflection?.discPersonalityDescription || 'Not specified.'}
              </p>
            </div>

            <div className="p-3 bg-white border border-[#073D55]/10 rounded-lg">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
                {t('profileDisplaySections.personalAnalysisOfPersonalityType')}
              </span>
              <p className="text-xs font-semibold text-[#073D55] mt-1">
                {profile.personalReflection?.discPersonalityAnalysis || 'Not specified.'}
              </p>
            </div>
          </div>
        </div>

        {/* Crystal Test PDF & DISC Guide */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-[#E6F4F6] border border-[#3AA5AF]/40 rounded-xl space-y-2 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#3AA5AF] block">
                {t('profileDisplaySections.crystalTestResultPdf')}
              </span>
              {profile.personalReflection?.crystalTestPdfName ? (
                <div className="flex items-center gap-2 mt-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-rose-600 text-2xl shrink-0">picture_as_pdf</span>
                  <span className="text-xs font-bold text-[#073D55] truncate">
                    {profile.personalReflection.crystalTestPdfName}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-[#778C8E] mt-1">{t('profileDisplaySections.noCrystalTestPdfAttached')}</p>
              )}
            </div>

            {profile.personalReflection?.crystalTestPdfName && (
              <div className="pt-2">
                {profile.personalReflection.crystalTestPdfUrl ? (
                  <a
                    href={profile.personalReflection.crystalTestPdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3AA5AF] text-[#073D55] font-bold text-xs uppercase tracking-wider rounded-lg hover:bg-[#4cbcc7] transition-colors shadow-xs"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">visibility</span>
                    <span>{t('profileDisplaySections.viewCrystalPdf')}</span>
                  </a>
                ) : (
                  <span className="text-[10px] font-bold text-[#3AA5AF] bg-white px-2 py-1 rounded border border-[#3AA5AF]/30">
                    {t('profileDisplaySections.attachedDocumentOnFile')}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="p-4 bg-[#073D55] text-white rounded-xl space-y-2 flex flex-col justify-between border-l-4 border-[#3AA5AF] shadow-sm">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#3AA5AF] block">
                {t('profileDisplaySections.personalityResource')}
              </span>
              <h4 className="text-xs font-bold text-white mt-0.5">
                {t('profileDisplaySections.discPersonalityTestingGuide')}
              </h4>
              <p className="text-[10px] text-[#C0C0C0] mt-0.5">
                {t('profileDisplaySections.completeGuideToUnderstandingAndDescribing')}
              </p>
            </div>

            <a
              href="https://www.thomas.co/resources/type/hr-blog/what-disc-personality-testing-complete-guide"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3AA5AF] text-[#073D55] font-bold text-xs uppercase tracking-wider rounded-lg hover:bg-[#4cbcc7] transition-colors shadow-xs self-start"
            >
              <span>{t('profileDisplaySections.openDiscGuide')}</span>
              <span aria-hidden="true" className="material-symbols-outlined text-sm">open_in_new</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

// 14. Attendance & Performance (closed)
export const AttendancePerformanceDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in bg-teal-50/70 p-5 rounded-2xl border border-teal-200/90 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#073D55] text-[#3AA5AF] flex items-center justify-center font-bold shadow-xs">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">fact_check</span>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#073D55] font-['Cinzel'] flex items-center gap-2">
              <span>{t('profileDisplaySections.14AttendancePerformanceMetricsClosed')}</span>
            </h2>
            <p className="text-[11px] text-teal-900/70 font-medium">
              {t('profileDisplaySections.confidentialRecordsVisibleOnlyToAdmin')}
            </p>
          </div>
        </div>

        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-100 text-teal-900 border border-teal-300 flex items-center gap-1 shadow-2xs">
          <span aria-hidden="true" className="material-symbols-outlined text-xs">lock</span>
          <span>{t('profileDisplaySections.adminOwnerOnly')}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[#073D55] pt-1">
        <div className="p-4 bg-white/90 border border-teal-200/80 rounded-xl space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2 text-teal-950 font-bold">
            <span aria-hidden="true" className="material-symbols-outlined text-base text-teal-700">percent</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-900">{t('profileDisplaySections.attendanceRate')}</span>
          </div>
          <div className="text-xl font-extrabold text-[#073D55]">
            {profile.performanceMetrics?.attendanceRate || '100%'}
          </div>
          <p className="text-[10px] text-[#778C8E] font-medium">{t('profileDisplaySections.trackedTrainingAndSessionAttendanceRecord')}</p>
        </div>

        <div className="p-4 bg-white/90 border border-teal-200/80 rounded-xl space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2 text-teal-950 font-bold">
            <span aria-hidden="true" className="material-symbols-outlined text-base text-teal-700">event_available</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-900">{t('profileDisplaySections.annualLeaves')}</span>
          </div>
          <div className="text-xl font-extrabold text-[#073D55]">
            {profile.performanceMetrics?.annualLeaves || '0 days'}
          </div>
          <p className="text-[10px] text-[#778C8E] font-medium">{t('profileDisplaySections.loggedLeaveDaysForCurrentProgram')}</p>
        </div>

        <div className="p-4 bg-white/90 border border-teal-200/80 rounded-xl space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2 text-teal-950 font-bold">
            <span aria-hidden="true" className="material-symbols-outlined text-base text-teal-700">star</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-900">{t('profileDisplaySections.taskGrades')}</span>
          </div>
          <div className="text-sm font-bold text-[#073D55] leading-snug">
            {profile.performanceMetrics?.taskGrades || 'Exemplary completion across all leadership assignments'}
          </div>
          <p className="text-[10px] text-[#778C8E] font-medium">{t('profileDisplaySections.assignmentsInitiativeMilestoneGrades')}</p>
        </div>
      </div>
    </div>
  );
};

// 15. Personal Leadership Evaluation (closed)
export const LeadershipEvaluationDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">verified_user</span>
          <span>{t('profileDisplaySections.15PersonalLeadershipEvaluationClosed')}</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300/80 flex items-center gap-1 shadow-xs">
          <span aria-hidden="true" className="material-symbols-outlined text-xs">lock</span>
          <span>{t('profileDisplaySections.privateSectionUserAdminOnly')}</span>
        </span>
      </div>

      <p className="text-xs text-[#778C8E] font-medium leading-relaxed">
        {t('profileDisplaySections.coversTheAnalysisOfCurrentCapabilities')}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[#073D55]">
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-2">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <span aria-hidden="true" className="material-symbols-outlined text-base">thumb_up</span>
            <h3 className="text-xs font-bold uppercase tracking-wider">Strengths</h3>
          </div>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.myKeyStrengthsThatHelpMe')}
          </p>
          <p className="text-xs font-semibold text-[#073D55] leading-relaxed pt-1">
            {profile.personalLeadershipEvaluation?.strengths || 'No strengths entered yet.'}
          </p>
        </div>

        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-2">
          <div className="flex items-center gap-1.5 text-amber-700">
            <span aria-hidden="true" className="material-symbols-outlined text-base">trending_up</span>
            <h3 className="text-xs font-bold uppercase tracking-wider">{t('profileDisplaySections.areasForImprovement')}</h3>
          </div>
          <p className="text-[11px] text-[#778C8E] font-medium">
            {t('profileDisplaySections.aspectsThatNeedImprovementAndDevelopment')}
          </p>
          <p className="text-xs font-semibold text-[#073D55] leading-relaxed pt-1">
            {profile.personalLeadershipEvaluation?.areasForImprovement || 'No improvement areas entered yet.'}
          </p>
        </div>

        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2 shadow-xs">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 text-amber-900">
              <span aria-hidden="true" className="material-symbols-outlined text-base">admin_panel_settings</span>
              <h3 className="text-xs font-bold uppercase tracking-wider">{t('profileDisplaySections.adminRecommendations')}</h3>
            </div>
            <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase bg-amber-200 text-amber-900 rounded">
              Admin
            </span>
          </div>
          <p className="text-[11px] text-amber-800/80 font-medium">
            {t('profileDisplaySections.theseRecommendationsAreProvidedByThe')}
          </p>
          <p className="text-xs font-semibold text-[#073D55] leading-relaxed pt-1">
            {profile.personalLeadershipEvaluation?.adminRecommendations || 'No administrative recommendations entered yet.'}
          </p>
        </div>
      </div>
    </div>
  );
};

// 16. Private Admin Notes (closed)
export const PrivateAdminNotesDisplaySection: React.FC<{
  profile: LeaderProfile;
  canSeeAdminNotes?: boolean;
  canSeeTrainerNotes?: boolean;
}> = ({ profile, canSeeAdminNotes = false, canSeeTrainerNotes = false }) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in bg-slate-50/90 p-5 rounded-2xl border border-slate-300 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center font-bold shadow-xs">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">lock_person</span>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#073D55] font-['Cinzel'] flex items-center gap-2">
              <span>{t('profileDisplaySections.16PrivateAdminNotesClosed')}</span>
            </h2>
            <p className="text-[11px] text-slate-500 font-medium">
              {t('profileDisplaySections.forManagementTrainersOnlyCompletelyHidden')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canSeeAdminNotes && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-900 border border-purple-300 flex items-center gap-1 shadow-2xs">
              <span aria-hidden="true" className="material-symbols-outlined text-xs">shield</span>
              <span>{t('profileDisplaySections.managementAccess')}</span>
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-800 border border-slate-300 flex items-center gap-1 shadow-2xs">
            <span aria-hidden="true" className="material-symbols-outlined text-xs">visibility_off</span>
            <span>{t('profileDisplaySections.hiddenFromLeader')}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[#073D55] pt-1">
        {canSeeAdminNotes ? (
          <div className="p-4 bg-purple-50/80 border border-purple-200/90 rounded-xl space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-purple-950 font-bold">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-purple-700">admin_panel_settings</span>
                <h3 className="text-xs font-bold uppercase tracking-wider">{t('profileDisplaySections.adminNotesEvaluationResults')}</h3>
              </div>
              <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded bg-purple-200 text-purple-900 border border-purple-300">
                {t('profileDisplaySections.managementOnly')}
              </span>
            </div>
            <p className="text-[11px] text-purple-900/70 font-medium">
              {t('profileDisplaySections.exclusivelyForManagementCompletelyHiddenFrom')}
            </p>
            <div className="p-3 bg-white/95 rounded-lg border border-purple-100 text-xs font-semibold text-[#073D55] leading-relaxed whitespace-pre-line shadow-2xs">
              {profile.privateAdminNotes?.adminNotesAndEvaluation || 'No management notes or evaluation results entered yet.'}
            </div>
          </div>
        ) : (
          <div className="p-4 bg-slate-100/70 border border-slate-200/90 rounded-xl space-y-2 flex flex-col justify-center items-center text-center py-6">
            <span aria-hidden="true" className="material-symbols-outlined text-2xl text-slate-400">lock</span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">{t('profileDisplaySections.adminNotesEvaluationResults')}</h3>
            <p className="text-[11px] text-slate-500 font-medium max-w-xs">
              {t('profileDisplaySections.exclusivelyForManagementCompletelyHiddenFrom')}
            </p>
            <span className="text-[10px] font-bold text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded border border-slate-300">
              {t('profileDisplaySections.restrictedManagementOnly')}
            </span>
          </div>
        )}

        {canSeeTrainerNotes && (
          <div className="p-4 bg-blue-50/80 border border-blue-200/90 rounded-xl space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-blue-950 font-bold">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-blue-700">clinical_notes</span>
                <h3 className="text-xs font-bold uppercase tracking-wider">Trainers' Notes</h3>
              </div>
              <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-200 text-blue-900 border border-blue-300">
                Management & Trainers
              </span>
            </div>
            <p className="text-[11px] text-blue-900/70 font-medium">
              {t('profileDisplaySections.forManagementAndTrainersOnlyCompletely')}
            </p>
            <div className="p-3 bg-white/95 rounded-lg border border-blue-100 text-xs font-semibold text-[#073D55] leading-relaxed whitespace-pre-line shadow-2xs">
              {profile.privateAdminNotes?.trainersNotes || 'No trainer notes entered yet.'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
