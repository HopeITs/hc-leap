import React, { useState, useMemo, useRef } from 'react';
import { escapeHtml } from '../utils/escapeHtml';
import { motion, AnimatePresence } from 'motion/react';
import { LeaderProfile } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { LeapLogoSvg } from './LeapLogoSvg';
import { LeaderAvatar } from './GhostAvatar';

interface PrintPreviewModalProps {
  profile: LeaderProfile;
  isOpen: boolean;
  onClose: () => void;
  canSeePrivateNotes?: boolean;
  canSeePrivateSections?: boolean;
}

export interface SectionOption {
  id: string;
  labelEn: string;
  labelAr: string;
  icon: string;
}

export const PRINT_SECTIONS: SectionOption[] = [
  { id: 'education', labelEn: 'Education & Qualifications', labelAr: 'التعليم والمؤهلات العلمية', icon: 'school' },
  { id: 'work', labelEn: 'Work Experience', labelAr: 'الخبرات المهنية والعملية', icon: 'work' },
  { id: 'leadership', labelEn: 'Leadership Roles & Services', labelAr: 'الأدوار والمشاريع القيادية', icon: 'groups' },
  { id: 'training', labelEn: 'Training & Certifications', labelAr: 'الدورات التدريبية والشهادات', icon: 'workspace_premium' },
  { id: 'philosophy', labelEn: 'Guiding Verse & Philosophy', labelAr: 'الآية الموجهة والفلسفة القيادية', icon: 'format_quote' },
  { id: 'reflection', labelEn: 'Personal Reflection & Traits (closed)', labelAr: 'التأمل الشخصي والسمات (مغلق)', icon: 'psychology' },
  { id: 'disc', labelEn: 'DISC Personality Profile', labelAr: 'تحليل نمط الشخصية (DISC)', icon: 'pie_chart' },
  { id: 'spiritual', labelEn: 'Spiritual Formation & Gifts', labelAr: 'النمو والتكوين الروحي', icon: 'auto_awesome' },
  { id: 'strategic', labelEn: 'Strategic Plan & SMART Goals', labelAr: 'الجانب الاستراتيجي والأهداف', icon: 'ads_click' },
  { id: 'acquired', labelEn: 'Acquired Experiences & Skills', labelAr: 'الخبرات والمهارات المكتسبة', icon: 'stars' },
  { id: 'team', labelEn: 'Team Performance & Impact', labelAr: 'أداء وقيم العمل الجماعي', icon: 'diversity_3' },
  { id: 'evaluation', labelEn: 'Personal Leadership Evaluation (closed)', labelAr: 'التقييم القيادي الشخصي (مغلق)', icon: 'verified_user' },
];

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  profile,
  isOpen,
  onClose,
  canSeePrivateNotes: _canSeePrivateNotes = false,
  canSeePrivateSections = false,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const printableContainerRef = useRef<HTMLDivElement>(null);

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'single' | 'all'>('all');
  const [density, setDensity] = useState<'comfortable' | 'compact'>('compact');
  const [hideEmptySections, setHideEmptySections] = useState<boolean>(true);

  // Filter sections visible to current user (hide private reflection & evaluation if not admin or profile owner)
  const availablePrintSections = useMemo(() => {
    return PRINT_SECTIONS.filter((sec) => {
      if ((sec.id === 'reflection' || sec.id === 'evaluation') && !canSeePrivateSections) {
        return false;
      }
      return true;
    });
  }, [canSeePrivateSections]);

  // Check if a section actually has non-empty data in this profile
  const hasSectionData = (secId: string): boolean => {
    switch (secId) {
      case 'education':
        return !!(
          profile.education?.academicQualification ||
          profile.education?.fieldOfStudy ||
          profile.education?.academicYear ||
          profile.education?.university
        );
      case 'work':
        return !!(profile.workExperiences && profile.workExperiences.length > 0);
      case 'leadership':
        return !!(profile.leadershipExperiences && profile.leadershipExperiences.length > 0);
      case 'training':
        return !!(profile.trainingCourses && profile.trainingCourses.length > 0);
      case 'philosophy':
        return !!(
          profile.leadershipQuote ||
          profile.leadershipRoleModel ||
          profile.leadershipPhilosophy?.philosophy ||
          profile.leadershipPhilosophy?.coreValues
        );
      case 'reflection':
        return !!(
          profile.personalReflection?.whoAmI ||
          profile.personalReflection?.currentAreaOfLeadership ||
          profile.personalReflection?.distinguishingTraits ||
          profile.personalIdentity?.whoAmI
        );
      case 'disc':
        return !!(
          profile.personalReflection?.discPersonalityDescription ||
          profile.personalReflection?.discPersonalityAnalysis ||
          profile.assessments?.discDescription
        );
      case 'spiritual':
        return !!(
          profile.spiritualGrowth?.spiritualGifts ||
          profile.spiritualGrowth?.spiritualMission ||
          profile.spiritualGrowth?.christianLeaderStudied ||
          profile.spiritualGrowth?.missionStatement
        );
      case 'strategic':
        return !!(
          profile.strategicAspect?.personalLeadershipVision ||
          profile.strategicAspect?.targetAudience ||
          profile.strategicAspect?.practicalApplication
        );
      case 'acquired':
        return !!(
          profile.acquiredExperiences?.acquiredSkillsDuringProgram ||
          profile.acquiredExperiences?.preExistingPersonalSkills
        );
      case 'team':
        return !!(
          profile.teamPerformance?.initiativeNameAndDescription ||
          profile.teamPerformance?.roleInInitiative ||
          profile.teamPerformance?.personalImpactAdded
        );
      case 'evaluation':
        return !!(
          profile.personalLeadershipEvaluation?.strengths ||
          profile.personalLeadershipEvaluation?.areasForImprovement
        );
      default:
        return false;
    }
  };

  // Initialize sections selection
  const [selectedSections, setSelectedSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    availablePrintSections.forEach((s) => {
      initial[s.id] = true;
    });
    return initial;
  });

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [printFeedback, setPrintFeedback] = useState<string | null>(null);

  const handleToggleSection = (id: string) => {
    setSelectedSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const isAllSelected = availablePrintSections.every((s) => selectedSections[s.id]);

  const handleToggleAll = () => {
    const updated: Record<string, boolean> = {};
    availablePrintSections.forEach((s) => {
      updated[s.id] = !isAllSelected;
    });
    setSelectedSections(updated);
  };

  // Content measurement for dynamic pagination
  const getSectionHeightPoints = (secId: string): number => {
    const hasData = hasSectionData(secId);
    if (!hasData) {
      return hideEmptySections ? 0 : 25;
    }

    switch (secId) {
      case 'education':
        return 48;

      case 'work': {
        const count = profile.workExperiences?.length || 0;
        return 38 + count * 24;
      }

      case 'leadership': {
        const count = profile.leadershipExperiences?.length || 0;
        return 38 + count * 24;
      }

      case 'training': {
        const count = profile.trainingCourses?.length || 0;
        return 38 + Math.ceil(count / 2) * 22;
      }

      case 'philosophy': {
        const quoteLen = (profile.leadershipQuote || '').length;
        return 40 + (quoteLen > 100 ? 30 : 15);
      }

      case 'reflection': {
        let len = 0;
        if (profile.personalReflection?.whoAmI) len += profile.personalReflection.whoAmI.length;
        if (profile.personalReflection?.currentAreaOfLeadership) len += profile.personalReflection.currentAreaOfLeadership.length;
        if (profile.personalReflection?.distinguishingTraits) len += profile.personalReflection.distinguishingTraits.length;
        return 45 + Math.min(120, Math.floor(len / 8));
      }

      case 'disc': {
        let len = 0;
        if (profile.personalReflection?.discPersonalityDescription) len += profile.personalReflection.discPersonalityDescription.length;
        if (profile.personalReflection?.discPersonalityAnalysis) len += profile.personalReflection.discPersonalityAnalysis.length;
        return 45 + Math.min(90, Math.floor(len / 8));
      }

      case 'spiritual': {
        let len = 0;
        if (profile.spiritualGrowth?.spiritualGifts) len += profile.spiritualGrowth.spiritualGifts.length;
        if (profile.spiritualGrowth?.spiritualMission) len += profile.spiritualGrowth.spiritualMission.length;
        if (profile.spiritualGrowth?.christianLeaderStudied) len += profile.spiritualGrowth.christianLeaderStudied.length;
        return 45 + Math.min(100, Math.floor(len / 8));
      }

      case 'strategic': {
        let len = 0;
        if (profile.strategicAspect?.personalLeadershipVision) len += profile.strategicAspect.personalLeadershipVision.length;
        if (profile.strategicAspect?.targetAudience) len += profile.strategicAspect.targetAudience.length;
        if (profile.strategicAspect?.practicalApplication) len += profile.strategicAspect.practicalApplication.length;
        return 45 + Math.min(100, Math.floor(len / 8));
      }

      case 'acquired':
        return 50;

      case 'team':
        return 55;

      case 'evaluation':
        return 55;

      default:
        return 40;
    }
  };

  // Dynamic distribution of selected sections across pages
  const { pages, totalPages } = useMemo(() => {
    const active = availablePrintSections.filter((sec) => {
      if (!selectedSections[sec.id]) return false;
      if (hideEmptySections && !hasSectionData(sec.id)) return false;
      return true;
    });

    if (active.length === 0) {
      return { pages: [[]], totalPages: 1 };
    }

    // A4 capacity points
    // Page 1 has Header (~75pt) + Basic Details (~95pt), leaves ~210pt in compact or ~170pt in comfortable
    const page1Max = density === 'compact' ? 240 : 190;
    // Subsequent pages have compact top banner (~35pt), leaves ~380pt in compact or ~320pt in comfortable
    const pageNMax = density === 'compact' ? 400 : 340;

    const computedPages: string[][] = [];
    let currentPageItems: string[] = [];
    let currentWeight = 0;
    let isFirstPage = true;

    active.forEach((sec) => {
      const weight = getSectionHeightPoints(sec.id);
      const limit = isFirstPage ? page1Max : pageNMax;

      if (currentWeight + weight > limit && currentPageItems.length > 0) {
        computedPages.push(currentPageItems);
        currentPageItems = [sec.id];
        currentWeight = weight;
        isFirstPage = false;
      } else {
        currentPageItems.push(sec.id);
        currentWeight += weight;
      }
    });

    if (currentPageItems.length > 0) {
      computedPages.push(currentPageItems);
    }

    return {
      pages: computedPages.length > 0 ? computedPages : [[]],
      totalPages: Math.max(1, computedPages.length),
    };
  }, [selectedSections, hideEmptySections, density, profile]);

  const activeCurrentPage = Math.min(currentPage, totalPages);

  const name = profile.name || profile.fullName?.split(' ')[0] || '';
  const surname = profile.surname || profile.fullName?.split(' ').slice(1).join(' ') || '';
  const fullName = profile.fullName || `${name} ${surname}`.trim();

  const printDate = new Date().toLocaleDateString(isAr ? 'ar-SY' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Direct High-Resolution PDF Export using jsPDF + html2canvas per page
  const handleExportPDF = async () => {
    setIsExportingPdf(true);
    setPrintFeedback(isAr ? 'جارٍ إنشاء ملف PDF عالي الدقة (A4)...' : 'Generating high-definition A4 PDF...');

    const prevMode = viewMode;
    setViewMode('all');

    // Wait for DOM to render all pages cleanly
    await new Promise((resolve) => setTimeout(resolve, 300));

    try {
      const container = printableContainerRef.current;
      if (!container) throw new Error('Print container not found');

      const sheets = Array.from(container.querySelectorAll('.a4-page-sheet')) as HTMLElement[];
      if (sheets.length === 0) throw new Error('No page sheets found');

      const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')]);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      for (let i = 0; i < sheets.length; i++) {
        const sheet = sheets[i];
        
        // Render sheet directly to high-DPI canvas
        const canvas = await html2canvas(sheet, {
          scale: 2.5,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          windowWidth: 1000,
          onclone: (clonedDoc) => {
            // Ensure fonts and pure colors in clone
            const clonedSheets = clonedDoc.querySelectorAll('.a4-page-sheet');
            clonedSheets.forEach((s) => {
              const el = s as HTMLElement;
              el.style.boxShadow = 'none';
              el.style.border = 'none';
              el.style.margin = '0';
              el.style.transform = 'none';
            });
          },
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        if (i > 0) {
          pdf.addPage('a4', 'portrait');
        }
        // Exactly 210 x 297 mm
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }

      const safeName = (profile.fullName || 'Leader_Profile').replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_');
      pdf.save(`${safeName}_LEAP_Official.pdf`);

      setPrintFeedback(isAr ? 'تم تنزيل ملف PDF بنجاح!' : 'PDF downloaded successfully!');
      setTimeout(() => setPrintFeedback(null), 4000);
    } catch (err) {
      console.error('PDF generation error:', err);
      setPrintFeedback(isAr ? 'تعذر إنشاء PDF، يمكنك استخدام أمر الطباعة المباشر.' : 'PDF generation error, fallback to print.');
    } finally {
      setIsExportingPdf(false);
      if (prevMode !== 'all') {
        setViewMode(prevMode);
      }
    }
  };

  // Browser Print trigger with high-resolution iframe isolation
  const handleTriggerPrint = async () => {
    setIsPrinting(true);
    setPrintFeedback(isAr ? 'جارٍ تحضير الطباعة المباشرة...' : 'Preparing direct printer dialog...');

    const prevMode = viewMode;
    setViewMode('all');

    await new Promise((resolve) => setTimeout(resolve, 250));

    const elem = printableContainerRef.current;
    if (!elem) {
      setIsPrinting(false);
      return;
    }

    const fileName = `${(profile.fullName || 'Leader_Profile').replace(/\s+/g, '_')}_LEAP_A4`;

    const printHtml = `
      <!DOCTYPE html>
      <html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}">
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(fileName)}</title>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Cinzel:wght@600;700;800;900&display=swap" rel="stylesheet">
          <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0" />
          <style>
            @page {
              size: 210mm 297mm;
              margin: 0;
            }
            *, *::before, *::after {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body {
              background: #ffffff !important;
              color: #073D55 !important;
              margin: 0 !important;
              padding: 0 !important;
              font-family: 'Cairo', system-ui, -apple-system, sans-serif;
            }
            .a4-page-sheet {
              width: 210mm !important;
              height: 297mm !important;
              max-height: 297mm !important;
              padding: 12mm 14mm !important;
              box-sizing: border-box !important;
              display: flex !important;
              flex-direction: column !important;
              justify-content: space-between !important;
              page-break-after: always !important;
              break-after: page !important;
              background: #ffffff !important;
              box-shadow: none !important;
              border: none !important;
              margin: 0 !important;
              overflow: hidden !important;
            }
            .a4-page-sheet:last-child {
              page-break-after: avoid !important;
              break-after: avoid !important;
            }
          </style>
        </head>
        <body>
          ${elem.innerHTML}
        </body>
      </html>
    `;

    try {
      const oldFrame = document.getElementById('leap-print-iframe');
      if (oldFrame) oldFrame.remove();

      const printIframe = document.createElement('iframe');
      printIframe.id = 'leap-print-iframe';
      printIframe.style.position = 'fixed';
      printIframe.style.right = '0';
      printIframe.style.bottom = '0';
      printIframe.style.width = '0px';
      printIframe.style.height = '0px';
      printIframe.style.border = '0';
      printIframe.style.visibility = 'hidden';
      document.body.appendChild(printIframe);

      const frameDoc = printIframe.contentWindow?.document || printIframe.contentDocument;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(printHtml);
        frameDoc.close();

        setTimeout(() => {
          try {
            printIframe.contentWindow?.focus();
            printIframe.contentWindow?.print();
          } catch (e) {
            console.warn('Iframe print failed, falling back to window.print:', e);
            window.print();
          }
        }, 350);
      }
    } catch (err) {
      console.warn('Print iframe error:', err);
      window.print();
    }

    setTimeout(() => {
      if (prevMode !== 'all') {
        setViewMode(prevMode);
      }
      setIsPrinting(false);
      setPrintFeedback(isAr ? 'تم فتح نافذة الطباعة بنجاح!' : 'Print window triggered!');
      setTimeout(() => setPrintFeedback(null), 4000);
    }, 1000);
  };

  // Section Content Renderers with Crisp, High-Contrast Hex Styling
  const renderSectionContent = (sectionId: string) => {
    switch (sectionId) {
      case 'education': {
        const edu = profile.education;
        return (
          <div
            key="education"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">school</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'التعليم والمؤهلات العلمية' : 'Education & Qualifications'}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'المؤهل العلمي' : 'Degree / Certificate'}</span>
                <span className="font-bold text-[11px] block mt-0.5" style={{ color: '#073D55' }}>{edu?.academicQualification || '-'}</span>
              </div>
              <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'التخصص الدراسي' : 'Field of Study'}</span>
                <span className="font-bold text-[11px] block mt-0.5" style={{ color: '#073D55' }}>{edu?.fieldOfStudy || '-'}</span>
              </div>
              <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'السنة / المرحلة' : 'Academic Year'}</span>
                <span className="font-bold text-[11px] block mt-0.5" style={{ color: '#073D55' }}>{edu?.academicYear || '-'}</span>
              </div>
            </div>
          </div>
        );
      }

      case 'work': {
        const works = profile.workExperiences || [];
        return (
          <div
            key="work"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">work</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'الخبرات المهنية والعملية' : 'Work Experience'}
              </h3>
            </div>
            {works.length > 0 ? (
              <div className="space-y-1.5">
                {works.map((w, idx) => (
                  <div key={w.id || idx} className="p-2 rounded-lg border flex items-start justify-between gap-2 text-xs" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                    <div className="space-y-0.5">
                      <p className="font-bold text-[11px]" style={{ color: '#073D55' }}>{w.jobTitle}</p>
                      <p className="font-medium text-[10px]" style={{ color: '#334155' }}>{w.workplace}</p>
                      {w.jobDescription && <p className="text-[10px] leading-relaxed mt-0.5" style={{ color: '#475569' }}>{w.jobDescription}</p>}
                    </div>
                    {w.startDate && (
                      <span className="px-1.5 py-0.5 font-bold text-[9px] rounded border shrink-0 whitespace-nowrap" style={{ backgroundColor: '#ffffff', color: '#073D55', borderColor: '#cbd5e1' }}>
                        {w.startDate}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] italic p-1.5 rounded" style={{ color: '#64748b', backgroundColor: '#f8fafc' }}>
                {isAr ? 'لا توجد خبرات مهنية مدونة' : 'No work experience recorded'}
              </p>
            )}
          </div>
        );
      }

      case 'leadership': {
        const leads = profile.leadershipExperiences || [];
        return (
          <div
            key="leadership"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">groups</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'الأدوار والمشاريع القيادية' : 'Leadership Roles & Services'}
              </h3>
            </div>
            {leads.length > 0 ? (
              <div className="space-y-1.5">
                {leads.map((l, idx) => (
                  <div key={l.id || idx} className="p-2 rounded-lg border flex items-start justify-between gap-2 text-xs" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                    <div className="space-y-0.5">
                      <p className="font-bold text-[11px]" style={{ color: '#073D55' }}>{l.title}</p>
                      {l.description && <p className="text-[10px] leading-relaxed" style={{ color: '#475569' }}>{l.description}</p>}
                    </div>
                    {l.date && (
                      <span className="px-1.5 py-0.5 font-bold text-[9px] rounded border shrink-0 whitespace-nowrap" style={{ backgroundColor: '#ffffff', color: '#073D55', borderColor: '#cbd5e1' }}>
                        {l.date}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] italic p-1.5 rounded" style={{ color: '#64748b', backgroundColor: '#f8fafc' }}>
                {isAr ? 'لا توجد أدوار قيادية مدونة' : 'No leadership roles recorded'}
              </p>
            )}
          </div>
        );
      }

      case 'training': {
        const courses = profile.trainingCourses || [];
        return (
          <div
            key="training"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">workspace_premium</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'الدورات التدريبية والشهادات' : 'Training & Certifications'}
              </h3>
            </div>
            {courses.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {courses.map((tc, idx) => (
                  <div key={tc.id || idx} className="p-2 rounded-lg border text-xs" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                    <p className="font-bold text-[11px]" style={{ color: '#073D55' }}>{tc.courseName}</p>
                    <p className="text-[9px] mt-0.5 font-medium" style={{ color: '#64748b' }}>
                      {tc.organizer} {tc.duration ? `• ${tc.duration}` : ''} {tc.year ? `(${tc.year})` : ''}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] italic p-1.5 rounded" style={{ color: '#64748b', backgroundColor: '#f8fafc' }}>
                {isAr ? 'لا توجد دورات تدريبية مدونة' : 'No training courses recorded'}
              </p>
            )}
          </div>
        );
      }

      case 'philosophy': {
        const quote = profile.leadershipQuote;
        const roleModel = profile.leadershipRoleModel;
        return (
          <div
            key="philosophy"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">format_quote</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'الآية الموجهة والفلسفة القيادية' : 'Guiding Verse & Philosophy'}
              </h3>
            </div>
            <div className="space-y-1.5 text-xs">
              {quote && (
                <div
                  className="p-2.5 rounded-lg border-s-4 font-semibold italic text-[11px] leading-relaxed"
                  style={{ backgroundColor: '#f0f9fa', borderLeftColor: '#3AA5AF', color: '#073D55' }}
                >
                  "{quote}"
                </div>
              )}
              {roleModel && (
                <div className="p-2 rounded-lg border flex items-center justify-between gap-2" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase font-bold" style={{ color: '#64748b' }}>
                    {isAr ? 'القدوة القيادية' : 'Leadership Role Model'}
                  </span>
                  <span className="font-bold text-[11px]" style={{ color: '#073D55' }}>{roleModel}</span>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'reflection': {
        const ref = profile.personalReflection;
        return (
          <div
            key="reflection"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">psychology</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'التأمل الشخصي والسمات' : 'Personal Reflection & Traits'}
              </h3>
            </div>
            <div className="space-y-1.5 text-xs">
              {ref?.whoAmI && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'تعريف الذات' : 'Who Am I'}</span>
                  <p className="font-medium text-[10px] leading-relaxed mt-0.5" style={{ color: '#1e293b' }}>{ref.whoAmI}</p>
                </div>
              )}
              {ref?.currentAreaOfLeadership && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'مجال الخدمة والقيادة الحالية' : 'Current Leadership Area'}</span>
                  <p className="font-medium text-[10px] leading-relaxed mt-0.5" style={{ color: '#1e293b' }}>{ref.currentAreaOfLeadership}</p>
                </div>
              )}
              {ref?.distinguishingTraits && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'السمات القيادية المميزة' : 'Distinguishing Traits'}</span>
                  <p className="font-medium text-[10px] leading-relaxed mt-0.5" style={{ color: '#1e293b' }}>{ref.distinguishingTraits}</p>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'disc': {
        const disc = profile.personalReflection;
        return (
          <div
            key="disc"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">pie_chart</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'تحليل نمط الشخصية (DISC Profile)' : 'DISC Personality Profile'}
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {disc?.discPersonalityDescription && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'وصف النمط' : 'Profile Description'}</span>
                  <p className="font-medium text-[10px] leading-relaxed mt-0.5" style={{ color: '#1e293b' }}>{disc.discPersonalityDescription}</p>
                </div>
              )}
              {disc?.discPersonalityAnalysis && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'التحليل والاستنتاج' : 'Personal Analysis'}</span>
                  <p className="font-medium text-[10px] leading-relaxed mt-0.5" style={{ color: '#1e293b' }}>{disc.discPersonalityAnalysis}</p>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'spiritual': {
        const sp = profile.spiritualGrowth;
        return (
          <div
            key="spiritual"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">auto_awesome</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'النمو والتكوين الروحي' : 'Spiritual Formation & Gifts'}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {sp?.spiritualGifts && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'المواهب الروحية' : 'Spiritual Gifts'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{sp.spiritualGifts}</p>
                </div>
              )}
              {sp?.spiritualMission && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الرسالة الروحية' : 'Spiritual Mission'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{sp.spiritualMission}</p>
                </div>
              )}
              {sp?.christianLeaderStudied && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الشخصية المدروسة' : 'Studied Leader'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{sp.christianLeaderStudied}</p>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'strategic': {
        const st = profile.strategicAspect;
        return (
          <div
            key="strategic"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">ads_click</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'الجانب الاستراتيجي والأهداف' : 'Strategic Plan & SMART Goals'}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {st?.personalLeadershipVision && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الرؤية القيادية' : 'Vision'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{st.personalLeadershipVision}</p>
                </div>
              )}
              {st?.targetAudience && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الفئة المستهدفة' : 'Audience'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{st.targetAudience}</p>
                </div>
              )}
              {st?.practicalApplication && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'التطبيق العملي' : 'Application'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{st.practicalApplication}</p>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'acquired': {
        const acq = profile.acquiredExperiences;
        return (
          <div
            key="acquired"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">stars</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'الخبرات والمهارات المكتسبة' : 'Acquired Experiences & Skills'}
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {acq?.acquiredSkillsDuringProgram && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'مهارات أُضيفت بالبرنامج' : 'Skills in LEAP'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{acq.acquiredSkillsDuringProgram}</p>
                </div>
              )}
              {acq?.preExistingPersonalSkills && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'مهارات سابقة' : 'Pre-existing Skills'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{acq.preExistingPersonalSkills}</p>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'team': {
        const tm = profile.teamPerformance;
        return (
          <div
            key="team"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">diversity_3</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'أداء وقيم العمل الجماعي' : 'Team Performance & Impact'}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {tm?.initiativeNameAndDescription && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'المبادرة' : 'Initiative'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{tm.initiativeNameAndDescription}</p>
                </div>
              )}
              {tm?.roleInInitiative && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الدور' : 'Role'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{tm.roleInInitiative}</p>
                </div>
              )}
              {tm?.personalImpactAdded && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الأثر المضاف' : 'Impact'}</span>
                  <p className="font-medium text-[10px] mt-0.5" style={{ color: '#1e293b' }}>{tm.personalImpactAdded}</p>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'evaluation': {
        const ev = profile.personalLeadershipEvaluation;
        return (
          <div
            key="evaluation"
            style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
            className="border rounded-xl p-3 shadow-2xs space-y-2"
          >
            <div className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: '#e2e8f0' }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center font-bold text-xs" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                <span className="material-symbols-outlined text-sm">verified_user</span>
              </span>
              <h3 className="font-bold text-[11px] uppercase tracking-wide" style={{ color: '#073D55' }}>
                {isAr ? 'التقييم القيادي الشخصي' : 'Personal Leadership Evaluation'}
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {ev?.strengths && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#166534' }}>{isAr ? 'نقاط القوة' : 'Strengths'}</span>
                  <p className="font-medium text-[10px] mt-0.5 leading-relaxed" style={{ color: '#14532d' }}>{ev.strengths}</p>
                </div>
              )}
              {ev?.areasForImprovement && (
                <div className="p-2 rounded-lg border" style={{ backgroundColor: '#fffbeb', borderColor: '#fde68a' }}>
                  <span className="text-[9px] uppercase block font-bold" style={{ color: '#92400e' }}>{isAr ? 'مجالات التطوير' : 'Areas for Improvement'}</span>
                  <p className="font-medium text-[10px] mt-0.5 leading-relaxed" style={{ color: '#78350f' }}>{ev.areasForImprovement}</p>
                </div>
              )}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="print-preview-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto"
        >
          {/* Print Screen Modal Container */}
          <motion.div
            key="print-preview-modal-card"
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-[#072d3f] w-full max-w-6xl rounded-2xl shadow-2xl border border-slate-200 dark:border-[#3AA5AF]/30 flex flex-col max-h-[94vh] overflow-hidden"
          >
            {/* Header Toolbar */}
            <div className="bg-[#073D55] text-white px-5 py-3 flex items-center justify-between border-b border-[#3AA5AF]/30 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#3AA5AF]/20 border border-[#3AA5AF]/40 flex items-center justify-center text-[#3AA5AF]">
                  <span className="material-symbols-outlined text-lg">print</span>
                </div>
                <div>
                  <h2 className="text-sm font-bold font-['Cinzel'] tracking-wide">
                    {isAr ? 'معاينة وتصدير السجل الرسمي (A4)' : 'OFFICIAL LEAP A4 RECORD'}
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    {fullName} • {totalPages} {isAr ? 'صفحة' : 'page(s)'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 rounded-full bg-[#052b3c] hover:bg-[#3AA5AF] hover:text-[#073D55] text-slate-300 transition-colors flex items-center justify-center cursor-pointer"
                title={isAr ? 'إغلاق' : 'Close'}
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {/* Modal Body: Sidebar + Document Workspace */}
            <div className="flex flex-col lg:flex-row flex-1 overflow-hidden bg-slate-100 dark:bg-[#041c28]">
              {/* Left Controls Sidebar */}
              <div className="w-full lg:w-72 bg-white dark:bg-[#073d55] p-3.5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#3AA5AF]/20 flex flex-col gap-3 overflow-y-auto shrink-0">
                {/* Options Toolbar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#073D55] dark:text-[#3AA5AF] flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">tune</span>
                      <span>{isAr ? 'خيارات التنسيق' : 'Layout Settings'}</span>
                    </span>
                  </div>

                  {/* Hide Empty Sections Checkbox */}
                  <label className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-[#052b3c] rounded-xl border border-slate-200 dark:border-[#3AA5AF]/30 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-200 select-none">
                    <input
                      type="checkbox"
                      checked={hideEmptySections}
                      onChange={(e) => setHideEmptySections(e.target.checked)}
                      className="rounded text-[#3AA5AF] focus:ring-[#3AA5AF] w-4 h-4 cursor-pointer"
                    />
                    <span>{isAr ? 'إخفاء الأقسام الفارغة تلقائياً' : 'Auto-hide empty sections'}</span>
                  </label>

                  {/* Density Mode */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDensity('compact')}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all border cursor-pointer flex items-center justify-center gap-1 ${
                        density === 'compact'
                          ? 'bg-[#3AA5AF] text-[#073D55] border-[#3AA5AF]'
                          : 'bg-slate-50 dark:bg-[#052b3c] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-transparent'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">density_medium</span>
                      <span>{isAr ? 'تنسيق مكثف' : 'Compact'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDensity('comfortable')}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all border cursor-pointer flex items-center justify-center gap-1 ${
                        density === 'comfortable'
                          ? 'bg-[#3AA5AF] text-[#073D55] border-[#3AA5AF]'
                          : 'bg-slate-50 dark:bg-[#052b3c] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-transparent'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">density_large</span>
                      <span>{isAr ? 'تنسيق متوازن' : 'Comfortable'}</span>
                    </button>
                  </div>
                </div>

                {/* Section Checkboxes */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-[#3AA5AF]/20">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#073D55] dark:text-[#3AA5AF]">
                      {isAr ? 'أقسام التقرير' : 'Sections'}
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleAll}
                      className="text-[10px] text-[#3AA5AF] hover:underline font-bold cursor-pointer"
                    >
                      {isAllSelected ? (isAr ? 'إلغاء التحديد' : 'Deselect All') : (isAr ? 'تحديد الكل' : 'Select All')}
                    </button>
                  </div>

                  <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                    {availablePrintSections.map((sec) => {
                      const hasData = hasSectionData(sec.id);
                      return (
                        <label
                          key={sec.id}
                          className={`flex items-center gap-2 p-1.5 rounded-lg border text-xs cursor-pointer select-none transition-colors ${
                            selectedSections[sec.id]
                              ? 'bg-[#F4FAFC] dark:bg-[#084865]/40 border-[#3AA5AF]/40 text-[#073D55] dark:text-white font-medium'
                              : 'bg-slate-50 dark:bg-[#052b3c]/50 border-slate-200 dark:border-transparent text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={!!selectedSections[sec.id]}
                            onChange={() => handleToggleSection(sec.id)}
                            className="rounded text-[#3AA5AF] focus:ring-[#3AA5AF] w-3.5 h-3.5 cursor-pointer"
                          />
                          <span className="text-[11px] truncate flex-1">{isAr ? sec.labelAr : sec.labelEn}</span>
                          {!hasData && (
                            <span className="text-[9px] px-1 py-0.2 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded font-normal shrink-0">
                              {isAr ? 'فارغ' : 'Empty'}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 border-t border-slate-200 dark:border-[#3AA5AF]/20 space-y-2 mt-auto">
                  <button
                    type="button"
                    onClick={handleExportPDF}
                    disabled={isExportingPdf || isPrinting}
                    className="w-full py-2.5 bg-[#073D55] hover:bg-[#094d6b] text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {isExportingPdf ? (
                      <>
                        <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                        <span>{isAr ? 'جارٍ تحميل PDF...' : 'Exporting PDF...'}</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-base">picture_as_pdf</span>
                        <span>{isAr ? 'تنزيل ملف PDF رسمي' : 'Download Official PDF'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleTriggerPrint}
                    disabled={isPrinting || isExportingPdf}
                    className="w-full py-2 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] text-xs font-extrabold rounded-xl transition-all cursor-pointer shadow-xs flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {isPrinting ? (
                      <>
                        <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                        <span>{isAr ? 'جارٍ تحضير الطباعة...' : 'Preparing Print...'}</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-base">print</span>
                        <span>{isAr ? 'طباعة المستند' : 'Print Document'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Document Preview Workspace */}
              <div className="flex-1 p-3 md:p-6 overflow-y-auto flex flex-col items-center bg-slate-300/70 dark:bg-[#02131d]">
                {/* Feedback Notification */}
                {printFeedback && (
                  <div className="w-full max-w-[210mm] mb-3 p-3 bg-[#073D55] text-white rounded-xl shadow-lg border border-[#3AA5AF] flex items-center justify-between gap-3 text-xs animate-in fade-in duration-200">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[#3AA5AF] text-lg">info</span>
                      <span className="font-semibold">{printFeedback}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrintFeedback(null)}
                      className="text-slate-300 hover:text-white text-xs cursor-pointer p-1"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>
                )}

                {/* Preview Navigation Toolbar */}
                <div className="w-full max-w-[210mm] mb-3 p-2 bg-white dark:bg-[#073D55] rounded-xl shadow-sm border border-slate-300 dark:border-[#3AA5AF]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('all')}
                      className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                        viewMode === 'all'
                          ? 'bg-[#3AA5AF] text-[#073D55]'
                          : 'bg-slate-100 dark:bg-[#052b3c] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? 'عرض كافة الصفحات' : 'All Pages'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('single')}
                      className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                        viewMode === 'single'
                          ? 'bg-[#3AA5AF] text-[#073D55]'
                          : 'bg-slate-100 dark:bg-[#052b3c] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? 'صفحة مفردة' : 'Single Page'}
                    </button>
                  </div>

                  {viewMode === 'single' && (
                    <div className="flex items-center gap-2 font-bold text-[#073D55] dark:text-[#3AA5AF]">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage <= 1}
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#052b3c] flex items-center justify-center cursor-pointer disabled:opacity-30"
                      >
                        <span className="material-symbols-outlined text-sm">chevron_left</span>
                      </button>
                      <span>
                        {currentPage} / {totalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage >= totalPages}
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#052b3c] flex items-center justify-center cursor-pointer disabled:opacity-30"
                      >
                        <span className="material-symbols-outlined text-sm">chevron_right</span>
                      </button>
                    </div>
                  )}

                  <div className="text-[11px] text-slate-500 dark:text-slate-300 font-medium">
                    {totalPages === 1 ? (isAr ? 'مستند مدمج في صفحة واحدة' : 'Compact 1-Page Document') : `${totalPages} ${isAr ? 'صفحات متناسقة' : 'Pages'}`}
                  </div>
                </div>

                {/* The Printable A4 Container with Pure Hex Styling for PDF & Print */}
                <div
                  ref={printableContainerRef}
                  id="printable-a4-document"
                  className="w-full flex flex-col items-center gap-6"
                >
                  {pages.map((sectionIds, pageIndex) => {
                    const pageNum = pageIndex + 1;
                    if (viewMode === 'single' && pageNum !== activeCurrentPage) {
                      return null;
                    }

                    const isPage1 = pageIndex === 0;

                    return (
                      <div
                        key={`page-sheet-${pageNum}`}
                        id={`page-sheet-${pageNum}`}
                        className="a4-page-sheet"
                        style={{
                          width: '210mm',
                          minHeight: '297mm',
                          maxHeight: '297mm',
                          height: '297mm',
                          boxSizing: 'border-box',
                          backgroundColor: '#ffffff',
                          color: '#073D55',
                          padding: '12mm 14mm',
                          margin: '0 auto',
                          boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.15)',
                          borderRadius: '4px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          position: 'relative',
                          overflow: 'hidden',
                          fontFamily: "'Cairo', system-ui, sans-serif",
                        }}
                      >
                        {/* Page Top Content */}
                        <div className="space-y-3 flex-1">
                          {/* Top Header */}
                          {isPage1 ? (
                            /* Page 1 Official Master Header */
                            <div className="border-b-2 pb-2.5 space-y-2" style={{ borderColor: '#073D55' }}>
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 rounded-xl flex items-center justify-center p-1.5" style={{ backgroundColor: '#073D55', color: '#ffffff' }}>
                                    <LeapLogoSvg className="w-full h-full text-white" />
                                  </div>
                                  <div>
                                    <h1 className="font-['Cinzel'] font-extrabold text-[13px] tracking-wide" style={{ color: '#073D55' }}>
                                      LEADERSHIP EMPOWERMENT & ACHIEVEMENT PROGRAM
                                    </h1>
                                    <p className="text-[10px] font-bold tracking-wider uppercase" style={{ color: '#3AA5AF' }}>
                                      {isAr ? 'السجل القيادي الرسمي - قادة سوريا' : 'Official Leader Profile & Leadership Portfolio'}
                                    </p>
                                  </div>
                                </div>

                                <div className="text-right space-y-0.5 text-[9px] font-semibold" style={{ color: '#64748b' }}>
                                  <p>{isAr ? 'تاريخ التصدير:' : 'Print Date:'} <span className="font-bold" style={{ color: '#073D55' }}>{printDate}</span></p>
                                  <p>{isAr ? 'الحالة:' : 'Status:'} <span className="font-bold" style={{ color: '#0284c7' }}>{profile.status || 'Active'}</span></p>
                                  <p>{isAr ? 'المجموعة:' : 'Group:'} <span className="font-bold" style={{ color: '#073D55' }}>{profile.group || 'G01'}</span></p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* Subsequent Pages Header Banner */
                            <div className="border-b pb-1.5 flex items-center justify-between" style={{ borderColor: '#cbd5e1' }}>
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-md flex items-center justify-center p-0.5" style={{ backgroundColor: '#073D55', color: '#ffffff' }}>
                                  <LeapLogoSvg className="w-full h-full text-white" />
                                </div>
                                <span className="font-bold text-[10px] uppercase font-['Cinzel'] tracking-wide" style={{ color: '#073D55' }}>
                                  {fullName}
                                </span>
                              </div>
                              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: '#3AA5AF' }}>
                                {isAr ? `السجل القيادي • صفحة ${pageNum}` : `LEAP LEADER RECORD • PAGE ${pageNum}`}
                              </span>
                            </div>
                          )}

                          {/* Page 1: Personal Profile Summary Card */}
                          {isPage1 && (
                            <div
                              style={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
                              className="border rounded-xl p-3 shadow-2xs space-y-2"
                            >
                              <div className="flex items-center justify-between border-b pb-1" style={{ borderColor: '#e2e8f0' }}>
                                <span className="text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5" style={{ color: '#073D55' }}>
                                  <span className="material-symbols-outlined text-xs">badge</span>
                                  <span>{isAr ? 'البيانات الشخصية والأساسية' : 'Personal Information & Basic Details'}</span>
                                </span>
                                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded" style={{ backgroundColor: 'rgba(58, 165, 175, 0.15)', color: '#073D55' }}>
                                  {isAr ? 'معتمد' : 'Official'}
                                </span>
                              </div>

                              <div className="flex items-center gap-3.5 pt-0.5">
                                <div className="w-14 h-14 rounded-xl border-2 overflow-hidden shrink-0" style={{ borderColor: '#3AA5AF', backgroundColor: '#f1f5f9' }}>
                                  <LeaderAvatar
                                    photoUrl={profile.photo}
                                    gender={profile.gender}
                                    name={fullName}
                                    className="w-full h-full object-cover"
                                  />
                                </div>

                                <div className="grid grid-cols-3 gap-x-4 gap-y-1.5 flex-1 text-xs">
                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الاسم الكامل' : 'Full Name'}</span>
                                    <span className="font-bold text-[11px]" style={{ color: '#073D55' }}>{fullName}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'المدينة / المركز' : 'City / Location'}</span>
                                    <span className="font-bold text-[11px]" style={{ color: '#073D55' }}>{profile.city || '-'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الجنس' : 'Gender'}</span>
                                    <span className="font-bold text-[11px]" style={{ color: '#073D55' }}>{profile.gender || '-'}</span>
                                  </div>

                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'تاريخ ومكان الولادة' : 'Birth Date & Location'}</span>
                                    <span className="font-bold text-[11px]" style={{ color: '#073D55' }}>
                                      {profile.birthDate ? `${profile.birthDate} ${profile.birthLocation ? `(${profile.birthLocation})` : ''}` : '-'}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الجوال / واتساب' : 'Mobile / WhatsApp'}</span>
                                    <span className="font-bold text-[11px]" style={{ color: '#073D55' }}>{profile.mobileWhatsapp || '-'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'البريد الإلكتروني' : 'Email'}</span>
                                    <span className="font-bold text-[10px] truncate block" style={{ color: '#073D55' }}>{profile.email || '-'}</span>
                                  </div>

                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الرقم الوطني' : 'National ID'}</span>
                                    <span className="font-bold text-[10px]" style={{ color: '#073D55' }}>{profile.nationalId || '-'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'اسم الأب والأم' : 'Parents'}</span>
                                    <span className="font-bold text-[10px]" style={{ color: '#073D55' }}>
                                      {profile.fatherName || '-'} / {profile.motherName || '-'}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] uppercase block font-bold" style={{ color: '#64748b' }}>{isAr ? 'الدفعة والمجموعة' : 'Cohort & Group'}</span>
                                    <span className="font-bold text-[10px]" style={{ color: '#073D55' }}>
                                      {profile.cohort || 'LEAP Batch'} - {profile.group || 'G01'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Dynamic Content Sections on this Sheet */}
                          <div className="space-y-2.5 pt-0.5">
                            {sectionIds.map((secId) => renderSectionContent(secId))}
                          </div>
                        </div>

                        {/* Page Bottom Footer */}
                        <div
                          className="pt-2 border-t flex items-center justify-between text-[9px] mt-auto shrink-0"
                          style={{ borderColor: '#cbd5e1', color: '#64748b' }}
                        >
                          <span>LEAP Syria Leader Network Platform</span>
                          <span className="font-bold" style={{ color: '#073D55' }}>
                            {isAr ? `صفحة ${pageNum} من ${totalPages}` : `Page ${pageNum} of ${totalPages}`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
