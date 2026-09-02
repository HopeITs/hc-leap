import React from 'react';
import { LeaderProfile } from '../types';

interface SectionProps {
  profile: LeaderProfile;
}

// 1. Personal Credentials (1%)
export const CredentialsDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  const name = profile.name || profile.fullName?.split(' ')[0] || '';
  const surname = profile.surname || profile.fullName?.split(' ').slice(1).join(' ') || '';
  const fullName = profile.fullName || `${name} ${surname}`.trim();

  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">account_circle</span>
          <span>1. Personal Credentials</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 1%
        </span>
      </div>

      <div className="bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-[#073D55]">
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Full Name</span>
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
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Birth Date</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5 font-mono">{profile.birthDate || 'Not specified'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Birth Location / City</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">
            {profile.birthLocation ? `${profile.birthLocation} (${profile.city || ''})` : (profile.city || 'Not specified')}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">National ID</span>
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
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">format_quote</span>
          <span>2. Leadership Philosophy & Role Model</span>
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
            Guiding Verse / Leadership Quote
          </span>
          <p className="text-xs font-serif text-[#C0C0C0] leading-relaxed relative z-10">
            "{profile.leadershipQuote || 'The best of leaders are those who serve others with humility.'}"
          </p>
        </div>

        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-2 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#778C8E] block">
              Leadership Role Model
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
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">school</span>
          <span>3. Educational Background</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 5%
        </span>
      </div>

      <div className="bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-[#073D55]">
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Academic Qualification / Degree</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">
            {profile.education?.academicQualification || 'Not specified'}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Field of Study / Major</span>
          <span className="text-sm font-bold text-[#073D55] block mt-0.5">
            {profile.education?.fieldOfStudy || 'Not specified'}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">Academic Year / Status</span>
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
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">work</span>
          <span>4. Current Job & Work Experience</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 5%
        </span>
      </div>

      {(!profile.workExperiences || profile.workExperiences.length === 0) ? (
        <p className="text-xs text-[#778C8E] bg-[#F4FAFC] p-4 rounded-xl text-center border border-dashed border-[#073D55]/15">
          No work experience listed.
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
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">workspace_premium</span>
          <span>5. Training Courses & Certifications</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 5%
        </span>
      </div>

      {(!profile.trainingCourses || profile.trainingCourses.length === 0) ? (
        <p className="text-xs text-[#778C8E] bg-[#F4FAFC] p-4 rounded-xl text-center border border-dashed border-[#073D55]/15">
          No training courses listed.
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
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">groups</span>
          <span>6. Leadership Experience & Roles</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 5%
        </span>
      </div>

      {(!profile.leadershipExperiences || profile.leadershipExperiences.length === 0) ? (
        <p className="text-xs text-[#778C8E] bg-[#F4FAFC] p-4 rounded-xl text-center border border-dashed border-[#073D55]/15">
          No leadership roles listed.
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
  const identity = profile.personalIdentity || profile.personalReflection || {};

  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">badge</span>
          <span>7. Personal Identity</span>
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
            <span>Who am I?</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            My definition of myself and the core traits I possess.
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {identity.whoAmI || 'Not specified.'}
          </p>
        </div>

        {/* Current Area of Leadership or Service */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">volunteer_activism</span>
            <span>Current Area of Leadership or Service</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            The current leadership or service roles and responsibilities I hold.
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {identity.currentAreaOfLeadership || 'Not specified.'}
          </p>
        </div>

        {/* Evolution of my concept of leadership */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">trending_up</span>
            <span>Evolution of my concept of leadership</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            How did I view leadership previously? And how has my understanding evolved through experiences, learning, and service?
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {identity.leadershipEvolution || 'Not specified.'}
          </p>
        </div>

        {/* My Personal Values */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">favorite</span>
            <span>My Personal Values</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3 bg-white border border-[#073D55]/10 rounded-lg">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
                According to test results
              </span>
              <p className="text-xs font-semibold text-[#073D55] mt-1">
                {identity.personalValuesTest || 'Not specified.'}
              </p>
            </div>

            <div className="p-3 bg-white border border-[#073D55]/10 rounded-lg">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
                After cross-referencing with test results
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
            <span>My distinguishing leadership traits</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            The leadership traits I discovered during the training.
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
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">auto_awesome</span>
          <span>8. Spiritual Growth & Formation</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
          Weight: 15%
        </span>
      </div>

      <div className="space-y-4">
        {/* Spiritual Gifts */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">card_giftcard</span>
            <span>Spiritual Gifts</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            The gifts I believe God has granted me to serve others and build the church and community.
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {profile.spiritualGrowth?.spiritualGifts || 'Not specified.'}
          </p>
        </div>

        {/* My Spiritual Mission */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">explore</span>
            <span>My Spiritual Mission</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            The spiritual mission I was able to define after completing the SHAPE training.
          </p>
          <p className="text-xs text-[#073D55] leading-relaxed pt-1 font-medium">
            {profile.spiritualGrowth?.spiritualMission || 'Not specified.'}
          </p>
        </div>

        {/* The Christian Leader I Studied */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">auto_stories</span>
            <span>The Christian Leader I Studied</span>
          </h3>
          <p className="text-[10px] text-[#778C8E] font-medium">
            The name of the figure I studied and what they added to me (my perspective/life).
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
                <span>Spiritual Growth Map</span>
              </h3>
              <p className="text-[10px] text-[#778C8E] font-medium mt-0.5">
                Visual illustration of steps of growth in spiritual aspect.
              </p>
            </div>
            {profile.spiritualGrowth?.spiritualGrowthMapUrl && (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-300 flex items-center gap-1 shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-xs">check_circle</span>
                Growth Map On File
              </span>
            )}
          </div>

          {profile.spiritualGrowth?.spiritualGrowthMapUrl ? (
            <div className="bg-white p-3 rounded-lg border border-[#3AA5AF]/30 space-y-3">
              <div className="relative rounded-lg overflow-hidden border border-[#073D55]/10 bg-[#F4FAFC] flex justify-center items-center">
                <img
                  src={profile.spiritualGrowth.spiritualGrowthMapUrl}
                  alt="Spiritual Growth Map"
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
                  <span>Expand Image</span>
                </a>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#778C8E]">No spiritual growth map uploaded.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// 9. Team Performance (15%)
export const TeamPerformanceDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">diversity_3</span>
          <span>9. Team Performance & Collaboration</span>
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
            <span>The Initiative I am Working On</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            The name of the initiative I am working on and a brief description of it.
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.teamPerformance?.initiativeNameAndDescription || 'Not specified yet.'}
          </p>
        </div>

        {/* My Role in this Initiative */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">assignment_ind</span>
            <span>My Role in this Initiative</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            The role I play in this initiative.
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.teamPerformance?.roleInInitiative || 'Not specified yet.'}
          </p>
        </div>

        {/* What this Initiative Added to Me Personally */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">favorite</span>
            <span>What this Initiative Added to Me Personally</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            Write about the impact this initiative left on you.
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
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">ads_click</span>
          <span>10. The Strategic Aspect</span>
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
            <span>Target Audience for the Spiritual Mission</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            The group I seek to serve through my spiritual mission.
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.strategicAspect?.targetAudience || 'Not specified yet.'}
          </p>
        </div>

        {/* Practical Application */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">checklist</span>
            <span>Practical Application</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            The steps I have taken to apply my spiritual mission in reality so far.
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.strategicAspect?.practicalApplication || 'Not specified yet.'}
          </p>
        </div>

        {/* Personal Leadership Vision */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">visibility</span>
            <span>Personal Leadership Vision</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            The impact I desire to achieve through my leadership and service.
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
                <span>Personal SMART Goals</span>
              </h3>
              <p className="text-[11px] text-[#778C8E] font-medium mt-0.5">
                Goals document in PDF format.
              </p>
            </div>
            {profile.strategicAspect?.smartGoalsPdfName && (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-300 flex items-center gap-1 shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-xs">check_circle</span>
                SMART Goals PDF On File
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
                  <p className="text-[10px] text-[#778C8E]">Personal SMART Goals Document (.pdf)</p>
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
                  <span>View PDF</span>
                </a>
              ) : (
                <span className="text-[11px] text-[#778C8E] font-medium">PDF file attached</span>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#778C8E]">No Personal SMART Goals PDF document uploaded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// 11. Acquired Experiences (10%)
export const AcquiredExperiencesDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">stars</span>
          <span>11. Acquired Experiences</span>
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
            <span>Acquired Experiences</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            Focuses on current and future potential.
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.acquiredExperiences?.acquiredExperiences || 'Not specified yet.'}
          </p>
        </div>

        {/* Acquired Skills */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5 border-b border-[#073D55]/10 pb-2">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">psychology</span>
            <span>Acquired Skills</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-3 rounded-lg border border-[#073D55]/10 space-y-1">
              <span className="text-[11px] font-bold text-[#073D55] uppercase tracking-wider block">
                Skills Acquired During the Program
              </span>
              <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
                {profile.acquiredExperiences?.acquiredSkillsDuringProgram || 'Not specified yet.'}
              </p>
            </div>

            <div className="bg-white p-3 rounded-lg border border-[#073D55]/10 space-y-1">
              <span className="text-[11px] font-bold text-[#073D55] uppercase tracking-wider block">
                Pre-existing Personal Skills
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
            <span>Turning Point</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            A personal turning point during the program.
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.acquiredExperiences?.turningPoint || 'Not specified yet.'}
          </p>
        </div>

        {/* Impactful Leadership Situations */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">workspace_premium</span>
            <span>Impactful Leadership Situations</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            A leadership situation where I made an impact.
          </p>
          <p className="text-xs font-medium text-[#073D55] leading-relaxed whitespace-pre-line pt-1">
            {profile.acquiredExperiences?.impactfulLeadershipSituations || 'Not specified yet.'}
          </p>
        </div>

        {/* Best Moments During Program */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-1.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">celebration</span>
            <span>Best Moments During the Program</span>
          </h3>
          <p className="text-[11px] text-[#778C8E] font-medium">
            Favorite moments during my time in the program.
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
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">psychology</span>
          <span>12. Personal Reflection (closed)</span>
        </h2>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#073D55] border border-[#3AA5AF]/30">
            Weight: 5%
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
            <span aria-hidden="true" className="material-symbols-outlined text-xs">lock</span>
            <span>Closed Section</span>
          </span>
        </div>
      </div>

      <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-2">
        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
          Personal Reflection Notes & Deep Insights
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
  return (
    <div className="space-y-6 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">analytics</span>
          <span>13. Self-Discovery & Assessments</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-800 border border-slate-300">
          DISC & Crystal Profile
        </span>
      </div>

      <div className="space-y-4">
        {/* DISC Personality description & analysis */}
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">analytics</span>
            <span>My Personality According to the DISC Test</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3 bg-white border border-[#073D55]/10 rounded-lg">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
                Description based on test
              </span>
              <p className="text-xs font-semibold text-[#073D55] mt-1">
                {profile.personalReflection?.discPersonalityDescription || 'Not specified.'}
              </p>
            </div>

            <div className="p-3 bg-white border border-[#073D55]/10 rounded-lg">
              <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider block">
                Personal analysis of personality type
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
                Crystal Test Result (PDF)
              </span>
              {profile.personalReflection?.crystalTestPdfName ? (
                <div className="flex items-center gap-2 mt-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-rose-600 text-2xl shrink-0">picture_as_pdf</span>
                  <span className="text-xs font-bold text-[#073D55] truncate">
                    {profile.personalReflection.crystalTestPdfName}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-[#778C8E] mt-1">No Crystal test PDF attached.</p>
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
                    <span>View Crystal PDF</span>
                  </a>
                ) : (
                  <span className="text-[10px] font-bold text-[#3AA5AF] bg-white px-2 py-1 rounded border border-[#3AA5AF]/30">
                    Attached Document On File
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="p-4 bg-[#073D55] text-white rounded-xl space-y-2 flex flex-col justify-between border-l-4 border-[#3AA5AF] shadow-sm">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#3AA5AF] block">
                Personality Resource
              </span>
              <h4 className="text-xs font-bold text-white mt-0.5">
                DISC Personality Testing Guide
              </h4>
              <p className="text-[10px] text-[#C0C0C0] mt-0.5">
                Complete guide to understanding and describing personality types.
              </p>
            </div>

            <a
              href="https://www.thomas.co/resources/type/hr-blog/what-disc-personality-testing-complete-guide"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3AA5AF] text-[#073D55] font-bold text-xs uppercase tracking-wider rounded-lg hover:bg-[#4cbcc7] transition-colors shadow-xs self-start"
            >
              <span>Open DISC Guide</span>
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
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in bg-teal-50/70 p-5 rounded-2xl border border-teal-200/90 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#073D55] text-[#3AA5AF] flex items-center justify-center font-bold shadow-xs">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">fact_check</span>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#073D55] font-['Cinzel'] flex items-center gap-2">
              <span>14. Attendance & Performance Metrics (closed)</span>
            </h2>
            <p className="text-[11px] text-teal-900/70 font-medium">
              Confidential records • Visible only to Admin and Profile Owner
            </p>
          </div>
        </div>

        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-100 text-teal-900 border border-teal-300 flex items-center gap-1 shadow-2xs">
          <span aria-hidden="true" className="material-symbols-outlined text-xs">lock</span>
          <span>Admin & Owner Only</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[#073D55] pt-1">
        <div className="p-4 bg-white/90 border border-teal-200/80 rounded-xl space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2 text-teal-950 font-bold">
            <span aria-hidden="true" className="material-symbols-outlined text-base text-teal-700">percent</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-900">Attendance Rate %</span>
          </div>
          <div className="text-xl font-extrabold text-[#073D55]">
            {profile.performanceMetrics?.attendanceRate || '100%'}
          </div>
          <p className="text-[10px] text-[#778C8E] font-medium">Tracked training and session attendance record</p>
        </div>

        <div className="p-4 bg-white/90 border border-teal-200/80 rounded-xl space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2 text-teal-950 font-bold">
            <span aria-hidden="true" className="material-symbols-outlined text-base text-teal-700">event_available</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-900">Annual Leaves</span>
          </div>
          <div className="text-xl font-extrabold text-[#073D55]">
            {profile.performanceMetrics?.annualLeaves || '0 days'}
          </div>
          <p className="text-[10px] text-[#778C8E] font-medium">Logged leave days for current program year</p>
        </div>

        <div className="p-4 bg-white/90 border border-teal-200/80 rounded-xl space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2 text-teal-950 font-bold">
            <span aria-hidden="true" className="material-symbols-outlined text-base text-teal-700">grade</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-900">Task Grades</span>
          </div>
          <div className="text-sm font-bold text-[#073D55] leading-snug">
            {profile.performanceMetrics?.taskGrades || 'Exemplary completion across all leadership assignments'}
          </div>
          <p className="text-[10px] text-[#778C8E] font-medium">Assignments & initiative milestone grades</p>
        </div>
      </div>
    </div>
  );
};

// 15. Personal Leadership Evaluation (closed)
export const LeadershipEvaluationDisplaySection: React.FC<SectionProps> = ({ profile }) => {
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#3AA5AF] font-['Cinzel'] flex items-center gap-2">
          <span aria-hidden="true" className="material-symbols-outlined text-sm">verified_user</span>
          <span>15. Personal Leadership Evaluation (closed)</span>
        </h2>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300/80 flex items-center gap-1 shadow-xs">
          <span aria-hidden="true" className="material-symbols-outlined text-xs">lock</span>
          <span>Private Section (User & Admin Only)</span>
        </span>
      </div>

      <p className="text-xs text-[#778C8E] font-medium leading-relaxed">
        Covers the analysis of current capabilities and development opportunities.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[#073D55]">
        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-2">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <span aria-hidden="true" className="material-symbols-outlined text-base">thumb_up</span>
            <h3 className="text-xs font-bold uppercase tracking-wider">Strengths</h3>
          </div>
          <p className="text-[11px] text-[#778C8E] font-medium">
            My key strengths that help me in leadership and making an impact.
          </p>
          <p className="text-xs font-semibold text-[#073D55] leading-relaxed pt-1">
            {profile.personalLeadershipEvaluation?.strengths || 'No strengths entered yet.'}
          </p>
        </div>

        <div className="p-4 bg-[#F4FAFC] border border-[#073D55]/15 rounded-xl space-y-2">
          <div className="flex items-center gap-1.5 text-amber-700">
            <span aria-hidden="true" className="material-symbols-outlined text-base">trending_up</span>
            <h3 className="text-xs font-bold uppercase tracking-wider">Areas for Improvement</h3>
          </div>
          <p className="text-[11px] text-[#778C8E] font-medium">
            Aspects that need improvement and development.
          </p>
          <p className="text-xs font-semibold text-[#073D55] leading-relaxed pt-1">
            {profile.personalLeadershipEvaluation?.areasForImprovement || 'No improvement areas entered yet.'}
          </p>
        </div>

        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2 shadow-xs">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 text-amber-900">
              <span aria-hidden="true" className="material-symbols-outlined text-base">admin_panel_settings</span>
              <h3 className="text-xs font-bold uppercase tracking-wider">Admin Recommendations</h3>
            </div>
            <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase bg-amber-200 text-amber-900 rounded">
              Admin
            </span>
          </div>
          <p className="text-[11px] text-amber-800/80 font-medium">
            These recommendations are provided by the administration for development and improvement.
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
  return (
    <div className="space-y-4 border-b border-[#073D55]/10 pb-6 animate-fade-in bg-slate-50/90 p-5 rounded-2xl border border-slate-300 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center font-bold shadow-xs">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">lock_person</span>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#073D55] font-['Cinzel'] flex items-center gap-2">
              <span>16. Private Admin Notes (closed)</span>
            </h2>
            <p className="text-[11px] text-slate-500 font-medium">
              For management & trainers only • Completely hidden from the leader
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canSeeAdminNotes && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-900 border border-purple-300 flex items-center gap-1 shadow-2xs">
              <span aria-hidden="true" className="material-symbols-outlined text-xs">shield</span>
              <span>Management Access</span>
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-800 border border-slate-300 flex items-center gap-1 shadow-2xs">
            <span aria-hidden="true" className="material-symbols-outlined text-xs">visibility_off</span>
            <span>Hidden from Leader</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[#073D55] pt-1">
        {canSeeAdminNotes ? (
          <div className="p-4 bg-purple-50/80 border border-purple-200/90 rounded-xl space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-purple-950 font-bold">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-purple-700">admin_panel_settings</span>
                <h3 className="text-xs font-bold uppercase tracking-wider">Admin Notes & Evaluation Results</h3>
              </div>
              <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded bg-purple-200 text-purple-900 border border-purple-300">
                Management Only
              </span>
            </div>
            <p className="text-[11px] text-purple-900/70 font-medium">
              Exclusively for management, completely hidden from the leader and trainers.
            </p>
            <div className="p-3 bg-white/95 rounded-lg border border-purple-100 text-xs font-semibold text-[#073D55] leading-relaxed whitespace-pre-line shadow-2xs">
              {profile.privateAdminNotes?.adminNotesAndEvaluation || 'No management notes or evaluation results entered yet.'}
            </div>
          </div>
        ) : (
          <div className="p-4 bg-slate-100/70 border border-slate-200/90 rounded-xl space-y-2 flex flex-col justify-center items-center text-center py-6">
            <span aria-hidden="true" className="material-symbols-outlined text-2xl text-slate-400">lock</span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Admin Notes & Evaluation Results</h3>
            <p className="text-[11px] text-slate-500 font-medium max-w-xs">
              Exclusively for management, completely hidden from the leader and trainers.
            </p>
            <span className="text-[10px] font-bold text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded border border-slate-300">
              Restricted (Management Only)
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
              For management and trainers only, completely hidden from the leader.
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
