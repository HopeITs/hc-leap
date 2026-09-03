import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {submitProgramForm} from '../utils/programApi';

interface ResourceLibraryViewProps {
  onNavigateLobby?: () => void;
}

export const ResourceLibraryView: React.FC<ResourceLibraryViewProps> = ({ onNavigateLobby }) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const [notifyEmail, setNotifyEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [suggestModalOpen, setSuggestModalOpen] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [suggestSubmitted, setSuggestSubmitted] = useState(false);
  const [submitError,setSubmitError]=useState('');
  const [isSubmitting,setIsSubmitting]=useState(false);

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (notifyEmail.trim()) {
      setIsSubmitting(true);setSubmitError('');
      try{await submitProgramForm({kind:'resource_notify',email:notifyEmail});setSubmitted(true);}catch(error){setSubmitError(error instanceof Error?error.message:'Request was not received.');}finally{setIsSubmitting(false);}
    }
  };

  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (suggestion.trim()) {
      setIsSubmitting(true);setSubmitError('');
      try{await submitProgramForm({kind:'resource_suggestion',message:suggestion});setSuggestSubmitted(true);setSuggestion('');}catch(error){setSubmitError(error instanceof Error?error.message:'Suggestion was not received.');}finally{setIsSubmitting(false);}
    }
  };

  const upcomingCategories = [
    {
      icon: 'menu_book',
      title: isAr ? 'التلمذة والتنشئة الروحية' : 'Discipleship & Spiritual Formation',
      description: isAr
        ? 'مناهج، أدلة دراسية، ومواد تأملية يومية مصممة خصيصاً لقادة الكنائس والخدام الشباب في سوريا.'
        : 'Curricula, study guides, and daily reflection materials tailored for ministry leaders and youth workers across Syria.',
      badge: isAr ? 'قيد التطوير' : 'In Development',
      itemsCount: isAr ? '12 مادة ومورد' : '12 Resources',
    },
    {
      icon: 'psychology',
      title: isAr ? 'أدلة وتقييمات أنماط الشخصية (DISC)' : 'DISC & Leadership Assessment Guides',
      description: isAr
        ? 'كتيبات باللغتين العربية والإنكليزية لفهم تحليل الشخصية، وإدارة النزاعات، وبناء فرق العمل.'
        : 'Arabic & English workbooks for understanding DISC personality profiles, conflict resolution, and team dynamics.',
      badge: isAr ? 'قيد المراجعة' : 'In Review',
      itemsCount: isAr ? '8 أدلة عمل' : '8 Toolkits',
    },
    {
      icon: 'account_tree',
      title: isAr ? 'الإدارة والخدمة الاستراتيجية' : 'Ministry Administration & Strategy',
      description: isAr
        ? 'نماذج عملية للحوكمة المؤسسية، والأمانة المالية، وكتابة المشاريع، ومتابعة الأداء.'
        : 'Practical templates for organizational governance, financial stewardship, proposal writing, and project monitoring.',
      badge: isAr ? 'قيد التطوير' : 'In Development',
      itemsCount: isAr ? '15 نموذجاً' : '15 Templates',
    },
    {
      icon: 'volunteer_activism',
      title: isAr ? 'الإغاثة والدعم النفسي-الروحي' : 'Community Relief & Trauma Care',
      description: isAr
        ? 'أدلة ميدانية مجربة حول الرعاية الرعوية المتعافية من الصدمات ومراكز الدعم المجتمعي.'
        : 'Field-tested guides on trauma-informed pastoral care, community support networks, and crisis response logistics.',
      badge: isAr ? 'مخطط لها' : 'Planned',
      itemsCount: isAr ? '10 أدلة' : '10 Guides',
    },
    {
      icon: 'spatial_audio',
      title: isAr ? 'الورش والتدريبات الصوتية والمرئية' : 'Audio & Video Training Workshops',
      description: isAr
        ? 'محاضرات مسجلة وورش عمل قيادية يقدمها نخبة من المحاضرين والقادة الروحيين.'
        : 'Recorded lectures, webinars, and masterclasses from senior Syrian ministry leaders and guest theologians.',
      badge: isAr ? 'مخطط لها' : 'Planned',
      itemsCount: isAr ? '20+ محاضرة' : '20+ Lectures',
    },
    {
      icon: 'groups',
      title: isAr ? 'الإرشاد والمرافقة القيادية' : 'Mentorship & Youth Coaching',
      description: isAr
        ? 'أطر عمل هيكلية لمرافقة القادة الشباب وتدريبهم في الكنائس والجمعيات المحلية.'
        : 'Structured frameworks for senior leaders to mentor emerging young Christian leaders in local churches and NGOs.',
      badge: isAr ? 'قيد المراجعة' : 'In Review',
      itemsCount: isAr ? '6 وحدات' : '6 Modules',
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#F8FCFD] py-8 px-4 sm:px-6 lg:px-8 overflow-hidden">
      
      {/* BACKGROUND CONTENT - GLASSY BLURRED */}
      <div className="max-w-6xl mx-auto space-y-10 filter blur-[6px] opacity-40 pointer-events-none select-none transition-all duration-700">
        
        {/* HERO BANNER PREVIEW */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#073D55] via-[#0A4B68] to-[#125A7C] text-white p-8 sm:p-12 border border-[#3AA5AF]/30">
          <div className="relative z-10 max-w-3xl space-y-4">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black font-['Cinzel'] text-white">
              Christian Leadership Resource Library
            </h1>
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
              We are compiling a comprehensive, bilingual repository of leadership guides, DISC assessments, ministry toolkits, and pastoral resources.
            </p>
          </div>
        </section>

        {/* CATEGORIES GRID PREVIEW */}
        <section className="space-y-6">
          <h2 className="text-xl sm:text-2xl font-bold font-['Cinzel'] text-[#073D55]">
            Resource Categories
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
            {upcomingCategories.map((cat, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-[#073D55]/10 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span aria-hidden="true" className="material-symbols-outlined text-2xl text-[#3AA5AF]">{cat.icon}</span>
                  <h3 className="font-bold text-[#073D55] text-base">{cat.title}</h3>
                </div>
                <p className="text-xs text-[#778C8E] mb-4">{cat.description}</p>
                <div className="text-[10px] font-bold text-[#3AA5AF]">{cat.itemsCount}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* FOREGROUND GLASSY FROSTED OVERLAY WITH "COMING SOON" HERO CARD */}
      <div className="absolute inset-0 z-20 backdrop-blur-md bg-[#073D55]/20 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-2xl w-full bg-white/85 backdrop-blur-xl border border-white/60 shadow-2xl rounded-3xl p-6 sm:p-10 text-center relative overflow-hidden space-y-6">
          
          {/* Decorative ambient glowing circles */}
          <div className="absolute -top-16 -left-16 w-36 h-36 bg-[#3AA5AF]/20 rounded-full blur-2xl pointer-events-none"></div>
          <div className="absolute -bottom-16 -right-16 w-40 h-40 bg-amber-400/20 rounded-full blur-2xl pointer-events-none"></div>

          {/* Badge & Lock Icon */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-[#073D55] to-[#3AA5AF] text-white rounded-full text-xs font-black uppercase tracking-[0.2em] shadow-md">
            <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping"></span>
            <span>{isAr ? 'قريباً جداً' : 'Coming Soon'}</span>
          </div>

          <div className="space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-[#073D55] text-amber-300 flex items-center justify-center mx-auto shadow-lg border border-[#3AA5AF]/40">
              <span aria-hidden="true" className="material-symbols-outlined text-3xl">auto_stories</span>
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black font-['Cinzel'] text-[#073D55] leading-tight">
              {isAr ? 'مكتبة الموارد والمراجع القيادية' : 'Resource Library'}
            </h2>

            <p className="text-xs sm:text-sm text-[#52686B] max-w-lg mx-auto leading-relaxed">
              {isAr
                ? 'نقوم حالياً بإعداد وتدقيق مكتبة قيادية شاملة ومزدوجة اللغة تضم كتيّبات، وأدلة تقييم أنماط الشخصية، ونماذج التخطيط الخدمي القائم على قيم المحبة والخدمة في سوريا.'
                : 'We are currently curating an extensive, bilingual repository of leadership workbooks, DISC assessment tools, ministry strategy templates, and pastoral guides specifically designed for Christian leaders in Syria.'}
            </p>
          </div>

          {/* Subscription / Notification Form */}
          <div className="pt-2 max-w-md mx-auto">
            {submitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center justify-center gap-2 text-emerald-800 text-xs font-bold shadow-xs">
                <span aria-hidden="true" className="material-symbols-outlined text-emerald-600">check_circle</span>
                <span>{isAr ? 'شكراً لك! سنقوم بإعلامك فور إطلاق المكتبة.' : 'Thank you! We will notify you as soon as the library launches.'}</span>
              </div>
            ) : (
              <form onSubmit={handleNotifySubmit} className="flex flex-col sm:flex-row gap-2">
                {submitError&&<p role="alert" className="text-red-700">{submitError}</p>}
                <input
                  type="email"
                  required
                  aria-label={isAr ? 'البريد الإلكتروني للاشتراك' : 'Email address for updates'}
                  placeholder={isAr ? 'أدخل بريدك الإلكتروني...' : 'Enter your email address...'}
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  className="flex-1 px-4 py-3 bg-white/90 border border-[#073D55]/20 rounded-xl text-[#073D55] placeholder-[#778C8E] text-xs focus:outline-none focus:border-[#3AA5AF] focus:ring-2 focus:ring-[#3AA5AF]/20 shadow-xs"
                />
                <button
                  type="submit"
                  className="px-5 py-3 bg-gradient-to-r from-[#073D55] to-[#3AA5AF] hover:from-[#052B3C] hover:to-[#33939C] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">notifications</span>
                  <span>{isAr ? 'إعلامي عند الإطلاق' : 'Get Notified'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Secondary Action: Suggest a Resource */}
          <div className="pt-2 border-t border-[#073D55]/10 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold">
            <button
              onClick={() => setSuggestModalOpen(true)}
              className="text-[#073D55] hover:text-[#3AA5AF] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">add_comment</span>
              <span>{isAr ? 'اقترح مورداً أو موضوعاً' : 'Suggest a Resource or Topic'}</span>
            </button>

            {onNavigateLobby && (
              <>
                <span className="text-slate-300">•</span>
                <button
                  onClick={onNavigateLobby}
                  className="text-[#778C8E] hover:text-[#073D55] transition-colors cursor-pointer"
                >
                  {isAr ? 'استكشف دليل القادة' : 'Explore Leader Directory'}
                </button>
              </>
            )}
          </div>

        </div>
      </div>

      {/* SUGGESTION MODAL */}
      {suggestModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#073D55]/10 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-base flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">edit_note</span>
                <span>{isAr ? 'اقتراح مورد أو تدريب' : 'Suggest a Resource'}</span>
              </h3>
              <button
                onClick={() => setSuggestModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {suggestSubmitted ? (
              <div className="p-6 text-center space-y-2">
                <span aria-hidden="true" className="material-symbols-outlined text-4xl text-emerald-500">task_alt</span>
                <p className="text-sm font-bold text-[#073D55]">{isAr ? 'شكراً جزيلاً لاقتراحك!' : 'Thank you for your suggestion!'}</p>
                <p className="text-xs text-[#778C8E]">{isAr ? 'سيقوم فريق التحرير بمراجعة توصياتك وقراءتها بعناية.' : 'Our editorial team will review your recommendations.'}</p>
              </div>
            ) : (
              <form onSubmit={handleSuggestSubmit} className="space-y-4">
                {submitError&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{submitError}</p>}
                <p className="text-xs text-[#778C8E]">
                  {isAr
                    ? 'ما هي المواضيع، أو الكتب، أو الكتيبات التي ترغب في توفرها في مكتبة موارد القادة المسيحيين في سوريا؟'
                    : 'What topics, books, or training toolkits would you like to see in the Syria Christian Leader Resource Library?'}
                </p>
                <textarea
                  required
                  rows={4}
                  value={suggestion}
                  onChange={(e) => setSuggestion(e.target.value)}
                  placeholder={isAr ? 'صف موضوع المورد أو اكتب رابطاً...' : 'Describe the resource topic or link...'}
                  className="w-full p-3 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSuggestModalOpen(false)}
                    className="px-4 py-2 text-xs text-slate-500 hover:text-slate-700 font-bold cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#3AA5AF] text-[#073D55] text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer"
                  >
                    {isAr ? 'إرسال المقترح' : 'Submit Proposal'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
