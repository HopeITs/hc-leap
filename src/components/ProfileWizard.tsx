import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CityOption, GenderOption, LeaderProfile, TrainingCourse, WorkExperience, LeadershipExperienceItem, UserRole } from '../types';
import { compressImage } from '../utils/imageCompressor';
import { calculateProfileCompleteness, getProfileCompletenessBreakdown } from '../utils/completeness';
import { useLanguage } from '../context/LanguageContext';
import { LeaderAvatar, GhostAvatar } from './GhostAvatar';
import {
  getRoleDefinition,
  isAnyAdmin,
  canRoleSeeAdminNotes,
  canRoleSeeTrainerNotes,
  canRoleAdjustAttendance,
  doesRoleRequireFullProfile,
  doesRoleHaveCompletionPercentage,
} from '../utils/roles';

interface ProfileWizardProps {
  profile: LeaderProfile;
  onSaveProfile: (updatedProfile: LeaderProfile, completeAndNavigate?: boolean) => void;
  onCancel?: () => void;
  isAdmin?: boolean;
  userRole?: UserRole;
}

export const ProfileWizard: React.FC<ProfileWizardProps> = ({
  profile,
  onSaveProfile,
  onCancel,
  isAdmin = false,
  userRole,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const effectiveRole: UserRole = userRole || (isAdmin ? 'master_admin' : 'leader');
  const roleDef = getRoleDefinition(effectiveRole);
  const targetProfileRoleDef = profile.role ? getRoleDefinition(profile.role) : undefined;
  const canEditAdminNotes = canRoleSeeAdminNotes(effectiveRole) || isAdmin;
  const canEditTrainersNotes = canRoleSeeTrainerNotes(effectiveRole) || isAdmin;
  const canAdjustAttendance = canRoleAdjustAttendance(effectiveRole) || isAdmin;
  const targetRequiresFullProfile = doesRoleRequireFullProfile(profile.role || 'leader');
  const targetHasCompletionPercent = doesRoleHaveCompletionPercentage(profile.role || 'leader');

  // Compute initial form data with localStorage draft recovery if a newer draft exists
  const [formData, setFormData] = useState<LeaderProfile>(() => {
    const draftKey = `leap_wizard_draft_${profile.id}`;
    try {
      const savedDraftJson = localStorage.getItem(draftKey);
      if (savedDraftJson) {
        const savedDraft = JSON.parse(savedDraftJson);
        if (savedDraft && typeof savedDraft === 'object' && savedDraft.id === profile.id) {
          return {
            ...profile,
            ...savedDraft,
            personalIdentity: {
              ...profile.personalIdentity,
              ...savedDraft.personalIdentity,
            },
            personalReflection: {
              ...profile.personalReflection,
              ...savedDraft.personalReflection,
            },
            spiritualGrowth: {
              ...profile.spiritualGrowth,
              ...savedDraft.spiritualGrowth,
            },
            strategicAspect: {
              ...profile.strategicAspect,
              ...savedDraft.strategicAspect,
            },
            acquiredExperiences: {
              ...profile.acquiredExperiences,
              ...savedDraft.acquiredExperiences,
            },
            teamPerformance: {
              ...profile.teamPerformance,
              ...savedDraft.teamPerformance,
            },
            personalLeadershipEvaluation: {
              ...profile.personalLeadershipEvaluation,
              ...savedDraft.personalLeadershipEvaluation,
            },
            privateAdminNotes: {
              ...profile.privateAdminNotes,
              ...savedDraft.privateAdminNotes,
            },
            performanceMetrics: {
              ...profile.performanceMetrics,
              ...savedDraft.performanceMetrics,
            },
          };
        }
      }
    } catch (e) {
      console.warn('Could not read draft from localStorage', e);
    }

    return {
      ...profile,
      name: profile.name || profile.fullName?.split(' ')[0] || '',
      surname: profile.surname || profile.fullName?.split(' ').slice(1).join(' ') || '',
      fatherName: profile.fatherName || '',
      motherName: profile.motherName || '',
      birthLocation: profile.birthLocation || '',
      birthDate: profile.birthDate || '1998-05-15',
      gender: profile.gender || 'Male',
      address: profile.address || '',
      city: profile.city || 'Aleppo',
      email: profile.email || '',
      photo: profile.photo || '',
      nationalId: profile.nationalId || '',
      mobileWhatsapp: profile.mobileWhatsapp || '',
      executiveBiography: profile.executiveBiography || '',
      education: profile.education || {
        academicQualification: "Bachelor's Degree",
        fieldOfStudy: '',
        academicYear: '',
      },
      trainingCourses: profile.trainingCourses || [],
      workExperiences: profile.workExperiences || [],
      leadershipExperiences: profile.leadershipExperiences || [],
      leadershipQuote: profile.leadershipQuote || '',
      leadershipRoleModel: profile.leadershipRoleModel || '',
      personalIdentity: {
        whoAmI: profile.personalIdentity?.whoAmI || profile.personalReflection?.whoAmI || '',
        currentAreaOfLeadership: profile.personalIdentity?.currentAreaOfLeadership || profile.personalReflection?.currentAreaOfLeadership || '',
        leadershipEvolution: profile.personalIdentity?.leadershipEvolution || profile.personalReflection?.leadershipEvolution || '',
        personalValuesTest: profile.personalIdentity?.personalValuesTest || profile.personalReflection?.personalValuesTest || '',
        personalValuesCrossReferenced: profile.personalIdentity?.personalValuesCrossReferenced || profile.personalReflection?.personalValuesCrossReferenced || '',
        distinguishingTraits: profile.personalIdentity?.distinguishingTraits || profile.personalReflection?.distinguishingTraits || '',
      },
      personalReflection: {
        whoAmI: profile.personalReflection?.whoAmI || '',
        currentAreaOfLeadership: profile.personalReflection?.currentAreaOfLeadership || '',
        leadershipEvolution: profile.personalReflection?.leadershipEvolution || '',
        personalValuesTest: profile.personalReflection?.personalValuesTest || '',
        personalValuesCrossReferenced: profile.personalReflection?.personalValuesCrossReferenced || '',
        distinguishingTraits: profile.personalReflection?.distinguishingTraits || '',
        personalReflectionNotes: profile.personalReflection?.personalReflectionNotes || 'Through this transformative journey, I discovered how deep self-awareness and active listening form the bedrock of sustainable leadership.',
        discPersonalityDescription: profile.personalReflection?.discPersonalityDescription || '',
        discPersonalityAnalysis: profile.personalReflection?.discPersonalityAnalysis || '',
        crystalTestPdfName: profile.personalReflection?.crystalTestPdfName || '',
        crystalTestPdfUrl: profile.personalReflection?.crystalTestPdfUrl || '',
      },
      spiritualGrowth: {
        spiritualGifts: profile.spiritualGrowth?.spiritualGifts || '',
        spiritualMission: profile.spiritualGrowth?.spiritualMission || '',
        christianLeaderStudied: profile.spiritualGrowth?.christianLeaderStudied || '',
        spiritualGrowthMapName: profile.spiritualGrowth?.spiritualGrowthMapName || '',
        spiritualGrowthMapUrl: profile.spiritualGrowth?.spiritualGrowthMapUrl || '',
      },
      strategicAspect: {
        targetAudience: profile.strategicAspect?.targetAudience || '',
        practicalApplication: profile.strategicAspect?.practicalApplication || '',
        personalLeadershipVision: profile.strategicAspect?.personalLeadershipVision || '',
        smartGoalsPdfName: profile.strategicAspect?.smartGoalsPdfName || '',
        smartGoalsPdfUrl: profile.strategicAspect?.smartGoalsPdfUrl || '',
      },
      acquiredExperiences: {
        acquiredExperiences: profile.acquiredExperiences?.acquiredExperiences || '',
        acquiredSkillsDuringProgram: profile.acquiredExperiences?.acquiredSkillsDuringProgram || '',
        preExistingPersonalSkills: profile.acquiredExperiences?.preExistingPersonalSkills || '',
        turningPoint: profile.acquiredExperiences?.turningPoint || '',
        impactfulLeadershipSituations: profile.acquiredExperiences?.impactfulLeadershipSituations || '',
        bestMomentsDuringProgram: profile.acquiredExperiences?.bestMomentsDuringProgram || '',
      },
      teamPerformance: {
        initiativeNameAndDescription: profile.teamPerformance?.initiativeNameAndDescription || '',
        roleInInitiative: profile.teamPerformance?.roleInInitiative || '',
        personalImpactAdded: profile.teamPerformance?.personalImpactAdded || '',
      },
      personalLeadershipEvaluation: {
        strengths: profile.personalLeadershipEvaluation?.strengths || '',
        areasForImprovement: profile.personalLeadershipEvaluation?.areasForImprovement || '',
        adminRecommendations: profile.personalLeadershipEvaluation?.adminRecommendations || '',
      },
      privateAdminNotes: {
        adminNotesAndEvaluation: profile.privateAdminNotes?.adminNotesAndEvaluation || '',
        trainersNotes: profile.privateAdminNotes?.trainersNotes || '',
      },
      performanceMetrics: {
        attendanceRate: profile.performanceMetrics?.attendanceRate || '',
        annualLeaves: profile.performanceMetrics?.annualLeaves || '',
        taskGrades: profile.performanceMetrics?.taskGrades || '',
      },
    };
  });

  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string>('');
  const [lastAutoSavedTime, setLastAutoSavedTime] = useState<string | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'phased' | 'all'>('phased');

  // Ref to hold latest formData for the 30-second interval
  const formDataRef = useRef<LeaderProfile>(formData);
  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  // Exact Requested Section Ordering with percentages & closed indicators
  const WIZARD_STEPS = [
    {
      id: 'credentials',
      number: 1,
      title: isAr ? '١. البيانات الشخصية' : '1. Personal Credentials',
      shortTitle: isAr ? '١. البيانات' : '1. Credentials',
      percentage: '1%',
      weight: 1,
      icon: 'account_circle',
      description: isAr
        ? 'الصورة الشخصية، الأسماء، الجنس، تفاصيل الولادة، الرقم الوطني، العنوان، المدينة، البريد الإلكتروني ورقم الواتساب'
        : 'Profile photo, names, gender, birth details, national ID, address, city, email, and mobile contact',
    },
    {
      id: 'philosophy',
      number: 2,
      title: isAr ? '٢. الفلسفة والقدوة القيادية' : '2. Philosophy & Model',
      shortTitle: isAr ? '٢. الفلسفة' : '2. Philosophy',
      percentage: '4%',
      weight: 4,
      icon: 'format_quote',
      description: isAr
        ? 'الآية أو المقولة القيادية الموجهة، والقدوة القيادية الشخصية'
        : 'Guiding leadership quote or verse, and personal role model',
    },
    {
      id: 'education',
      number: 3,
      title: isAr ? '٣. المؤهل العلمي' : '3. Education',
      shortTitle: isAr ? '٣. المؤهل' : '3. Education',
      percentage: '5%',
      weight: 5,
      icon: 'school',
      description: isAr
        ? 'المؤهل العلمي / الشهادة، التخصص الدراسي، والسنة الدراسية'
        : 'Academic qualification, field of study, and academic year',
    },
    {
      id: 'work',
      number: 4,
      title: isAr ? '٤. الخبرات المهنية' : '4. Work Experience',
      shortTitle: isAr ? '٤. الخبرات' : '4. Work Exp',
      percentage: '5%',
      weight: 5,
      icon: 'work',
      description: isAr
        ? 'العمل الحالي، جهة العمل، الوصف الوظيفي، وتاريخ البدء وتاريخ العمل'
        : 'Current job, workplace, job description, start date, and work history',
    },
    {
      id: 'training',
      number: 5,
      title: isAr ? '٥. التدريب والشهادات' : '5. Training and Certs',
      shortTitle: isAr ? '٥. التدريب' : '5. Training & Certs',
      percentage: '5%',
      weight: 5,
      icon: 'workspace_premium',
      description: isAr
        ? 'الدورات التدريبية، الجهة المنظمة، الأعوام والشهادات المكتسبة'
        : 'Training courses, organizing entities, years, and certifications',
    },
    {
      id: 'leadership',
      number: 6,
      title: isAr ? '٦. الأدوار القيادية' : '6. Leadership Roles',
      shortTitle: isAr ? '٦. الأدوار' : '6. Roles',
      percentage: '5%',
      weight: 5,
      icon: 'groups',
      description: isAr
        ? 'المواقع القيادية التطوعية، الأثر المجتمعي والمسؤوليات'
        : 'Voluntary leadership positions, community impact, and responsibilities',
    },
    {
      id: 'identity',
      number: 7,
      title: isAr ? '٧. الهوية الشخصية' : '7. Personal Identity',
      shortTitle: isAr ? '٧. الهوية' : '7. Personal Identity',
      percentage: '15%',
      weight: 15,
      icon: 'badge',
      description: isAr
        ? 'التعريف بالنفس (من أنا)، المجال القيادي الحالي، التطور القيادي، اختبار القيم، والسمات المميزة'
        : 'Self-definition (Who Am I), current area of leadership, leadership evolution, core values, and distinguishing traits',
    },
    {
      id: 'spiritual',
      number: 8,
      title: isAr ? '٨. النمو والتنشئة الروحية' : '8. Spiritual Growth',
      shortTitle: isAr ? '٨. النمو الروحي' : '8. Spiritual',
      percentage: '15%',
      weight: 15,
      icon: 'auto_awesome',
      description: isAr
        ? 'المواهب الروحية، الإرسالية الروحية SHAPE، القائد المسيحي المدروس، ومخطط النمو الروحي'
        : 'Spiritual gifts, SHAPE spiritual mission, Christian leader studied, and growth map diagram',
    },
    {
      id: 'team',
      number: 9,
      title: isAr ? '٩. أداء الفريق والمبادرة' : '9. Team Performance',
      shortTitle: isAr ? '٩. الفريق' : '9. Team',
      percentage: '15%',
      weight: 15,
      icon: 'diversity_3',
      description: isAr
        ? 'اسم ووصف المبادرة، الدور في المبادرة، والأثر الشخصي المضاف'
        : 'Initiative name and description, role in initiative, and personal impact added',
    },
    {
      id: 'strategic',
      number: 10,
      title: isAr ? '١٠. الجانب الاستراتيجي والرؤية' : '10. The Strategic Aspect',
      shortTitle: isAr ? '١٠. الاستراتيجي' : '10. Strategic',
      percentage: '15%',
      weight: 15,
      icon: 'ads_click',
      description: isAr
        ? 'الفئة المستهدفة، التطبيق العملي، الرؤية القيادية الشخصية، وخطة الأهداف الذكية SMART PDF'
        : 'Target audience, practical application steps, personal leadership vision, and SMART goals PDF',
    },
    {
      id: 'acquired',
      number: 11,
      title: isAr ? '١١. الخبرات والمهارات المكتسبة' : '11. Acquired Experiences',
      shortTitle: isAr ? '١١. المكتسبات' : '11. Acquired Exp',
      percentage: '10%',
      weight: 10,
      icon: 'stars',
      description: isAr
        ? 'مخرجات البرنامج، المهارات المكتسبة، نقاط التحول، المواقف القيادية المؤثرة، وأجمل اللحظات'
        : 'Program learnings, acquired skills, turning points, impactful situations, and favorite moments',
    },
    {
      id: 'reflection',
      number: 12,
      title: isAr ? '١٢. التأمل الشخصي (مغلق)' : '12. Personal Reflection (closed)',
      shortTitle: isAr ? '١٢. التأمل (مغلق)' : '12. Reflection (closed)',
      percentage: '5%',
      weight: 5,
      isClosed: true,
      icon: 'psychology',
      description: isAr
        ? 'ملاحظات التأمل الشخصي والتقييم الذاتي السري (مرئي للمتدرب والمرشدين)'
        : 'Closed personal reflection notes and private self-evaluation (visible to leader & mentors)',
    },
    {
      id: 'assessments',
      number: 13,
      title: isAr ? '١٣. اكتشاف الذات والتقييمات' : '13. Self-Discovery & Assessments',
      shortTitle: isAr ? '١٣. التقييمات' : '13. Assessments',
      percentage: null,
      icon: 'analytics',
      description: isAr
        ? 'وصف الشخصية بحسب DISC، التحليل الشخصي، ومرفق ملف اختبار Crystal PDF'
        : 'DISC personality description, DISC personality analysis, and Crystal test PDF attachment',
    },
    {
      id: 'performance',
      number: 14,
      title: isAr ? '١٤. الحضور والأداء (مغلق)' : '14. Attendance & Performance (closed)',
      shortTitle: isAr ? '١٤. الحضور (مغلق)' : '14. Attendance (closed)',
      percentage: null,
      isClosed: true,
      icon: 'fact_check',
      description: isAr
        ? 'سجلات الأداء السرية متضمنة نسبة الحضور %، الإجازات السنوية، ودرجات المهام'
        : 'Confidential performance records including attendance rate %, annual leaves, and task grades',
    },
    {
      id: 'evaluation',
      number: 15,
      title: isAr ? '١٥. التقييم القيادي الشخصي (مغلق)' : '15. Personal Leadership Evaluation (closed)',
      shortTitle: isAr ? '١٥. التقييم القيادي' : '15. Evaluation (closed)',
      percentage: null,
      isClosed: true,
      icon: 'verified_user',
      description: isAr
        ? 'نقاط القوة، مجالات التحسين، وتوصيات الإدارة للتطوير القيادي'
        : 'Strengths, areas for improvement, and administration recommendations for development',
    },
    {
      id: 'admin-notes',
      number: 16,
      title: isAr ? '١٦. ملاحظات الإدارة السرية (مغلق)' : '16. Private Admin Notes (closed)',
      shortTitle: isAr ? '١٦. ملاحظات الإدارة' : '16. Admin Notes (closed)',
      percentage: null,
      isClosed: true,
      icon: 'lock_person',
      description: isAr
        ? 'ملاحظات التقييم الإداري السري وملاحظات المدربين (مخفية بالكامل عن المتدرب)'
        : 'Confidential management evaluation notes and trainers observations (completely hidden from leader)',
    },
  ];

  const handleSaveDraft = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    const computedFullName = `${formData.name} ${formData.surname}`.trim() || formData.fullName;
    const updated: LeaderProfile = {
      ...formData,
      fullName: computedFullName,
      status: formData.status || 'Draft',
      completionPercentage: calculateProfileCompleteness(formData),
      updatedAt: new Date().toISOString().split('T')[0],
    };
    onSaveProfile(updated, false);
    const draftKey = `leap_wizard_draft_${profile.id}`;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ ...updated, lastDraftSavedAt: new Date().toISOString() }));
    } catch (err) {
      // ignore
    }
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setSaveSuccessMsg(`Draft saved successfully at ${nowStr}. You remain in edit mode.`);
  };

  const handleSaveAndUpdate = (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    const computedFullName = `${formData.name} ${formData.surname}`.trim() || formData.fullName;
    const updated: LeaderProfile = {
      ...formData,
      fullName: computedFullName,
      status: formData.status === 'Draft' ? 'Approved' : (formData.status || 'Approved'),
      completionPercentage: calculateProfileCompleteness(formData),
      updatedAt: new Date().toISOString().split('T')[0],
    };
    onSaveProfile(updated, false);
    const draftKey = `leap_wizard_draft_${profile.id}`;
    try {
      localStorage.removeItem(draftKey);
    } catch (err) {
      // ignore
    }
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setSaveSuccessMsg(`Profile updated successfully at ${nowStr}. You remain in edit mode.`);
  };

  const handleNextStep = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (currentStep < WIZARD_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 280, behavior: 'smooth' });
    } else {
      handleSubmit(e as React.FormEvent);
    }
  };

  const handlePrevStep = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 280, behavior: 'smooth' });
    }
  };

  const stepTrailRef = useRef<HTMLDivElement>(null);

  // Auto-save form state to localStorage every 30 seconds to prevent data loss
  useEffect(() => {
    const draftKey = `leap_wizard_draft_${profile.id}`;

    const saveDraftToLocalStorage = () => {
      try {
        const current = formDataRef.current;
        setIsAutoSaving(true);
        const computedFullName = `${current.name || ''} ${current.surname || ''}`.trim() || current.fullName;
        const draftPayload = {
          ...current,
          fullName: computedFullName,
          completionPercentage: calculateProfileCompleteness(current),
          lastDraftSavedAt: new Date().toISOString(),
        };
        localStorage.setItem(draftKey, JSON.stringify(draftPayload));
        const timeFormatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastAutoSavedTime(timeFormatted);
        setTimeout(() => setIsAutoSaving(false), 800);
      } catch (err) {
        console.warn('Auto-save to localStorage encountered an issue:', err);
        setIsAutoSaving(false);
      }
    };

    // Save initial draft snapshot if not already stored
    saveDraftToLocalStorage();

    // 30 seconds interval
    const interval = setInterval(saveDraftToLocalStorage, 30000);

    return () => {
      clearInterval(interval);
      // Perform a final flush on unmount
      try {
        const current = formDataRef.current;
        const computedFullName = `${current.name || ''} ${current.surname || ''}`.trim() || current.fullName;
        const draftPayload = {
          ...current,
          fullName: computedFullName,
          completionPercentage: calculateProfileCompleteness(current),
          lastDraftSavedAt: new Date().toISOString(),
        };
        localStorage.setItem(draftKey, JSON.stringify(draftPayload));
      } catch (err) {
        // ignore unmount storage errors
      }
    };
  }, [profile.id]);

  useEffect(() => {
    if (saveSuccessMsg) {
      const timer = setTimeout(() => {
        setSaveSuccessMsg('');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [saveSuccessMsg]);

  useEffect(() => {
    if (stepTrailRef.current) {
      const activeEl = stepTrailRef.current.querySelector('[data-active-step="true"]') as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [currentStep]);

  const handleJumpToStep = (stepIdx: number) => {
    setCurrentStep(stepIdx);
    window.scrollTo({ top: 280, behavior: 'smooth' });
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'name' || name === 'surname') {
        const newName = name === 'name' ? value : prev.name;
        const newSurname = name === 'surname' ? value : prev.surname;
        updated.fullName = `${newName} ${newSurname}`.trim();
      }
      return {
        ...updated,
        completionPercentage: calculateProfileCompleteness(updated),
      };
    });
  };

  const handleEducationChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      education: {
        ...prev.education,
        [name]: value,
      },
    }));
  };

  // Dynamic Training Courses
  const handleAddCourse = () => {
    setFormData((prev) => ({
      ...prev,
      trainingCourses: [
        ...(prev.trainingCourses || []),
        {
          id: `tc-${Date.now()}`,
          courseName: '',
          duration: '',
          organizer: '',
          year: new Date().getFullYear().toString(),
        },
      ],
    }));
  };

  const handleCourseChange = (id: string, field: keyof TrainingCourse, value: string) => {
    setFormData((prev) => ({
      ...prev,
      trainingCourses: (prev.trainingCourses || []).map((c) =>
        c.id === id ? { ...c, [field]: value } : c
      ),
    }));
  };

  const handleRemoveCourse = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      trainingCourses: (prev.trainingCourses || []).filter((c) => c.id !== id),
    }));
  };

  // Dynamic Work Experience
  const handleAddWork = () => {
    setFormData((prev) => ({
      ...prev,
      workExperiences: [
        ...(prev.workExperiences || []),
        {
          id: `wx-${Date.now()}`,
          jobTitle: '',
          workplace: '',
          jobDescription: '',
          startDate: '',
        },
      ],
    }));
  };

  const handleWorkChange = (id: string, field: keyof WorkExperience, value: string) => {
    setFormData((prev) => ({
      ...prev,
      workExperiences: (prev.workExperiences || []).map((w) =>
        w.id === id ? { ...w, [field]: value } : w
      ),
    }));
  };

  const handleRemoveWork = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      workExperiences: (prev.workExperiences || []).filter((w) => w.id !== id),
    }));
  };

  // Dynamic Leadership Experience
  const handleAddLeadership = () => {
    setFormData((prev) => ({
      ...prev,
      leadershipExperiences: [
        ...(prev.leadershipExperiences || []),
        {
          id: `lx-${Date.now()}`,
          title: '',
          description: '',
          date: '',
        },
      ],
    }));
  };

  const handleLeadershipChange = (
    id: string,
    field: keyof LeadershipExperienceItem,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      leadershipExperiences: (prev.leadershipExperiences || []).map((l) =>
        l.id === id ? { ...l, [field]: value } : l
      ),
    }));
  };

  const handleRemoveLeadership = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      leadershipExperiences: (prev.leadershipExperiences || []).filter((l) => l.id !== id),
    }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedBase64 = await compressImage(file, 500, 500, 0.8);
        setFormData((prev) => {
          const updated = { ...prev, photo: compressedBase64 };
          return {
            ...updated,
            completionPercentage: calculateProfileCompleteness(updated),
          };
        });
      } catch (err) {
        console.error('Failed to compress image:', err);
      }
    }
  };

  const handleDeletePhoto = () => {
    setFormData((prev) => {
      const updated = { ...prev, photo: '' };
      return {
        ...updated,
        completionPercentage: calculateProfileCompleteness(updated),
      };
    });
  };

  // Personal Identity & Reflection change handler
  const handleIdentityChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      personalIdentity: {
        ...prev.personalIdentity,
        [name]: value,
      },
      personalReflection: {
        ...prev.personalReflection,
        [name]: value,
      },
    }));
  };

  const handleReflectionNotesChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const { value } = e.target;
    setFormData((prev) => ({
      ...prev,
      personalReflection: {
        ...prev.personalReflection,
        personalReflectionNotes: value,
      },
    }));
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        alert('Please select a valid PDF file.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const resultUrl = reader.result as string;
        setFormData((prev) => ({
          ...prev,
          personalReflection: {
            ...prev.personalReflection,
            crystalTestPdfName: file.name,
            crystalTestPdfUrl: resultUrl,
          },
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePdf = () => {
    setFormData((prev) => ({
      ...prev,
      personalReflection: {
        ...prev.personalReflection,
        crystalTestPdfName: '',
        crystalTestPdfUrl: '',
      },
    }));
  };

  const handleSpiritualChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      spiritualGrowth: {
        ...prev.spiritualGrowth,
        [name]: value,
      },
    }));
  };

  const handleGrowthMapUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file (PNG, JPG, WEBP, etc.).');
        return;
      }
      try {
        const compressedBase64 = await compressImage(file, 800, 800, 0.8);
        if (compressedBase64) {
          setFormData((prev) => ({
            ...prev,
            spiritualGrowth: {
              ...prev.spiritualGrowth,
              spiritualGrowthMapName: file.name,
              spiritualGrowthMapUrl: compressedBase64,
            },
          }));
        }
      } catch (err) {
        console.warn('Failed to compress growth map image:', err);
      }
    }
  };

  const handleRemoveGrowthMap = () => {
    setFormData((prev) => ({
      ...prev,
      spiritualGrowth: {
        ...prev.spiritualGrowth,
        spiritualGrowthMapName: '',
        spiritualGrowthMapUrl: '',
      },
    }));
  };

  const handleStrategicChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      strategicAspect: {
        ...prev.strategicAspect,
        [name]: value,
      },
    }));
  };

  const handleSmartGoalsPdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        alert('Please select a valid PDF file.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const resultUrl = reader.result as string;
        setFormData((prev) => ({
          ...prev,
          strategicAspect: {
            ...prev.strategicAspect,
            smartGoalsPdfName: file.name,
            smartGoalsPdfUrl: resultUrl,
          },
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveSmartGoalsPdf = () => {
    setFormData((prev) => ({
      ...prev,
      strategicAspect: {
        ...prev.strategicAspect,
        smartGoalsPdfName: '',
        smartGoalsPdfUrl: '',
      },
    }));
  };

  const handleAcquiredChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      acquiredExperiences: {
        ...prev.acquiredExperiences,
        [name]: value,
      },
    }));
  };

  const handleTeamPerformanceChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      teamPerformance: {
        ...prev.teamPerformance,
        [name]: value,
      },
    }));
  };

  const handleEvaluationChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      personalLeadershipEvaluation: {
        ...prev.personalLeadershipEvaluation,
        [name]: value,
      },
    }));
  };

  const handlePerformanceMetricsChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      performanceMetrics: {
        ...prev.performanceMetrics,
        [name]: value,
      },
    }));
  };

  const handlePrivateAdminNotesChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      privateAdminNotes: {
        ...prev.privateAdminNotes,
        [name]: value,
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const computedFullName = `${formData.name} ${formData.surname}`.trim() || formData.fullName;
    const updated: LeaderProfile = {
      ...formData,
      fullName: computedFullName,
      status: 'Completed',
      completionPercentage: calculateProfileCompleteness(formData),
      updatedAt: new Date().toISOString().split('T')[0],
    };
    onSaveProfile(updated, false);
    // Clear draft from localStorage on final save/complete
    const draftKey = `leap_wizard_draft_${profile.id}`;
    try {
      localStorage.removeItem(draftKey);
    } catch (err) {
      // ignore
    }
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setSaveSuccessMsg(`Profile saved and completed at ${nowStr}. You remain in edit mode.`);
  };

  const currentCompletion = calculateProfileCompleteness(formData);
  const completenessBreakdown = getProfileCompletenessBreakdown(formData);

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-8 animate-fade-in font-['Be_Vietnam_Pro']">
      {/* Settings Header Banner */}
      <div className="relative bg-[#073D55] text-white p-6 md:p-8 rounded-2xl border-b-4 border-[#3AA5AF] overflow-hidden mb-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 min-h-[160px]">
        {/* Background Watermark */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none hidden md:flex items-center justify-center">
          <span className="material-symbols-outlined text-[180px] text-[#3AA5AF]">edit_square</span>
        </div>

        <div className="relative z-10 max-w-2xl">
          <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight font-['Cinzel'] tracking-tight">
            Leader Profile Information
          </h1>

          <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-medium mt-2">
            Structured in designated 16-section sequence with exact completion weights for <strong className="text-white">{formData.fullName || 'Leader'}</strong>.
          </p>
        </div>

        {/* Completion Widget & Auto-save status */}
        <div className="relative z-10 w-full md:w-80 bg-[#052b3c] border border-[#3AA5AF]/40 rounded-xl p-3.5 shadow-sm shrink-0">
          <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider mb-2">
            <span className="text-[#C0C0C0]">{isAr ? 'اكتمال الملف' : 'Profile Completion'}</span>
            <span className="text-[#3AA5AF] font-extrabold font-mono text-sm">{currentCompletion}%</span>
          </div>
          <div className="w-full h-2.5 bg-[#002638] rounded-full overflow-hidden border border-[#3AA5AF]/30">
            <div
              className="h-full bg-[#3AA5AF] transition-all duration-300 rounded-full"
              style={{ width: `${currentCompletion}%` }}
            />
          </div>
          <div className="mt-2 text-[10px] text-slate-300 font-medium flex justify-between items-center">
            <span>{isAr ? '١٢ قسماً أساسياً' : '12 Core Weighted Sections'}</span>
            <span className="text-teal-300 font-bold">{isAr ? '١٠٠٪ الهدف الكلي' : '100% Total Target'}</span>
          </div>

          {/* Auto-Save Live Status Indicator */}
          <div className="mt-2 pt-2 border-t border-[#3AA5AF]/20 flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-1.5 text-slate-300 font-medium">
              <span className={`w-2 h-2 rounded-full ${isAutoSaving ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`}></span>
              <span>{isAutoSaving ? (isAr ? 'جارٍ الحفظ التلقائي...' : 'Auto-saving draft...') : (isAr ? 'الحفظ التلقائي نشط (كل ٣٠ ث)' : 'Auto-save active (every 30s)')}</span>
            </div>
            {lastAutoSavedTime && (
              <span className="text-[#3AA5AF] font-mono font-semibold">
                {lastAutoSavedTime}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Floating Save Toast Notice */}
      <AnimatePresence>
        {saveSuccessMsg && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 p-4 bg-[#073D55] text-white border border-[#3AA5AF]/50 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 max-w-sm"
          >
            <span className="material-symbols-outlined text-lg text-[#3AA5AF]">check_circle</span>
            <span className="flex-1">{saveSuccessMsg}</span>
            <button
              type="button"
              onClick={() => setSaveSuccessMsg('')}
              className="text-[#3AA5AF] hover:text-white font-extrabold text-xs px-2 py-1 rounded bg-[#052b3c]"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phased Multi-Step Top Progression Navigation Bar */}
      <div className="bg-[#073D55] text-white rounded-2xl p-4 md:p-6 mb-8 shadow-xl border border-[#3AA5AF]/30 space-y-4">
        {/* Top Control Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-[#3AA5AF]/20 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3AA5AF] text-[#073D55] font-extrabold flex items-center justify-center text-lg shadow-sm">
              {WIZARD_STEPS[currentStep].number}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase tracking-widest font-bold text-[#3AA5AF] font-mono">
                  {isAr ? `القسم ${WIZARD_STEPS[currentStep].number} من ${WIZARD_STEPS.length}` : `Section ${WIZARD_STEPS[currentStep].number} of ${WIZARD_STEPS.length}`}
                </span>
                {WIZARD_STEPS[currentStep].percentage && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF] text-[#073D55] font-mono">
                    {isAr ? `الوزن: ${WIZARD_STEPS[currentStep].percentage}` : `Weight: ${WIZARD_STEPS[currentStep].percentage}`}
                  </span>
                )}
                {WIZARD_STEPS[currentStep].isClosed && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-400 text-[#073D55] uppercase tracking-wider">
                    {isAr ? 'مغلق / سري' : 'Closed / Private'}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-[#052b3c] text-[#3AA5AF] border border-[#3AA5AF]/30 uppercase">
                  {viewMode === 'phased'
                    ? (isAr ? 'نمط الأقسام المتسلسلة' : 'Phased Step Mode')
                    : (isAr ? 'نمط كل الأقسام' : 'All Sections Mode')}
                </span>
              </div>
              <h2 className="text-base md:text-lg font-bold text-white font-['Cinzel'] flex items-center gap-2 mt-0.5">
                <span className="material-symbols-outlined text-lg text-[#3AA5AF]">
                  {WIZARD_STEPS[currentStep].icon}
                </span>
                <span>{WIZARD_STEPS[currentStep].title}</span>
              </h2>
            </div>
          </div>

          {/* Quick Action Bar Buttons */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-start lg:justify-end">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'phased' ? 'all' : 'phased')}
              className="px-3 py-2 bg-[#052b3c] hover:bg-[#002638] text-[#3AA5AF] border border-[#3AA5AF]/40 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
              title={isAr ? 'تبديل طريقة العرض' : 'Toggle view mode'}
            >
              <span className="material-symbols-outlined text-sm">
                {viewMode === 'phased' ? 'view_agenda' : 'splitscreen'}
              </span>
              <span>
                {viewMode === 'phased'
                  ? (isAr ? 'عرض كافة الـ ١٦ قسماً' : 'Show All 16 Sections')
                  : (isAr ? 'نمط المراحل المتتالية' : 'Phased Mode')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-3.5 py-2 bg-[#052b3c] hover:bg-[#084a68] text-white border border-[#3AA5AF]/50 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
              title={isAr ? 'حفظ المسودة ومتابعة التعديل' : 'Save draft without leaving editor'}
            >
              <span className="material-symbols-outlined text-sm text-[#3AA5AF]">save_as</span>
              <span>{isAr ? 'حفظ مسودة' : 'Save Draft'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAndUpdate}
              className="px-3.5 py-2 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] font-extrabold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm"
              title={isAr ? 'حفظ كافة التغييرات وتحديث الملف فوراً' : 'Save all changes and update profile immediately'}
            >
              <span className="material-symbols-outlined text-sm">published_with_changes</span>
              <span>{isAr ? 'حفظ وتحديث الملف' : 'Save & Update'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrevStep}
              disabled={currentStep === 0 || viewMode === 'all'}
              className="px-3.5 py-2 bg-[#052b3c] disabled:opacity-40 hover:bg-[#084a68] text-white border border-[#3AA5AF]/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-sm">arrow_back</span>
              <span>{isAr ? 'السابق' : 'Previous'}</span>
            </button>

            <button
              type="button"
              onClick={handleNextStep}
              disabled={viewMode === 'all'}
              className="px-4 py-2 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] font-extrabold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-xs"
            >
              <span>
                {currentStep === WIZARD_STEPS.length - 1
                  ? (isAr ? 'حفظ وإنهاء' : 'Save & Complete')
                  : (isAr ? 'التالي' : 'Next')}
              </span>
              <span className="material-symbols-outlined text-sm">
                {currentStep === WIZARD_STEPS.length - 1 ? 'check_circle' : 'arrow_forward'}
              </span>
            </button>
          </div>
        </div>

        {/* Multi-Step Section Progression Trail */}
        <div ref={stepTrailRef} className="overflow-x-auto pb-2 dark-scrollbar scroll-smooth">
          <div className="flex items-center gap-1.5 min-w-max py-1 px-0.5">
            {WIZARD_STEPS.map((step, idx) => {
              const isActive = currentStep === idx;
              const isPassed = currentStep > idx;

              return (
                <React.Fragment key={step.id}>
                  <motion.button
                    type="button"
                    data-active-step={isActive}
                    onClick={() => handleJumpToStep(idx)}
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${
                      isActive
                        ? 'bg-[#3AA5AF] text-[#073D55] border-white shadow-md font-extrabold'
                        : isPassed
                        ? 'bg-[#052b3c] text-teal-200 border-[#3AA5AF]/40 hover:bg-[#0a394f]'
                        : 'bg-[#052b3c]/60 text-slate-400 border-white/10 hover:bg-[#052b3c] hover:text-white'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full text-[9px] font-mono flex items-center justify-center font-bold ${
                        isActive
                          ? 'bg-[#073D55] text-[#3AA5AF]'
                          : isPassed
                          ? 'bg-[#3AA5AF] text-[#073D55]'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {isPassed ? '✓' : step.number}
                    </span>
                    <span className="text-[11px]">{step.shortTitle}</span>
                    {step.percentage && (
                      <span className={`text-[9px] px-1 py-0.2 rounded font-mono font-extrabold ${isActive ? 'bg-[#073D55] text-teal-200' : 'bg-white/15 text-teal-300'}`}>
                        {step.percentage}
                      </span>
                    )}
                  </motion.button>

                  {idx < WIZARD_STEPS.length - 1 && (
                    <span className="material-symbols-outlined text-[13px] text-[#3AA5AF] opacity-60 select-none">
                      chevron_right
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Settings Form */}
      <div className="bg-white border border-[#3AA5AF]/20 rounded-2xl p-6 md:p-8 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={viewMode === 'all' ? 'all-sections' : `wizard-step-${currentStep}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
          
          {/* ========================================================================= */}
          {/* 1. PERSONAL CREDENTIALS (1%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 0) && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span className="material-symbols-outlined text-base">account_circle</span>
                1. Personal Credentials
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
                      alt="Leader Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <GhostAvatar gender={formData.gender} className="w-full h-full" />
                  )}

                  {/* Hover Actions Bar */}
                  <div className="absolute inset-0 bg-[#073D55]/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-xs">
                    <label
                      title={isAr ? "تحميل صورة جديدة" : "Upload Photo"}
                      className="cursor-pointer bg-[#3AA5AF] hover:bg-[#2e8891] text-white w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110 border-2 border-white"
                    >
                      <span className="material-symbols-outlined text-lg font-bold">photo_camera</span>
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
                        title={isAr ? "حذف الصورة والعودة للرمز التلقائي" : "Delete photo (revert to ghost avatar)"}
                        className="cursor-pointer bg-red-600 hover:bg-red-700 text-white w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110 border-2 border-white"
                      >
                        <span className="material-symbols-outlined text-lg">delete</span>
                      </button>
                    )}
                  </div>

                  {/* Non-hover indicator buttons */}
                  <div className="absolute bottom-2 right-2 flex items-center gap-1 group-hover:hidden">
                    <label
                      title="Upload Photo"
                      className="cursor-pointer bg-[#3AA5AF] text-[#073D55] w-7 h-7 rounded-full flex items-center justify-center shadow-md border border-white"
                    >
                      <span className="material-symbols-outlined text-sm font-bold">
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
                      <button
                        type="button"
                        onClick={handleDeletePhoto}
                        title="Remove photo"
                        className="cursor-pointer bg-red-500 text-white w-7 h-7 rounded-full flex items-center justify-center shadow-md border border-white"
                      >
                        <span className="material-symbols-outlined text-xs">delete</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-1.5 text-center">
                  <span className="text-[10px] font-semibold text-[#778C8E]">
                    {formData.photo && formData.photo.trim() !== ''
                      ? (isAr ? 'صورة شخصية مخصصة' : 'Custom Photo Uploaded')
                      : (isAr ? `رمز افتراضي (${formData.gender === 'Female' ? 'أنثى' : 'ذكر'})` : `Default ${formData.gender || 'Male'} Ghost`)}
                  </span>
                </div>
              </div>

              {/* Names & Gender */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                    * Name (First Name)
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
                    * Surname (Last Name)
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
                    * Father Name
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
                    * Mother Name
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
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                    * Gender
                  </label>
                  <select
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
                    * National ID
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
                  * Birth Location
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
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  * Birth Date
                </label>
                <input
                  type="date"
                  name="birthDate"
                  value={formData.birthDate}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  * City
                </label>
                <select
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
                  * Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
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
                  Residential Address
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="e.g. Al-Aziziyah District"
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
                <span className="material-symbols-outlined text-base">format_quote</span>
                2. Philosophy & Model
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 4%
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1">
                  Guiding Leadership Quote or Verse
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium mb-2">
                  A verse or quote that guides your leadership journey.
                </p>
                <textarea
                  name="leadershipQuote"
                  rows={4}
                  value={formData.leadershipQuote || ''}
                  onChange={handleInputChange}
                  placeholder="e.g. 'The greatest among you shall be your servant.' — Matthew 23:11"
                  className="w-full p-3 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1">
                  Leadership Role Model
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium mb-2">
                  A leadership role model you look up to.
                </p>
                <textarea
                  name="leadershipRoleModel"
                  rows={4}
                  value={formData.leadershipRoleModel || ''}
                  onChange={handleInputChange}
                  placeholder="e.g. Dr. Paul Brand, Nehemiah, Mother Teresa — Resilient and visionary community leadership..."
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
                <span className="material-symbols-outlined text-base">school</span>
                3. Education
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 5%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  Academic Qualification (Degree)
                </label>
                <select
                  name="academicQualification"
                  value={formData.education?.academicQualification || "Bachelor's Degree"}
                  onChange={handleEducationChange}
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:outline-none focus:border-[#3AA5AF]"
                >
                  <option value="High School Diploma">High School Diploma</option>
                  <option value="Associate Degree / Diploma">Associate Degree / Diploma</option>
                  <option value="Bachelor's Degree">Bachelor's Degree</option>
                  <option value="Master's Degree">Master's Degree</option>
                  <option value="PhD / Doctorate">PhD / Doctorate</option>
                  <option value="Professional Certification">Professional Certification</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  Field of Study / Major
                </label>
                <input
                  type="text"
                  name="fieldOfStudy"
                  value={formData.education?.fieldOfStudy || ''}
                  onChange={handleEducationChange}
                  placeholder="e.g. Civil Engineering"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] mb-1.5">
                  Academic Year / University
                </label>
                <input
                  type="text"
                  name="academicYear"
                  value={formData.education?.academicYear || ''}
                  onChange={handleEducationChange}
                  placeholder="e.g. 2022 (Aleppo University)"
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
                <span className="material-symbols-outlined text-base">work</span>
                4. Work Experience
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
                      Work Experience Record
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveWork(work.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 px-2 py-1 rounded bg-red-50"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        Job Title
                      </label>
                      <input
                        type="text"
                        value={work.jobTitle}
                        onChange={(e) => handleWorkChange(work.id, 'jobTitle', e.target.value)}
                        placeholder="e.g. Senior Project Manager"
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
                        placeholder="e.g. Aleppo Relief & Development"
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        Start Date / Period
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
                        Job Description
                      </label>
                      <textarea
                        rows={2}
                        value={work.jobDescription}
                        onChange={(e) => handleWorkChange(work.id, 'jobDescription', e.target.value)}
                        placeholder="Key responsibilities and daily accomplishments..."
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
                <span className="material-symbols-outlined text-base text-[#3AA5AF]">add_circle</span>
                <span>+ Add Work Experience Entry</span>
              </button>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 5. TRAINING AND CERTS (5%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 4) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span className="material-symbols-outlined text-base">workspace_premium</span>
                5. Training and Certs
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
                      <span className="material-symbols-outlined text-sm">delete</span>
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        Course Name
                      </label>
                      <input
                        type="text"
                        value={course.courseName}
                        onChange={(e) => handleCourseChange(course.id, 'courseName', e.target.value)}
                        placeholder="e.g. Agile Project Leadership"
                        className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        Organizing Entity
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
                <span className="material-symbols-outlined text-base text-[#3AA5AF]">add_circle</span>
                <span>+ Add Training Course / Certificate</span>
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
                <span className="material-symbols-outlined text-base">groups</span>
                6. Leadership Roles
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
                      Leadership Role Record
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveLeadership(exp.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1 px-2 py-1 rounded bg-red-50"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-[#073D55] uppercase mb-1">
                        Leadership Role / Position
                      </label>
                      <input
                        type="text"
                        value={exp.title}
                        onChange={(e) => handleLeadershipChange(exp.id, 'title', e.target.value)}
                        placeholder="e.g. Youth Initiative Coordinator"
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
                        Role Description & Impact
                      </label>
                      <textarea
                        rows={2}
                        value={exp.description}
                        onChange={(e) => handleLeadershipChange(exp.id, 'description', e.target.value)}
                        placeholder="Description of duties, team size, and community outcomes..."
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
                <span className="material-symbols-outlined text-base text-[#3AA5AF]">add_circle</span>
                <span>+ Add Leadership Role Entry</span>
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
                <span className="material-symbols-outlined text-base">badge</span>
                7. Personal Identity
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 15%
              </span>
            </div>

            <div className="space-y-5">
              {/* Who Am I */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Who Am I (Definition of Myself & Core Traits)
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  My definition of myself and the core traits I possess as a leader.
                </p>
                <textarea
                  name="whoAmI"
                  rows={3}
                  value={formData.personalIdentity?.whoAmI || formData.personalReflection?.whoAmI || ''}
                  onChange={handleIdentityChange}
                  placeholder="I am a resilient and driven servant leader who believes in..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Current Area of Leadership */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Current Area of Leadership
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The current leadership or service roles and responsibilities I hold.
                </p>
                <textarea
                  name="currentAreaOfLeadership"
                  rows={2}
                  value={formData.personalIdentity?.currentAreaOfLeadership || formData.personalReflection?.currentAreaOfLeadership || ''}
                  onChange={handleIdentityChange}
                  placeholder="e.g. Leading youth operations, directing community restoration workshops..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Leadership Evolution */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Leadership Evolution
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  How did I view leadership previously? And how has my understanding evolved through training and practice?
                </p>
                <textarea
                  name="leadershipEvolution"
                  rows={3}
                  value={formData.personalIdentity?.leadershipEvolution || formData.personalReflection?.leadershipEvolution || ''}
                  onChange={handleIdentityChange}
                  placeholder="Previously I viewed leadership as authority; now I realize it is empowering others and serving..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Personal Values Test & Cross-Referenced */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    Personal Values Test Results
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
                    Personal Values Cross-Referenced
                  </label>
                  <textarea
                    name="personalValuesCrossReferenced"
                    rows={2}
                    value={formData.personalIdentity?.personalValuesCrossReferenced || formData.personalReflection?.personalValuesCrossReferenced || ''}
                    onChange={handleIdentityChange}
                    placeholder="e.g. Service, Authentic Humility, Continuous Growth"
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>
              </div>

              {/* Distinguishing Traits */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Distinguishing Leadership Traits
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The leadership traits I discovered during the training.
                </p>
                <textarea
                  name="distinguishingTraits"
                  rows={2}
                  value={formData.personalIdentity?.distinguishingTraits || formData.personalReflection?.distinguishingTraits || ''}
                  onChange={handleIdentityChange}
                  placeholder="e.g. Calm under pressure, structured problem solver, empathetic active listener..."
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
                <span className="material-symbols-outlined text-base">auto_awesome</span>
                8. Spiritual Growth
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 15%
              </span>
            </div>

            <div className="space-y-5">
              {/* Spiritual Gifts */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Spiritual Gifts
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The gifts I believe God has granted me to serve others and build the church and community.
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
                  Spiritual Mission (SHAPE Training)
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The spiritual mission I was able to define after completing the SHAPE training.
                </p>
                <textarea
                  name="spiritualMission"
                  rows={3}
                  value={formData.spiritualGrowth?.spiritualMission || ''}
                  onChange={handleSpiritualChange}
                  placeholder="e.g. To cultivate servant leadership in youth through authentic mentorship..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Christian Leader Studied */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Christian Leader Studied & Key Takeaways
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The name of the figure I studied and what they added to my perspective and life.
                </p>
                <textarea
                  name="christianLeaderStudied"
                  rows={3}
                  value={formData.spiritualGrowth?.christianLeaderStudied || ''}
                  onChange={handleSpiritualChange}
                  placeholder="e.g. Nehemiah — Strategic vision, prayerful endurance, and practical community restoration..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* Spiritual Growth Map Image Upload */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Spiritual Growth Map (Image Attachment)
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  Visual roadmap illustration of personal spiritual milestones and growth steps.
                </p>

                {formData.spiritualGrowth?.spiritualGrowthMapUrl ? (
                  <div className="flex items-center gap-4 p-3 bg-white rounded-lg border border-[#073D55]/15">
                    <img
                      src={formData.spiritualGrowth.spiritualGrowthMapUrl}
                      alt="Growth Map"
                      className="w-16 h-16 object-cover rounded-lg border"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#073D55] truncate">
                        {formData.spiritualGrowth.spiritualGrowthMapName || 'Growth_Map_Image.jpg'}
                      </p>
                      <p className="text-[10px] text-emerald-600 font-bold">Image Attached</p>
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
                    <span className="material-symbols-outlined text-base text-[#3AA5AF]">upload</span>
                    <span>Upload Spiritual Growth Map Image</span>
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
                <span className="material-symbols-outlined text-base">diversity_3</span>
                9. Team Performance
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 15%
              </span>
            </div>

            <div className="space-y-5">
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  The Initiative I am Working On
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The name of the initiative and a clear description of its community objectives.
                </p>
                <textarea
                  name="initiativeNameAndDescription"
                  rows={3}
                  value={formData.teamPerformance?.initiativeNameAndDescription || ''}
                  onChange={handleTeamPerformanceChange}
                  placeholder="e.g. Aleppo Community Youth Restoration Guild — Project engaging youth volunteers..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  My Role in this Initiative
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The specific role and functional duties I undertake within the initiative.
                </p>
                <textarea
                  name="roleInInitiative"
                  rows={2}
                  value={formData.teamPerformance?.roleInInitiative || ''}
                  onChange={handleTeamPerformanceChange}
                  placeholder="e.g. Initiative Lead & Operations Director — Coordinating site logistics..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  What this Initiative Added to Me Personally
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  Reflect on the personal growth, team lessons, and impact this initiative provided.
                </p>
                <textarea
                  name="personalImpactAdded"
                  rows={3}
                  value={formData.teamPerformance?.personalImpactAdded || ''}
                  onChange={handleTeamPerformanceChange}
                  placeholder="e.g. Strengthened my ability to lead interdisciplinary teams and negotiate community consensus..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>
            </div>
          </div>
          )}

          {/* ========================================================================= */}
          {/* 10. THE STRATEGIC ASPECT (15%) */}
          {/* ========================================================================= */}
          {(viewMode === 'all' || currentStep === 9) && (
          <div className="space-y-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#073D55]/10 mb-6">
              <h2 className="text-xs font-bold font-['Cinzel'] text-[#3AA5AF] uppercase tracking-widest flex items-center gap-2">
                <span className="material-symbols-outlined text-base">ads_click</span>
                10. The Strategic Aspect
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 15%
              </span>
            </div>

            <div className="space-y-5">
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Target Audience for the Spiritual Mission
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The specific group I seek to serve through my mission and leadership.
                </p>
                <textarea
                  name="targetAudience"
                  rows={2}
                  value={formData.strategicAspect?.targetAudience || ''}
                  onChange={handleStrategicChange}
                  placeholder="e.g. Syrian youth, young engineers, and emerging community builders..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Practical Application
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The actionable steps I have taken to apply my spiritual mission in reality so far.
                </p>
                <textarea
                  name="practicalApplication"
                  rows={3}
                  value={formData.strategicAspect?.practicalApplication || ''}
                  onChange={handleStrategicChange}
                  placeholder="1. Conducted 6 youth leadership circles.\n2. Built community shelter workshops.\n3. Mentored 15 rising engineers."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Personal Leadership Vision
                </label>
                <p className="text-[11px] text-[#778C8E] font-medium">
                  The enduring impact I desire to achieve through my leadership and service.
                </p>
                <textarea
                  name="personalLeadershipVision"
                  rows={3}
                  value={formData.strategicAspect?.personalLeadershipVision || ''}
                  onChange={handleStrategicChange}
                  placeholder="To foster a generation of resilient Syrian servant leaders who rebuild communities with integrity..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              {/* SMART Goals PDF Attachment */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Personal SMART Goals (PDF Attachment)
                </label>

                {formData.strategicAspect?.smartGoalsPdfName ? (
                  <div className="flex items-center gap-4 p-3 bg-white rounded-lg border border-[#073D55]/15">
                    <span className="material-symbols-outlined text-2xl text-red-500">picture_as_pdf</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#073D55] truncate">
                        {formData.strategicAspect.smartGoalsPdfName}
                      </p>
                      <p className="text-[10px] text-emerald-600 font-bold">PDF Attached</p>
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
                    <span className="material-symbols-outlined text-base text-[#3AA5AF]">upload_file</span>
                    <span>Upload Personal SMART Goals PDF Document</span>
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleSmartGoalsPdfUpload}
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
                <span className="material-symbols-outlined text-base">stars</span>
                11. Acquired Experiences
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 10%
              </span>
            </div>

            <div className="space-y-5">
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Acquired Experiences (Current & Future Potential)
                </label>
                <textarea
                  name="acquiredExperiences"
                  rows={2}
                  value={formData.acquiredExperiences?.acquiredExperiences || ''}
                  onChange={handleAcquiredChange}
                  placeholder="Core growth insights and potential leadership avenues..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    Skills Acquired During Program
                  </label>
                  <textarea
                    name="acquiredSkillsDuringProgram"
                    rows={3}
                    value={formData.acquiredExperiences?.acquiredSkillsDuringProgram || ''}
                    onChange={handleAcquiredChange}
                    placeholder="e.g. Strategic decision-making, adaptive team management, public speaking..."
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    Pre-Existing Personal Skills
                  </label>
                  <textarea
                    name="preExistingPersonalSkills"
                    rows={3}
                    value={formData.acquiredExperiences?.preExistingPersonalSkills || ''}
                    onChange={handleAcquiredChange}
                    placeholder="e.g. Engineering design, quantitative analysis, active listening..."
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Personal Turning Point During Program
                </label>
                <textarea
                  name="turningPoint"
                  rows={2}
                  value={formData.acquiredExperiences?.turningPoint || ''}
                  onChange={handleAcquiredChange}
                  placeholder="A defining breakthrough or moment of clarity during the training..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    Impactful Leadership Situations
                  </label>
                  <textarea
                    name="impactfulLeadershipSituations"
                    rows={2}
                    value={formData.acquiredExperiences?.impactfulLeadershipSituations || ''}
                    onChange={handleAcquiredChange}
                    placeholder="Describe a leadership challenge where you achieved significant impact..."
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    Favorite Moments in Program
                  </label>
                  <textarea
                    name="bestMomentsDuringProgram"
                    rows={2}
                    value={formData.acquiredExperiences?.bestMomentsDuringProgram || ''}
                    onChange={handleAcquiredChange}
                    placeholder="Cherished memories, bonding retreats, breakthrough discussions..."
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
                  <span className="material-symbols-outlined text-base">psychology</span>
                  12. Personal Reflection (closed)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[11px]">lock</span>
                  <span>Closed / Mentors & Leader Only</span>
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3AA5AF]/15 text-[#073D55] border border-[#3AA5AF]/40 font-mono">
                Weight: 5%
              </span>
            </div>

            <div className="bg-amber-50/50 p-4 md:p-5 rounded-xl border border-amber-200/80 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-2">
                <span className="material-symbols-outlined text-sm text-amber-700">lock_open</span>
                <span>Confidential Personal Reflection & Self-Evaluation Notes</span>
              </label>
              <p className="text-[11px] text-[#778C8E] font-medium leading-relaxed">
                A private, closed space for the leader to record introspective reflections, personal takeaways from mentor discussions, internal growth breakthroughs, and vulnerable areas of leadership transformation.
              </p>
              <textarea
                name="personalReflectionNotes"
                rows={5}
                value={formData.personalReflection?.personalReflectionNotes || ''}
                onChange={handleReflectionNotesChange}
                placeholder="Record your closed personal reflections, introspective takeaways, and mentor-guided self-evaluations here..."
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
                <span className="material-symbols-outlined text-base">analytics</span>
                13. Self-Discovery & Assessments
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-300">
                Psychometric Tools
              </span>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    DISC Personality Description
                  </label>
                  <p className="text-[11px] text-[#778C8E] font-medium">
                    Brief description of the leader's personality based on DISC test.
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
                    placeholder="e.g. High 'D' with strong 'C': Decisive, goal-directed, yet committed to detail..."
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                    DISC Personality Analysis
                  </label>
                  <p className="text-[11px] text-[#778C8E] font-medium">
                    Personal analysis of personality type and group dynamic tendencies.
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
                    placeholder="e.g. My personality thrives in structured problem solving while actively listening..."
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                  />
                </div>
              </div>

              {/* Crystal Test PDF Upload */}
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55]">
                  Crystal Personality Assessment (PDF Attachment)
                </label>

                {formData.personalReflection?.crystalTestPdfName ? (
                  <div className="flex items-center gap-4 p-3 bg-white rounded-lg border border-[#073D55]/15">
                    <span className="material-symbols-outlined text-2xl text-red-500">picture_as_pdf</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#073D55] truncate">
                        {formData.personalReflection.crystalTestPdfName}
                      </p>
                      <p className="text-[10px] text-emerald-600 font-bold">PDF Attached</p>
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
                    <span className="material-symbols-outlined text-base text-[#3AA5AF]">upload_file</span>
                    <span>Upload Crystal Personality Report PDF</span>
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handlePdfUpload}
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
                  <span className="material-symbols-outlined text-base">fact_check</span>
                  14. Attendance & Performance (closed)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-teal-100 text-teal-900 border border-teal-300 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[11px]">lock</span>
                  <span>Admin & Profile Owner Only</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-teal-50/40 p-5 rounded-2xl border border-teal-200/80">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-teal-700">percent</span>
                  <span>Attendance Rate %</span>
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
                  <span className="material-symbols-outlined text-sm text-teal-700">event_available</span>
                  <span>Annual Leaves</span>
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
                  <span className="material-symbols-outlined text-sm text-teal-700">grade</span>
                  <span>Task Grades & Milestone Evaluations</span>
                </label>
                <textarea
                  name="taskGrades"
                  rows={2}
                  value={formData.performanceMetrics?.taskGrades || ''}
                  onChange={handlePerformanceMetricsChange}
                  placeholder="e.g. A+ (96% Average) — Outstanding completion on initiative milestones"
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
                  <span className="material-symbols-outlined text-base">verified_user</span>
                  15. Personal Leadership Evaluation (closed)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[11px]">lock</span>
                  <span>Private Section</span>
                </span>
              </div>
            </div>

            <div className="space-y-5">
              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-emerald-600">thumb_up</span>
                  <span>Key Strengths</span>
                </label>
                <textarea
                  name="strengths"
                  rows={3}
                  value={formData.personalLeadershipEvaluation?.strengths || ''}
                  onChange={handleEvaluationChange}
                  placeholder="Describe key strengths that assist in leadership and making an impact..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/15 space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-amber-600">trending_up</span>
                  <span>Areas for Improvement</span>
                </label>
                <textarea
                  name="areasForImprovement"
                  rows={3}
                  value={formData.personalLeadershipEvaluation?.areasForImprovement || ''}
                  onChange={handleEvaluationChange}
                  placeholder="Aspects that need development, habits being strengthened..."
                  className="w-full p-3 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-[#3AA5AF] mt-1"
                />
              </div>

              <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#073D55] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm text-amber-700">admin_panel_settings</span>
                    <span>Administration Recommendations for Development</span>
                  </label>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200/80 text-amber-900 border border-amber-300">
                    Admin Provided
                  </span>
                </div>
                <textarea
                  name="adminRecommendations"
                  rows={3}
                  value={formData.personalLeadershipEvaluation?.adminRecommendations || ''}
                  onChange={handleEvaluationChange}
                  placeholder="Recommendations provided by administration for growth and impact..."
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
                  <span className="material-symbols-outlined text-base">lock_person</span>
                  16. Private Admin Notes (closed)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-slate-800 text-amber-400 border border-slate-700 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[11px]">visibility_off</span>
                  <span>Management & Trainers Only</span>
                </span>
              </div>
            </div>

            <div className="bg-slate-50/95 rounded-2xl border border-slate-300 p-5 md:p-6 space-y-5">
              {/* Admin Notes & Evaluation Results */}
              <div className="bg-purple-50/80 p-4 rounded-xl border border-purple-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-purple-950 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm text-purple-700">admin_panel_settings</span>
                    <span>Admin Notes & Evaluation Results (Management Only)</span>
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
                    placeholder="Official administration evaluation notes and scores..."
                    className="w-full p-3 bg-white border border-purple-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-purple-600 mt-1"
                  />
                ) : (
                  <div className="p-3 bg-white/70 border border-purple-200 rounded-lg text-xs text-purple-900 font-medium italic flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-purple-500">lock</span>
                    <span>Admin evaluation notes are reserved for Program and Center Management.</span>
                  </div>
                )}
              </div>

              {/* Trainers' Notes */}
              <div className="bg-blue-50/80 p-4 rounded-xl border border-blue-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-blue-950 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm text-blue-700">clinical_notes</span>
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
                    placeholder="Trainer observations, progress notes, and coaching feedback..."
                    className="w-full p-3 bg-white border border-blue-300 rounded-lg text-xs text-[#073D55] font-semibold focus:outline-none focus:border-blue-600 mt-1"
                  />
                ) : (
                  <div className="p-3 bg-white/70 border border-blue-200 rounded-lg text-xs text-blue-900 font-medium italic flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-blue-500">lock</span>
                    <span>Trainer observations are accessible to appointed trainers and administrators.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          )}

            </motion.div>
          </AnimatePresence>

          {/* Form Bottom Action Controls */}
          <div className="pt-6 border-t border-[#073D55]/10 flex flex-col sm:flex-row justify-between items-center gap-3">
            <div>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="w-full sm:w-auto px-5 py-2.5 border border-[#073D55]/30 text-[#073D55] rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-[#F4FAFC]"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-4 py-2.5 border border-[#3AA5AF] text-[#073D55] hover:bg-[#E6F4F6] rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5"
                title="Save changes without leaving wizard"
              >
                <span className="material-symbols-outlined text-sm">draft</span>
                <span>Save Draft</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAndUpdate}
                className="px-5 py-2.5 bg-[#3AA5AF] text-[#073D55] hover:bg-[#4cbcc7] rounded-lg text-xs font-bold uppercase tracking-wider transition-colors shadow-sm flex items-center gap-1.5"
                title="Save all changes and update profile now"
              >
                <span className="material-symbols-outlined text-sm">published_with_changes</span>
                <span>Save & Update Profile</span>
              </button>

              {viewMode === 'phased' && currentStep > 0 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-4 py-2.5 border border-[#073D55]/20 text-[#073D55] hover:bg-[#F4FAFC] rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm">west</span>
                  <span>Previous</span>
                </button>
              )}

              {viewMode === 'phased' && currentStep < WIZARD_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-5 py-2.5 bg-[#073D55] text-white hover:bg-[#0a5272] rounded-lg text-xs font-bold uppercase tracking-wider transition-colors shadow-sm flex items-center gap-1.5"
                >
                  <span>Next Step</span>
                  <span className="material-symbols-outlined text-sm">east</span>
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#3AA5AF] text-[#073D55] rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-[#4cbcc7] transition-colors shadow-sm flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-sm">save</span>
                  <span>Save & Complete Profile</span>
                </button>
              )}
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};
