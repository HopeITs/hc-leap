import React, { useState, useEffect } from 'react';
import { CalendarEvent } from '../types';
import { fetchProgramEntries } from '../utils/programApi';
import { useLanguage } from '../context/LanguageContext';

interface CalendarHighlightsCardProps {
  onNavigateCalendar?: () => void;
}

export const CalendarHighlightsCard: React.FC<CalendarHighlightsCardProps> = ({
  onNavigateCalendar,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedEventModal, setSelectedEventModal] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    let active=true;void fetchProgramEntries().then(data=>{if(active)setEvents(data.events.filter(event=>event.publicationStatus==='published'));}).catch(()=>{if(active)setEvents([]);});return()=>{active=false;};
  }, []);

  // Format today's date YYYY-MM-DD
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0]; // e.g. "2026-08-10"

  // Find today's events
  const todayEvents = events.filter((e) => e.date === todayStr);

  // Find upcoming events sorted by date ascending
  const upcomingEvents = events
    .filter((e) => e.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Primary event to feature (either today's event or the very next upcoming event)
  const featuredEvent = todayEvents.length > 0 ? todayEvents[0] : upcomingEvents[0];

  // Rest of upcoming events (excluding featured event if featured is in the list)
  const listEvents = upcomingEvents
    .filter((e) => e.id !== featuredEvent?.id)
    .slice(0, 3);

  // Helper to format date display (e.g., "AUG 12" / "١٢ أغسطس")
  const formatDateBadge = (dateStr: string) => {
    if (!dateStr) return { day: '', month: '' };
    const parts = dateStr.split('-');
    if (parts.length !== 3) return { day: dateStr, month: '' };
    const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    
    const day = parts[2];
    const month = d.toLocaleDateString(isAr ? 'ar-SY' : 'en-US', { month: 'short' }).toUpperCase();
    return { day, month };
  };

  // Helper for days remaining counter
  const getDaysRemaining = (dateStr: string) => {
    if (!dateStr) return '';
    const eventDate = new Date(dateStr);
    const todayDate = new Date(todayStr);
    const diffTime = eventDate.getTime() - todayDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return isAr ? 'اليوم' : 'Today';
    if (diffDays === 1) return isAr ? 'غداً' : 'Tomorrow';
    if (diffDays < 0) return isAr ? 'مكتمل' : 'Completed';
    return isAr ? `بعد ${diffDays} أيام` : `In ${diffDays} days`;
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Initiative Launch':
        return 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-800';
      case 'Training Session':
        return 'bg-[#3AA5AF]/20 text-[#073D55] border-[#3AA5AF]/40 dark:bg-[#3AA5AF]/30 dark:text-[#3AA5AF] dark:border-[#3AA5AF]/50';
      case 'Spiritual Retreat':
        return 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/80 dark:text-purple-200 dark:border-purple-800';
      case 'Community Outreach':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-800';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-3xl border border-[#073D55]/10 shadow-sm space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#073D55]/10 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#3AA5AF] mb-1">
            <span aria-hidden="true" className="material-symbols-outlined text-base">campaign</span>
            <span>{isAr ? 'نبض المجتمع والأنشطة • كن على اطلاع' : 'Stay Connected & Informed • Community Pulse'}</span>
          </div>
          <h2 className="text-2xl font-extrabold text-[#073D55] font-['Cinzel'] flex items-center gap-2">
            <span>{isAr ? 'تجدّد باستمرار: أحداث اليوم واللقاءات القادمة' : 'Keep Updated: Today\'s Spotlight & Upcoming Gatherings'}</span>
          </h2>
        </div>

        {onNavigateCalendar && (
          <button
            onClick={onNavigateCalendar}
            className="px-4 py-2 bg-[#F4FAFC] hover:bg-[#3AA5AF] text-[#073D55] hover:text-[#073D55] font-bold text-xs rounded-xl border border-[#073D55]/15 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs group self-start sm:self-auto"
          >
            <span>{isAr ? 'عرض التقويم الكامل' : 'View Full Calendar'}</span>
            <span aria-hidden="true" className="material-symbols-outlined text-base group-hover:translate-x-1 transition-transform rtl:rotate-180">
              arrow_forward
            </span>
          </button>
        )}
      </div>

      {/* Grid Layout: Featured Spotlight Card on Left, Upcoming Events List on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT COLUMN: Featured Highlight Event (Today or Next Immediate Event) */}
        {featuredEvent ? (
          <div className="lg:col-span-6 bg-gradient-to-br from-[#073D55] via-[#052B3C] to-[#031E2A] text-white p-6 rounded-2xl border-2 border-[#3AA5AF]/50 shadow-md relative overflow-hidden flex flex-col justify-between space-y-4 group">
            {/* Background Glow */}
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-[#3AA5AF]/20 rounded-full blur-2xl pointer-events-none"></div>

            {/* Top Ribbon & Status Tag */}
            <div className="flex items-center justify-between gap-2 relative z-10">
              {featuredEvent.date === todayStr ? (
                <span className="px-3 py-1 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-[11px] font-black uppercase tracking-wider rounded-full shadow-xs flex items-center gap-1.5 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-slate-950"></span>
                  <span>{isAr ? 'فعالية اليوم' : 'TODAY\'S EVENT'}</span>
                </span>
              ) : (
                <span className="px-3 py-1 bg-[#3AA5AF] text-[#073D55] text-[11px] font-black uppercase tracking-wider rounded-full shadow-xs flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">schedule</span>
                  <span>{isAr ? 'الحدث القادم القريب' : 'NEXT UPCOMING'}</span>
                </span>
              )}

              <span className="text-[10px] font-mono font-bold bg-white/10 text-slate-200 px-2.5 py-1 rounded-lg backdrop-blur-xs border border-white/10">
                {getDaysRemaining(featuredEvent.date)}
              </span>
            </div>

            {/* Event Details */}
            <div className="space-y-3 relative z-10 my-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${getCategoryColor(featuredEvent.category)}`}>
                  {featuredEvent.category}
                </span>
                <span className="text-xs text-[#3AA5AF] font-bold flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">location_city</span>
                  <span>{featuredEvent.city}</span>
                </span>
              </div>

              <h3 className="text-lg md:text-xl font-bold font-['Cinzel'] text-white leading-snug group-hover:text-[#3AA5AF] transition-colors">
                {featuredEvent.title}
              </h3>

              <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                {featuredEvent.description}
              </p>

              {/* Date, Time, Location Bar */}
              <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-200">
                <div className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">event</span>
                  <span>{featuredEvent.date}</span>
                </div>
                {featuredEvent.time && (
                  <div className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">schedule</span>
                    <span>{featuredEvent.time}</span>
                  </div>
                )}
                {featuredEvent.location && (
                  <div className="flex items-center gap-1.5 sm:col-span-2 text-slate-300">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">location_on</span>
                    <span className="truncate">{featuredEvent.location}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 relative z-10 text-xs">
              <span className="text-[11px] text-slate-300 flex items-center gap-1">
                <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">person</span>
                <span>{featuredEvent.organizerName}</span>
              </span>

              <button
                onClick={() => setSelectedEventModal(featuredEvent)}
                className="px-3 py-1.5 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>{isAr ? 'تفاصيل الفعالية' : 'Event Details'}</span>
                <span aria-hidden="true" className="material-symbols-outlined text-sm">info</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-6 bg-[#F4FAFC] p-6 rounded-2xl border border-[#073D55]/10 flex flex-col items-center justify-center text-center space-y-2 text-[#778C8E]">
            <span aria-hidden="true" className="material-symbols-outlined text-3xl text-[#3AA5AF]">event_busy</span>
            <p className="text-xs font-bold">{isAr ? 'لا توجد فعاليات قادمة مسجلة حالياً' : 'No upcoming events currently scheduled.'}</p>
          </div>
        )}

        {/* RIGHT COLUMN: Upcoming Events List */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-[#073D55]/10 pb-2">
            <h4 className="text-xs font-bold text-[#073D55] uppercase tracking-wider flex items-center gap-1.5">
              <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">upcoming</span>
              <span>{isAr ? 'الفعاليات القادمة قريباً' : 'Coming Soon'}</span>
            </h4>
            <span className="text-[10px] text-[#778C8E] font-mono font-bold">
              {upcomingEvents.length} {isAr ? 'أنشطة' : 'Events'}
            </span>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {listEvents.length > 0 ? (
              listEvents.map((evt) => {
                const { day, month } = formatDateBadge(evt.date);
                return (
                  <div
                    key={evt.id}
                    onClick={() => setSelectedEventModal(evt)}
                    className="p-3 bg-[#F4FAFC] hover:bg-[#E6F4F6] rounded-2xl border border-[#073D55]/10 hover:border-[#3AA5AF]/60 transition-all cursor-pointer flex items-center justify-between gap-3 group shadow-2xs"
                  >
                    <div className="flex items-center gap-3">
                      {/* Date Box Badge */}
                      <div className="w-12 h-12 bg-[#073D55] text-white rounded-xl flex flex-col items-center justify-center shrink-0 border border-[#3AA5AF]/40 group-hover:bg-[#3AA5AF] group-hover:text-[#073D55] transition-colors">
                        <span className="text-sm font-black leading-none font-mono">{day}</span>
                        <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5 leading-none">{month}</span>
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-white text-[#073D55] border border-[#073D55]/10">
                            {evt.category}
                          </span>
                          <span className="text-[10px] text-[#3AA5AF] font-bold">
                            {evt.city}
                          </span>
                        </div>
                        <h5 className="text-xs font-bold text-[#073D55] group-hover:text-[#3AA5AF] transition-colors line-clamp-1">
                          {evt.title}
                        </h5>
                        <p className="text-[10px] text-[#778C8E] line-clamp-1">
                          {evt.time ? `${evt.time} • ` : ''}{evt.location}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="text-[10px] font-mono font-bold text-[#3AA5AF] bg-white px-2 py-0.5 rounded-md border border-[#073D55]/10 block">
                        {getDaysRemaining(evt.date)}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-[#778C8E] italic py-4 text-center">
                {isAr ? 'لا توجد أية فعاليات أخرى قادمة.' : 'No other upcoming events.'}
              </p>
            )}
          </div>

          {onNavigateCalendar && (
            <div className="pt-2 border-t border-[#073D55]/10 flex items-center justify-end">
              <button
                onClick={onNavigateCalendar}
                className="text-xs font-bold text-[#3AA5AF] hover:text-[#073D55] flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>{isAr ? 'استعراض كافة الأنشطة ورزنامة السنة' : 'Browse full calendar & annual schedule'}</span>
                <span aria-hidden="true" className="material-symbols-outlined text-sm rtl:rotate-180">arrow_forward</span>
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Quick Event Detail Modal */}
      {selectedEventModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#052b3c] text-[#073D55] dark:text-white max-w-lg w-full rounded-3xl p-6 shadow-2xl border border-[#3AA5AF]/30 space-y-4 animate-fade-in relative">
            <button
              onClick={() => setSelectedEventModal(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 dark:bg-[#073D55] text-slate-600 dark:text-slate-300 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-lg">close</span>
            </button>

            <div className="space-y-1">
              <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border inline-block ${getCategoryColor(selectedEventModal.category)}`}>
                {selectedEventModal.category}
              </span>
              <h3 className="text-lg font-bold font-['Cinzel'] leading-snug">
                {selectedEventModal.title}
              </h3>
            </div>

            <div className="bg-[#F4FAFC] dark:bg-[#02131d] p-3 rounded-2xl space-y-2 text-xs border border-[#073D55]/10 dark:border-[#3AA5AF]/20">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">event</span>
                <span><strong>{isAr ? 'التاريخ:' : 'Date:'}</strong> {selectedEventModal.date} ({getDaysRemaining(selectedEventModal.date)})</span>
              </div>
              {selectedEventModal.time && (
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">schedule</span>
                  <span><strong>{isAr ? 'الوقت:' : 'Time:'}</strong> {selectedEventModal.time}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">location_city</span>
                <span><strong>{isAr ? 'المدينة والمركز:' : 'City & Hub:'}</strong> {selectedEventModal.city}</span>
              </div>
              {selectedEventModal.location && (
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">location_on</span>
                  <span><strong>{isAr ? 'الموقع:' : 'Location:'}</strong> {selectedEventModal.location}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">person</span>
                <span><strong>{isAr ? 'المنظم:' : 'Organizer:'}</strong> {selectedEventModal.organizerName}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedEventModal.description}
            </p>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
              {onNavigateCalendar && (
                <button
                  onClick={() => {
                    setSelectedEventModal(null);
                    onNavigateCalendar();
                  }}
                  className="px-4 py-2 bg-[#3AA5AF] text-[#073D55] font-bold text-xs rounded-xl hover:bg-[#4cbcc7] cursor-pointer flex items-center gap-1.5"
                >
                  <span>{isAr ? 'الذهاب إلى صفحة التقويم' : 'Go to Calendar Page'}</span>
                  <span aria-hidden="true" className="material-symbols-outlined text-sm rtl:rotate-180">arrow_forward</span>
                </button>
              )}

              <button
                onClick={() => setSelectedEventModal(null)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl hover:bg-slate-300 cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
