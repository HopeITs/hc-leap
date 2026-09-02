import React, { useState, useEffect, useRef } from 'react';
import {navigationGuard} from '../utils/navigationGuard';
import { motion, AnimatePresence } from 'motion/react';
import { CityOption, GenderOption, LeaderProfile, TrainingCourse, WorkExperience, LeadershipExperienceItem, UserRole } from '../types';
import { compressImage } from '../utils/imageCompressor';
import { uploadPdf } from '../utils/attachmentApi';
import { calculateProfileCompleteness, getProfileCompletenessBreakdown } from '../utils/completeness';
import { useLanguage } from '../context/LanguageContext';
import { WizardSectionsIdentity } from './WizardSectionsIdentity';
import { WizardSectionsLeadership } from './WizardSectionsLeadership';
import { WizardSectionsAssessment } from './WizardSectionsAssessment';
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
  onSaveProfile: (updatedProfile: LeaderProfile, completeAndNavigate?: boolean) => Promise<void>;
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

  // Sensitive records and drafts never persist in browser storage.
  const [formData, setFormData] = useState<LeaderProfile>(() => {
    return {
      ...profile,
      name: profile.name || profile.fullName?.split(' ')[0] || '',
      surname: profile.surname || profile.fullName?.split(' ').slice(1).join(' ') || '',
      fatherName: profile.fatherName || '',
      motherName: profile.motherName || '',
      birthLocation: profile.birthLocation || '',
      birthDate: profile.birthDate || '',
      gender: profile.gender || 'Male',
      address: profile.address || '',
      city: profile.city || 'Aleppo',
      email: profile.email || '',
      photo: profile.photo || '',
      nationalId: profile.nationalId || '',
      mobileWhatsapp: profile.mobileWhatsapp || '',
      executiveBiography: profile.executiveBiography || '',
      education: profile.education || {
        academicQualification: '',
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
        personalReflectionNotes: profile.personalReflection?.personalReflectionNotes || '',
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
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'phased' | 'all'>('phased');

  const savedFormSnapshot = useRef(JSON.stringify(formData));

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

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [saveError, setSaveError] = useState('');
  const saveLock = useRef(false);
  const [leaveRequest, setLeaveRequest] = useState<(() => void) | null>(null);
  const leaveDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (leaveRequest) leaveDialog.current?.showModal(); else leaveDialog.current?.close(); }, [leaveRequest]);
  useEffect(() => navigationGuard.register(proceed => {
    if(saveLock.current) { setSaveError(isAr ? 'انتظر انتهاء الحفظ قبل المغادرة.' : 'Wait for the save to finish before leaving.'); return false; }
    const snapshot=JSON.stringify(formData);
    if(snapshot===savedFormSnapshot.current) return true;
    setLeaveRequest(() => proceed);
    return false;
  }),[formData,isAr]);
  const commitProfile = async () => {
    if (saveLock.current) return;
    saveLock.current = true; setIsSaving(true); setSaveError(''); setSaveSuccessMsg('');
    try {
      await onSaveProfile({ ...formData, status: profile.status }, false);
      savedFormSnapshot.current = JSON.stringify(formData);
      setSaveSuccessMsg(isAr ? 'تم حفظ الملف على الخادم.' : 'Profile saved on the server.');
    } catch (error) { setSaveError(error instanceof Error ? error.message : 'Save failed. Your changes have not been saved.'); }
    finally { saveLock.current = false; setIsSaving(false); }
  };
  const handleSaveDraft = (e?: React.MouseEvent) => { e?.preventDefault(); void commitProfile(); };
  const handleSaveAndUpdate = (e?: React.SyntheticEvent) => { e?.preventDefault(); void commitProfile(); };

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

  useEffect(() => {
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      if (JSON.stringify(formData) !== savedFormSnapshot.current) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [formData, profile]);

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

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSaveError(''); setIsUploadingPdf(true);
      try {
        const stored = await uploadPdf(profile.id, 'crystal_assessment', file);
        setFormData((prev) => ({
          ...prev,
          personalReflection: {
            ...prev.personalReflection,
            crystalTestPdfName: stored.name,
            crystalTestPdfUrl: stored.url,
          },
        }));
      } catch (error) { setSaveError(error instanceof Error ? error.message : 'The PDF could not be uploaded.'); }
      finally { setIsUploadingPdf(false); e.target.value=''; }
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

  const handleSmartGoalsPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSaveError(''); setIsUploadingPdf(true);
      try {
        const stored = await uploadPdf(profile.id, 'smart_goals', file);
        setFormData((prev) => ({
          ...prev,
          strategicAspect: {
            ...prev.strategicAspect,
            smartGoalsPdfName: stored.name,
            smartGoalsPdfUrl: stored.url,
          },
        }));
      } catch (error) { setSaveError(error instanceof Error ? error.message : 'The PDF could not be uploaded.'); }
      finally { setIsUploadingPdf(false); e.target.value=''; }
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

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); void commitProfile(); };

  const currentCompletion = calculateProfileCompleteness(formData);
  const completenessBreakdown = getProfileCompletenessBreakdown(formData);

  return (
    <div className="max-w-[1280px] 2xl:max-w-[1600px] mx-auto px-4 md:px-8 py-8 animate-fade-in font-['Be_Vietnam_Pro']">
      <dialog ref={leaveDialog} aria-labelledby="leave-editor-title" aria-describedby="leave-editor-description"
        onCancel={event => { event.preventDefault(); setLeaveRequest(null); }}
        className="m-auto w-[calc(100%_-_2rem)] max-w-md rounded-2xl border border-slate-300 p-6 shadow-xl backdrop:bg-black/50">
        <h2 id="leave-editor-title" className="text-lg font-bold">{isAr ? 'تغييرات غير محفوظة' : 'Unsaved changes'}</h2>
        <p id="leave-editor-description" className="my-4 text-sm">{isAr ? 'احفظ التغييرات قبل المغادرة أو تخلّ عنها.' : 'Save your changes before leaving, or discard them.'}</p>
        <div className="flex flex-wrap gap-3">
          <button autoFocus type="button" onClick={() => setLeaveRequest(null)} className="rounded-lg bg-[#073D55] text-white px-4 py-2">
            {isAr ? 'متابعة التعديل' : 'Keep editing'}
          </button>
          <button type="button" onClick={() => {
            savedFormSnapshot.current = JSON.stringify(formData);
            const proceed = leaveRequest;
            setLeaveRequest(null);
            proceed?.();
          }} className="rounded-lg border border-red-400 text-red-800 px-4 py-2">
            {isAr ? 'تجاهل التغييرات والمغادرة' : 'Discard changes and leave'}
          </button>
        </div>
      </dialog>
      {saveError && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-800">{saveError}</p>}
      {isSaving && <p role="status" className="p-2 text-center">Saving securely… / جارٍ الحفظ</p>}
      {/* Settings Header Banner */}
      <div className="relative bg-[#073D55] text-white p-6 md:p-8 rounded-2xl border-b-4 border-[#3AA5AF] overflow-hidden mb-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 min-h-[160px]">
        {/* Background Watermark */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none hidden md:flex items-center justify-center">
          <span aria-hidden="true" className="material-symbols-outlined text-[180px] text-[#3AA5AF]">edit_square</span>
        </div>

        <div className="relative z-10 max-w-2xl">
          {/* The page already has its own h1; this is the panel's title, so h2. Two h1
              elements leave a screen reader with no single answer to "what is this page". */}
          <h2 className="text-2xl md:text-3xl font-extrabold text-white leading-tight font-['Cinzel'] tracking-tight">
            Leader Profile Information
          </h2>

          <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-medium mt-2">
            Structured in designated 16-section sequence with exact completion weights for <strong className="text-white">{formData.fullName || 'Leader'}</strong>.
          </p>
        </div>

        {/* Completion Widget & Server save status */}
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
              <span className={`w-2 h-2 rounded-full ${isSaving ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`}></span>
              <span>{isSaving ? (isAr ? 'جارٍ الحفظ...' : 'Saving...') : (isAr ? 'اضغط حفظ لتخزين التغييرات على الخادم' : 'Use Save to store changes on the server')}</span>
            </div>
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
            <span aria-hidden="true" className="material-symbols-outlined text-lg text-[#3AA5AF]">check_circle</span>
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
                <span aria-hidden="true" className="material-symbols-outlined text-lg text-[#3AA5AF]">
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
              <span aria-hidden="true" className="material-symbols-outlined text-sm">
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
              <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">save_as</span>
              <span>{isAr ? 'حفظ مسودة' : 'Save Draft'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAndUpdate}
              className="px-3.5 py-2 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] font-extrabold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm"
              title={isAr ? 'حفظ كافة التغييرات وتحديث الملف فوراً' : 'Save all changes and update profile immediately'}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-sm">published_with_changes</span>
              <span>{isAr ? 'حفظ وتحديث الملف' : 'Save & Update'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrevStep}
              disabled={currentStep === 0 || viewMode === 'all'}
              className="px-3.5 py-2 bg-[#052b3c] disabled:opacity-40 hover:bg-[#084a68] text-white border border-[#3AA5AF]/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-sm">arrow_back</span>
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
              <span aria-hidden="true" className="material-symbols-outlined text-sm">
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
                    <span aria-hidden="true" className="material-symbols-outlined text-[13px] text-[#3AA5AF] opacity-60 select-none">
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
          {/*
            * Plainly keyed, with no AnimatePresence.
            *
            * This was `<AnimatePresence mode="wait">` wrapping a keyed motion.div. That
            * mode holds the incoming child until the outgoing one finishes its exit
            * animation, and here the exit never completed — so the first section stayed
            * mounted forever. The header counted up to "Section 2 of 16" while the form
            * below it still showed section 1, and no participant could reach sections 2
            * to 16 to fill in their profile at all.
            *
            * A wizard step is content, not decoration, so it no longer depends on an
            * animation completing to appear. Changing the key still remounts the div and
            * replays the entrance animation; nothing has to finish first.
            */}
          <motion.div
            key={viewMode === 'all' ? 'all-sections' : `wizard-step-${currentStep}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
          
          {/* ========================================================================= */}
          {/* 1. PERSONAL CREDENTIALS (1%) */}
          {/* ========================================================================= */}
          <WizardSectionsIdentity
            formData={formData}
            viewMode={viewMode}
            currentStep={currentStep}
            profile={profile}
            handleAddWork={handleAddWork}
            handleDeletePhoto={handleDeletePhoto}
            handleEducationChange={handleEducationChange}
            handleInputChange={handleInputChange}
            handlePhotoUpload={handlePhotoUpload}
            handleRemoveWork={handleRemoveWork}
            handleWorkChange={handleWorkChange}
          />
          <WizardSectionsLeadership
            formData={formData}
            viewMode={viewMode}
            currentStep={currentStep}
            handleAddCourse={handleAddCourse}
            handleAddLeadership={handleAddLeadership}
            handleCourseChange={handleCourseChange}
            handleGrowthMapUpload={handleGrowthMapUpload}
            handleIdentityChange={handleIdentityChange}
            handleLeadershipChange={handleLeadershipChange}
            handleRemoveCourse={handleRemoveCourse}
            handleRemoveGrowthMap={handleRemoveGrowthMap}
            handleRemoveLeadership={handleRemoveLeadership}
            handleSpiritualChange={handleSpiritualChange}
            handleTeamPerformanceChange={handleTeamPerformanceChange}
          />
          <WizardSectionsAssessment
            formData={formData}
            setFormData={setFormData}
            canEditAdminNotes={canEditAdminNotes}
            canEditTrainersNotes={canEditTrainersNotes}
            viewMode={viewMode}
            currentStep={currentStep}
            isUploadingPdf={isUploadingPdf}
            handleAcquiredChange={handleAcquiredChange}
            handleEvaluationChange={handleEvaluationChange}
            handlePdfUpload={handlePdfUpload}
            handlePerformanceMetricsChange={handlePerformanceMetricsChange}
            handlePrivateAdminNotesChange={handlePrivateAdminNotesChange}
            handleReflectionNotesChange={handleReflectionNotesChange}
            handleRemovePdf={handleRemovePdf}
            handleRemoveSmartGoalsPdf={handleRemoveSmartGoalsPdf}
            handleSmartGoalsPdfUpload={handleSmartGoalsPdfUpload}
            handleStrategicChange={handleStrategicChange}
          />
          </motion.div>

          {/* Form Bottom Action Controls */}
          <div className="pt-6 border-t border-[#073D55]/10 flex flex-col sm:flex-row justify-between items-center gap-3">
            <div>
              {onCancel && (
                <button
                  type="button"
                  onClick={() => {
                    if (navigationGuard.canLeave(() => onCancel?.())) onCancel?.();
                  }}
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
                <span aria-hidden="true" className="material-symbols-outlined text-sm">description</span>
                <span>Save Draft</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAndUpdate}
                className="px-5 py-2.5 bg-[#3AA5AF] text-[#073D55] hover:bg-[#4cbcc7] rounded-lg text-xs font-bold uppercase tracking-wider transition-colors shadow-sm flex items-center gap-1.5"
                title="Save all changes and update profile now"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-sm">published_with_changes</span>
                <span>Save & Update Profile</span>
              </button>

              {viewMode === 'phased' && currentStep > 0 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-4 py-2.5 border border-[#073D55]/20 text-[#073D55] hover:bg-[#F4FAFC] rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">west</span>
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
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">east</span>
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#3AA5AF] text-[#073D55] rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-[#4cbcc7] transition-colors shadow-sm flex items-center justify-center gap-2"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">save</span>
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
