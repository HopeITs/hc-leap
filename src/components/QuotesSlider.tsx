import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';

export interface QuoteItem {
  id: string;
  quote: string;
  quoteAr?: string;
  author: string;
  authorAr?: string;
  category: string;
  categoryAr?: string;
  isBiblical?: boolean;
}

export const LEADERSHIP_QUOTES: QuoteItem[] = [
  // John C. Maxwell Quotes
  {
    id: 'jcm-1',
    quote: 'A leader is one who knows the way, goes the way, and shows the way.',
    quoteAr: 'القائد هو من يعرف الطريق، ويسلك الطريق، ويُرشد الآخرين إليه.',
    author: 'John C. Maxwell',
    authorAr: 'جون سي. ماكسويل',
    category: 'Maxwell Leadership',
    categoryAr: 'قيادة ماكسويل',
  },
  {
    id: 'jcm-2',
    quote: 'Leadership is not about titles, positions or flowcharts. It is about one life influencing another.',
    quoteAr: 'القيادة ليست بالمناصب أو المسميات الوظيفية، بل بقدرتك على التأثير في حياة إنسان آخر.',
    author: 'John C. Maxwell',
    authorAr: 'جون سي. ماكسويل',
    category: 'Maxwell Leadership',
    categoryAr: 'قيادة ماكسويل',
  },
  {
    id: 'jcm-3',
    quote: 'Leadership is influence - nothing more, nothing less.',
    quoteAr: 'القيادة هي التأثير - لا أكثر ولا أقل.',
    author: 'John C. Maxwell',
    authorAr: 'جون سي. ماكسويل',
    category: 'Maxwell Leadership',
    categoryAr: 'قيادة ماكسويل',
  },
  {
    id: 'jcm-4',
    quote: 'A great leader\'s courage to fulfill his vision comes from passion, not position.',
    quoteAr: 'شجاعة القائد العظيم لتحقيق رؤيته تنبع من الشغف الخادِم، لا من المنصب.',
    author: 'John C. Maxwell',
    authorAr: 'جون سي. ماكسويل',
    category: 'Maxwell Leadership',
    categoryAr: 'قيادة ماكسويل',
  },

  // Biblical Quotes (Servant Leadership)
  {
    id: 'bib-1',
    quote: 'Whoever wants to become great among you must be your servant, and whoever wants to be first must be slave of all.',
    quoteAr: 'مَنْ أَرَادَ أَنْ يَكُونَ فِيكُمْ عَظِيمًا فَلْيَكُنْ لَكُمْ خَادِمًا، وَمَنْ أَرَادَ أَنْ يَكُونَ فِيكُمْ أَوَّلاً فَلْيَكُنْ لِلْجَمِيعِ عَبْدًا.',
    author: '(Mark 10:43-44, NIV)',
    authorAr: '(مرقس ١٠: ٤٣-٤٤)',
    category: 'Servant Leadership',
    categoryAr: 'القيادة الخادمة',
    isBiblical: true,
  },
  {
    id: 'bib-2',
    quote: 'Where there is no guidance, a people falls, but in an abundance of counselors there is safety.',
    quoteAr: 'حَيْثُ لاَ تَدْبِيرٌ يَسْقُطُ الشَّعْبُ، أَمَّا الْخَلاَصُ فَبِكَثْرَةِ الْمُشِيرِينَ.',
    author: '(Proverbs 11:14, ESV)',
    authorAr: '(أمثال ١١: ١٤)',
    category: 'Wisdom & Counsel',
    categoryAr: 'الحكمة والمشورة',
    isBiblical: true,
  },
  {
    id: 'bib-3',
    quote: 'Do nothing out of selfish ambition or vain conceit. Rather, in humility value others above yourselves, not looking to your own interests but each of you to the interests of the others.',
    quoteAr: 'لاَ شَيْئًا بِبِثَاقٍ أَوْ بِمَجْدٍ بَاطِلٍ، بَلْ بِتَوَاضُعٍ حَاسِبِينَ الآخَرِينَ أَفْضَلَ مِنْ أَنْفُسِهِمْ، لاَ تَنظُرُوا كُلُّ وَاحِدٍ إِلَى مَا هُوَ لِنَفْسِهِ، بَلْ كُلُّ وَاحِدٍ إِلَى مَا هُوَ لِلآخَرِينَ أَيْضًا.',
    author: '(Philippians 2:3-4, NIV)',
    authorAr: '(فيليبي ٢: ٣-٤)',
    category: 'Humility & Service',
    categoryAr: 'التواضع والخدمة',
    isBiblical: true,
  },
  {
    id: 'bib-4',
    quote: 'Be shepherds of God’s flock that is under your care, watching over them—not because you must, but because you are willing... not lording it over those entrusted to you, but being examples to the flock.',
    quoteAr: 'ارْعَوْا رَعِيَّةَ اللهِ الَّتِي بَيْنَكُمْ نَاظِرِينَ لاَ عَنْ إِكْرَاهٍ بَلْ بِالاِخْتِيَارِ... وَلاَ كَمَنْ يَسْتَوْلِي عَلَى الأَنِصَبَةِ بَلْ صَائِرِينَ أَمْثِلَةً لِلرَّعِيَّةِ.',
    author: '(1 Peter 5:2-3, NIV)',
    authorAr: '(١ بطرس ٥: ٢-٣)',
    category: 'Shepherding & Example',
    categoryAr: 'الرعاية والقدوة',
    isBiblical: true,
  },

  // General Famous Leadership Quotes
  {
    id: 'gen-1',
    quote: 'Leadership is not about being in charge. Leadership is about taking care of those in your charge.',
    quoteAr: 'القيادة ليست أن تكون في موضع السلطة، بل أن تعتني بالذين هم تحت مسؤوليتك.',
    author: 'Simon Sinek',
    authorAr: 'سايمون سينك',
    category: 'Care & Stewardship',
    categoryAr: 'العناية والأمانة',
  },
  {
    id: 'gen-2',
    quote: 'A genuine leader is not a searcher for consensus but a molder of consensus.',
    quoteAr: 'القائد الحقيقي ليس باحثاً مجرداً عن التوافق، بل صانع للتوافق والوحدة.',
    author: 'Martin Luther King Jr.',
    authorAr: 'مارتن لوثر كينغ جونيور',
    category: 'Visionary Leadership',
    categoryAr: 'القيادة الرؤيوية',
  },
  {
    id: 'gen-3',
    quote: 'It is better to lead from behind and to put others in front, especially when you celebrate victory when nice things occur. You take the front line when there is danger. Then people will appreciate your leadership.',
    quoteAr: 'الأفضل أن تقود من الخلف وتضع الآخرين في الواجهة عند النجاح والاحتفال، وأن تتصدر الخطوط الأمامية عند المخاطر.',
    author: 'Nelson Mandela',
    authorAr: 'نيلسون مانديلا',
    category: 'Courage & Selflessness',
    categoryAr: 'الشجاعة والتجرد',
  },
  {
    id: 'gen-4',
    quote: 'The task of leadership is not to put greatness into humanity, but to elicit it, for the greatness is already there.',
    quoteAr: 'مهمة القيادة ليست غرس العظمة في الإنسان، بل استخراج العظمة الكامنة فيه أصلاً.',
    author: 'John Buchan',
    authorAr: 'جون باكان',
    category: 'Empowerment',
    categoryAr: 'التمكين والبناء',
  },
  {
    id: 'gen-5',
    quote: 'Leadership is the art of getting someone else to do something you want done because he wants to do it.',
    quoteAr: 'القيادة هي فن تحفيز الآخرين للقيام بعمل ما برغبة وشغف حقيقي منهم.',
    author: 'Dwight D. Eisenhower',
    authorAr: 'دوايت أيزنهاور',
    category: 'Influence & Motivation',
    categoryAr: 'التأثير والتحفيز',
  },
];

export const QUOTES_STORAGE_KEY = 'leap_leadership_quotes_v1';

export const getStoredQuotes = (): QuoteItem[] => {
  try {
    const saved = localStorage.getItem(QUOTES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error loading quotes from localStorage:', e);
  }
  return LEADERSHIP_QUOTES;
};

export const saveStoredQuotes = (quotes: QuoteItem[]) => {
  try {
    localStorage.setItem(QUOTES_STORAGE_KEY, JSON.stringify(quotes));
    window.dispatchEvent(new Event('quotes-updated'));
  } catch (e) {
    console.error('Error saving quotes to localStorage:', e);
  }
};

// Fisher-Yates shuffle algorithm
const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export const QuotesSlider: React.FC = () => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  // Shuffled on initial mount
  const [quotes, setQuotes] = useState<QuoteItem[]>(() => shuffleArray(getStoredQuotes()));
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const handleQuotesUpdate = () => {
      setQuotes(shuffleArray(getStoredQuotes()));
      setCurrentIndex(0);
    };
    window.addEventListener('quotes-updated', handleQuotesUpdate);
    return () => window.removeEventListener('quotes-updated', handleQuotesUpdate);
  }, []);

  const currentQuote = quotes[currentIndex] || quotes[0];

  const displayQuote = isAr ? (currentQuote.quoteAr || currentQuote.quote) : currentQuote.quote;
  const displayAuthor = isAr ? (currentQuote.authorAr || currentQuote.author) : currentQuote.author;
  const displayCategory = isAr ? (currentQuote.categoryAr || currentQuote.category) : currentQuote.category;

  const handleNext = useCallback(() => {
    if (quotes.length === 0) return;
    setCurrentIndex((prevIndex) => (prevIndex + 1) % quotes.length);
  }, [quotes.length]);

  const handlePrev = useCallback(() => {
    if (quotes.length === 0) return;
    setCurrentIndex((prevIndex) => (prevIndex === 0 ? quotes.length - 1 : prevIndex - 1));
  }, [quotes.length]);

  // Auto-slide every 18 seconds (long time as requested)
  useEffect(() => {
    if (quotes.length <= 1) return;
    const interval = setInterval(() => {
      handleNext();
    }, 18000);
    return () => clearInterval(interval);
  }, [handleNext, quotes.length]);

  if (!currentQuote || quotes.length === 0) {
    return null;
  }

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-[#073D55] via-[#094863] to-[#0A5676] text-white rounded-3xl p-5 sm:p-6 border border-[#3AA5AF]/30 shadow-xl min-h-[260px] h-full flex flex-col justify-between">
      {/* Decorative background accent elements */}
      <div className="absolute -top-16 -right-16 w-48 h-48 bg-[#3AA5AF]/10 rounded-full blur-2xl pointer-events-none"></div>
      <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-amber-400/10 rounded-full blur-2xl pointer-events-none"></div>

      {/* Large Quote Mark Icon in Background */}
      <div className="absolute right-4 top-2 opacity-10 pointer-events-none select-none text-[#3AA5AF]">
        <span className="material-symbols-outlined text-[120px] sm:text-[150px]">format_quote</span>
      </div>

      <div className="relative z-10 space-y-3 flex-1 flex flex-col justify-between">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#3AA5AF]/20 text-[#3AA5AF] border border-[#3AA5AF]/40 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-base">format_quote</span>
            </span>
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#3AA5AF] font-['Cinzel']">
              {isAr ? 'تأملات وكلمات قيادية' : 'Leadership Reflections'}
            </h2>
          </div>

          {/* Category Tag */}
          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shadow-xs shrink-0 ${
            currentQuote.isBiblical 
              ? 'bg-amber-400/20 text-amber-300 border-amber-400/40' 
              : 'bg-[#3AA5AF]/20 text-[#3AA5AF] border-[#3AA5AF]/40'
          }`}>
            {currentQuote.isBiblical ? '✝ ' : ''}{displayCategory}
          </span>
        </div>

        {/* Quote Card Display with fixed text line clamping to preserve exact height */}
        <div className="my-1 flex-1 flex flex-col justify-center min-h-[100px]">
          <blockquote className="space-y-2.5">
            <p className="text-sm sm:text-base md:text-lg font-serif text-white leading-relaxed font-['Cinzel'] font-normal tracking-wide line-clamp-4 text-justify">
              "{displayQuote}"
            </p>

            <footer className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
              <span className="w-4 h-0.5 bg-gradient-to-r from-amber-400 to-[#3AA5AF] rounded-full"></span>
              <span>{displayAuthor}</span>
            </footer>
          </blockquote>
        </div>

        {/* Footer Navigation Controls */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          
          {/* Index indicator */}
          <span className="text-[11px] text-slate-300 font-medium">
            {currentIndex + 1} / {quotes.length}
          </span>

          {/* Dots Indicator */}
          <div className="flex items-center gap-1 max-w-[120px] overflow-hidden py-1">
            {quotes.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`transition-all rounded-full cursor-pointer ${
                  idx === currentIndex
                    ? 'w-4 h-1.5 bg-amber-400'
                    : 'w-1.5 h-1.5 bg-white/30 hover:bg-white/60'
                }`}
                aria-label={`Go to quote ${idx + 1}`}
              />
            ))}
          </div>

          {/* Next / Prev Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrev}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-[#3AA5AF] hover:text-[#073D55] text-white flex items-center justify-center transition-all cursor-pointer border border-white/10 active:scale-95"
              aria-label="Previous quote"
            >
              <span className="material-symbols-outlined text-base">chevron_left</span>
            </button>

            <button
              onClick={handleNext}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-[#3AA5AF] hover:text-[#073D55] text-white flex items-center justify-center transition-all cursor-pointer border border-white/10 active:scale-95"
              aria-label="Next quote"
            >
              <span className="material-symbols-outlined text-base">chevron_right</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
