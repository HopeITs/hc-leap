import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {submitProgramForm} from '../utils/programApi';

interface LeadersLobbyViewProps {
  onNavigateLobby?: () => void;
}

export const LeadersLobbyView: React.FC<LeadersLobbyViewProps> = ({ onNavigateLobby }) => {
  const { language, t } = useLanguage();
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
      try{await submitProgramForm({kind:'lobby_notify',email:notifyEmail});setSubmitted(true);}catch(error){setSubmitError(error instanceof Error?error.message:'Request was not received.');}finally{setIsSubmitting(false);}
    }
  };

  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (suggestion.trim()) {
      setIsSubmitting(true);setSubmitError('');
      try{await submitProgramForm({kind:'lobby_suggestion',message:suggestion});setSuggestSubmitted(true);setSuggestion('');}catch(error){setSubmitError(error instanceof Error?error.message:'Suggestion was not received.');}finally{setIsSubmitting(false);}
    }
  };

  const mockDiscussions = [
    {
      category: isAr ? 'الدوائر الإقليمية' : 'Regional Circles',
      title: isAr
        ? 'لقاء خَدَمَة حلب: التنسيق للإغاثة الشتوية والإرشاد الشبابي'
        : 'Aleppo Ministry Fellowship: Coordinating Winter Relief & Youth Mentorship',
      author: isAr ? 'القس فادي ك. • حلب' : 'Rev. Fadi K. • Aleppo',
      replies: 14,
      icon: 'groups',
      time: isAr ? 'منذ ساعتين' : '2 hours ago',
    },
    {
      category: isAr ? 'جدار الصلاة' : 'Prayer Wall',
      title: isAr
        ? 'طلب صلاة: من أجل القوة والحكمة لقادة الفرق الخدمية في حمص'
        : 'Prayer Request: Strength & Wisdom for Ministry Team Leaders in Homs',
      author: isAr ? 'الراعي جوزيف م. • حمص' : 'Pastor Joseph M. • Homs',
      replies: 28,
      icon: 'volunteer_activism',
      time: isAr ? 'منذ 5 ساعات' : '5 hours ago',
    },
    {
      category: isAr ? 'رؤى قيادية' : 'Leadership Insights',
      title: isAr
        ? 'تطبيق مقياس DISC للشخصية في مجالس الكنائس وبناء فرق الخدمة'
        : 'Applying DISC Personality Profiles in Church Council & Team Dynamics',
      author: isAr ? 'د. سارة ت. • دمشق' : 'Dr. Sarah T. • Damascus',
      replies: 19,
      icon: 'psychology',
      time: isAr ? 'منذ يوم واحد' : '1 day ago',
    },
    {
      category: isAr ? 'تبادل الموارد' : 'Resource Exchange',
      title: isAr
        ? 'منهج التلمذة الشبابية باللغة العربية: انطباعات ودروس مستفادة'
        : 'Youth Discipleship Curriculum in Arabic: Feedback and Shared Lessons',
      author: isAr ? 'الشماس جورج ب. • اللاذقية' : 'Deacon George B. • Latakia',
      replies: 9,
      icon: 'menu_book',
      time: isAr ? 'منذ يومين' : '2 days ago',
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#F8FCFD] py-8 px-4 sm:px-6 lg:px-8 overflow-hidden font-['Be_Vietnam_Pro']">
      
      {/* BACKGROUND CONTENT - GLASSY BLURRED PREVIEW OF LEADERS LOBBY */}
      <div className="max-w-6xl mx-auto space-y-10 filter blur-[6px] opacity-40 pointer-events-none select-none transition-all duration-700">
        
        {/* HERO BANNER PREVIEW */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#073D55] via-[#0A4B68] to-[#125A7C] text-white p-8 sm:p-12 border border-[#3AA5AF]/30">
          <div className="relative z-10 max-w-3xl space-y-4">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black font-['Cinzel'] text-white">
              {isAr ? 'بهو مجتمع القادة السوريين' : 'Syrian Leaders Community Lobby'}
            </h1>
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
              {isAr
                ? 'مركز تواصل تفاعلي للقادة المسيحيين في سوريا. تواصل مع زملائك القادة، وتبادل التشجيع الروحي، وانضم للدوائر الخدمية الإقليمية، وشارك في المبادرات المجتمعية.'
                : 'Interactive fellowship hub for Christian leaders across Syria. Connect with peer leaders, share pastoral encouragement, join regional ministry circles, and collaborate on community initiatives.'}
            </p>
          </div>
        </section>

        {/* TOPICS & FILTER TABS PREVIEW */}
        <div className="flex flex-wrap gap-3 border-b border-[#073D55]/10 pb-4">
          <div className="px-4 py-2 bg-[#073D55] text-white text-xs font-bold rounded-xl">{isAr ? 'جميع المناقشات' : 'All Discussions'}</div>
          <div className="px-4 py-2 bg-white text-[#073D55] border border-slate-200 text-xs font-bold rounded-xl">{isAr ? 'الدوائر الإقليمية' : 'Regional Circles'}</div>
          <div className="px-4 py-2 bg-white text-[#073D55] border border-slate-200 text-xs font-bold rounded-xl">{isAr ? 'جدار الصلاة' : 'Prayer Wall'}</div>
          <div className="px-4 py-2 bg-white text-[#073D55] border border-slate-200 text-xs font-bold rounded-xl">{isAr ? 'تقييم DISC والقيادة' : 'DISC & Leadership'}</div>
          <div className="px-4 py-2 bg-white text-[#073D55] border border-slate-200 text-xs font-bold rounded-xl">{isAr ? 'فرص الخدمة' : 'Ministry Opportunities'}</div>
        </div>

        {/* DISCUSSION FEEDS PREVIEW */}
        <section className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6">
            {mockDiscussions.map((item, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-6 border border-[#073D55]/10 shadow-sm space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-1 bg-[#F4FAFC] text-[#3AA5AF] font-bold rounded-full border border-[#3AA5AF]/20 flex items-center gap-1.5">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">{item.icon}</span>
                    {item.category}
                  </span>
                  <span className="text-slate-400 font-medium">{item.time}</span>
                </div>
                <h3 className="font-bold text-[#073D55] text-base leading-snug">{item.title}</h3>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500 font-medium">
                  <span>{item.author}</span>
                  <span className="flex items-center gap-1 text-[#3AA5AF] font-bold">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">chat_bubble</span>
                    {item.replies} {isAr ? 'ردود' : 'replies'}
                  </span>
                </div>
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

          {/* Badge & Ping */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-[#073D55] to-[#3AA5AF] text-white rounded-full text-xs font-black uppercase tracking-[0.2em] shadow-md">
            <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping"></span>
            <span>{isAr ? 'قريباً جداً' : 'Coming Soon'}</span>
          </div>

          <div className="space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-[#073D55] text-amber-300 flex items-center justify-center mx-auto shadow-lg border border-[#3AA5AF]/40">
              <span aria-hidden="true" className="material-symbols-outlined text-3xl">forum</span>
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black font-['Cinzel'] text-[#073D55] leading-tight">
              {isAr ? 'بهو القادة' : 'Leaders Lobby'}
            </h2>

            <p className="text-xs sm:text-sm text-[#52686B] max-w-lg mx-auto leading-relaxed">
              {isAr
                ? 'ملتقى رقمي تفاعلي للقادة المسيحيين في سوريا للتواصل، والتشجيع الروحي، والانضمام للدوائر الإقليمية، وتنسيق المشاريع الميدانية المشتركة.'
                : 'An interactive digital fellowship hub for Christian leaders across Syria. Connect with peers, share pastoral encouragement, join regional ministry circles, and coordinate joint community projects.'}
            </p>
          </div>

          {/* Subscription / Notification Form */}
          <div className="pt-2 max-w-md mx-auto">
            {submitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center justify-center gap-2 text-emerald-800 text-xs font-bold shadow-xs">
                <span aria-hidden="true" className="material-symbols-outlined text-emerald-600">check_circle</span>
                <span>{isAr ? 'شكراً لك! سنقوم بإعلامك فور افتتاح بهو القادة.' : 'Thank you! We will notify you as soon as the Leaders Lobby opens.'}</span>
              </div>
            ) : (
              <form onSubmit={handleNotifySubmit} className="flex flex-col sm:flex-row gap-2">
                {submitError&&<p role="alert" className="text-red-700">{submitError}</p>}
                <input
                  type="email"
                  required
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
                  <span>{isAr ? 'إعلامي عند الافتتاح' : 'Get Notified'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Secondary Actions */}
          <div className="pt-2 border-t border-[#073D55]/10 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold">
            <button
              onClick={() => setSuggestModalOpen(true)}
              className="text-[#073D55] hover:text-[#3AA5AF] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">add_comment</span>
              <span>{isAr ? 'اقترح ميزة مجتمعية' : 'Suggest a Community Feature'}</span>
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
                <span>{isAr ? 'اقتراح ميزة مجتمعية' : 'Suggest a Community Feature'}</span>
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
                <p className="text-xs text-[#778C8E]">{isAr ? 'سيقوم فريق التطوير بمراجعة ملاحظاتك.' : 'Our development team will review your feedback.'}</p>
              </div>
            ) : (
              <form onSubmit={handleSuggestSubmit} className="space-y-4">
                {submitError&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{submitError}</p>}
                <p className="text-xs text-[#778C8E]">
                  {isAr
                    ? 'ما هي القنوات أو الأدوات أو ميزات التفاعل التي ترغب برؤيتها في بهو القادة؟'
                    : 'What channels, tools, or interaction features would you like to see in the Leaders Lobby?'}
                </p>
                <textarea
                  required
                  rows={4}
                  value={suggestion}
                  onChange={(e) => setSuggestion(e.target.value)}
                  placeholder={isAr ? 'صف فكرتك أو الميزة المطلوبة...' : 'Describe your idea or feature request...'}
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
                    {isAr ? 'إرسال الفكرة' : 'Submit Feature Idea'}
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
