import React, { useState, useEffect } from 'react';
import { LeaderProfile, CalendarEvent, InitiativeItem, CityOption, UserRole } from '../types';
import { LeapLogoSvg } from './LeapLogoSvg';
import { LeaderAvatar } from './GhostAvatar';
import { useLanguage } from '../context/LanguageContext';
import { createCalendarFile, eventDateLines, localDateValue, progressValue, PROGRAM_TIME_ZONE } from '../utils/calendar';
import {actingProfile} from '../utils/accessPolicy';
import {createCalendarEvent,createInitiative,fetchProgramEntries,toggleProgramRsvp,type Published} from '../utils/programApi';

interface MonthlyCalendarViewProps {
  profiles: LeaderProfile[];
  currentUserId: string;
  isAdmin: boolean;
  userRole?: UserRole;
  onSelectProfile?: (id: string) => void;
  onNavigateLobby?: () => void;
}


export const MonthlyCalendarView: React.FC<MonthlyCalendarViewProps> = ({
  profiles,
  currentUserId,
  isAdmin,
  userRole,
  onSelectProfile,
  onNavigateLobby,
}) => {
  const { t } = useLanguage();
  const activeProfile=actingProfile(profiles,currentUserId);

  // Calendar state
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [viewMode, setViewMode] = useState<'calendar' | 'initiatives' | 'list'>('calendar');

  // Loaded Events & Initiatives
  const [events, setEvents] = useState<Published<CalendarEvent>[]>([]);
  const [initiatives, setInitiatives] = useState<Published<InitiativeItem>[]>([]);

  // Filters
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');

  // Selected event for detail view
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [selectedInitiative, setSelectedInitiative] = useState<InitiativeItem | null>(null);

  // Modal forms
  const [showAddEventModal, setShowAddEventModal] = useState<boolean>(false);
  const [showAddInitiativeModal, setShowAddInitiativeModal] = useState<boolean>(false);

  // New Event Form State
  const [newEvent, setNewEvent] = useState<Partial<CalendarEvent>>({
    title: '',
    description: '',
    date: localDateValue(),
    time: '10:00 AM - 12:00 PM',
    timeZone: PROGRAM_TIME_ZONE,
    category: 'Training Session',
    city: activeProfile?.city || 'Aleppo',
    location: '',
    organizerName: activeProfile ? activeProfile.fullName : 'Christian Hope Center Admin',
    status: 'Upcoming',
    targetAudience: '',
  });

  // New Initiative Form State
  const [newInitiative, setNewInitiative] = useState<Partial<InitiativeItem>>({
    title: '',
    description: '',
    city: activeProfile?.city || 'Aleppo',
    leadName: activeProfile ? activeProfile.fullName : 'Leader Name',
    category: 'Youth & Community Leadership',
    startDate: localDateValue(),
    targetCompletionDate: '',
    status: 'Active',
    progressPercentage: 0,
    keyObjectives: ['', ''],
  });

  // Success Notification
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string>('');
  const [actionError, setActionError] = useState<string>('');
  // Attendee names keyed by profile id, sent by the server with the entries that use
  // them. The client holds one page of the directory, so it cannot resolve an
  // arbitrary participant itself; without this the interface printed raw UUIDs.
  const [rsvpNames, setRsvpNames] = useState<Record<string, string>>({});

  // Shared records are loaded from the server. Browser storage is never authoritative.
  useEffect(() => {
    let cancelled=false;
    void fetchProgramEntries().then(result=>{if(!cancelled){setEvents(result.events);setInitiatives(result.initiatives);setRsvpNames(result.rsvpNames??{});}})
      .catch(error=>{if(!cancelled)setActionError(error instanceof Error?error.message:'Could not load the shared calendar.');});
    return()=>{cancelled=true;};
  }, []);

  // Calendar Math
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon...

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // RSVP toggle handler
  const handleToggleRsvp = async (eventId: string) => {
    if(activeProfile?.status !== 'Approved') {setActionError('Account approval is required.');return;}
    try{const result=await toggleProgramRsvp(eventId);setRsvpNames(current=>({...current,...(result.rsvpNames??{})}));setEvents(prev=>prev.map(evt=>evt.id===eventId?{...evt,rsvps:result.rsvps}:evt));setSelectedEvent(current=>current?.id===eventId?{...current,rsvps:result.rsvps}:current);setActionSuccessMsg('Your RSVP status has been saved.');setTimeout(()=>setActionSuccessMsg(''),3500);}
    catch(error){setActionError(error instanceof Error?error.message:'Could not update RSVP.');}
  };

  // Add Event submit
  const handleAddEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(activeProfile?.status !== 'Approved') {setActionError('Account approval is required.');return;}
    if (!newEvent.title || !newEvent.date || !newEvent.location) return;
    try {
      eventDateLines({ date: newEvent.date, time: newEvent.time, timeZone: PROGRAM_TIME_ZONE });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Invalid event time.');
      return;
    }

    const created = {
      title: newEvent.title || 'Untitled Event',
      description: newEvent.description || '',
      date: newEvent.date,
      time: newEvent.time || undefined,
      timeZone: PROGRAM_TIME_ZONE,
      category: (newEvent.category as any) || 'Training Session',
      city: (newEvent.city as any) || 'Aleppo',
      location: newEvent.location || 'Christian Hope Center',
      initiativeId: newEvent.initiativeId,
      initiativeTitle: newEvent.initiativeTitle,
      status: (newEvent.status as any) || 'Upcoming',
      targetAudience: newEvent.targetAudience || '',
    };
    let stored:Published<CalendarEvent>;
    try{stored=(await createCalendarEvent(created)).entry;}catch(error){setActionError(error instanceof Error?error.message:'Event was not saved.');return;}
    setEvents((prev) => [stored, ...prev]);
    setShowAddEventModal(false);
    setActionSuccessMsg(`Event "${stored.title}" was submitted for administrator approval.`);
    setTimeout(() => setActionSuccessMsg(''), 4000);

    // Reset form
    setNewEvent({
      title: '',
      description: '',
      date: localDateValue(),
      time: '10:00 AM - 12:00 PM',
      category: 'Training Session',
      city: activeProfile?.city || 'Aleppo',
      location: '',
      organizerName: activeProfile ? activeProfile.fullName : 'Admin',
      status: 'Upcoming',
      targetAudience: '',
    });
  };

  // Add Initiative submit
  const handleAddInitiativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(activeProfile?.status !== 'Approved') {setActionError('Account approval is required.');return;}
    if (!newInitiative.title || !newInitiative.description) return;
    // Read submitted controls so native date entry/autofill cannot submit stale state.
    const fields = new FormData(e.currentTarget as HTMLFormElement);
    const startDate = String(fields.get('startDate') || '');
    const targetCompletionDate = String(fields.get('targetCompletionDate') || '');
    let progress: number;
    try {
      progress = progressValue(fields.get('progressPercentage'));
      eventDateLines({ date: startDate });
      eventDateLines({ date: targetCompletionDate });
      if (targetCompletionDate < startDate) throw new Error('Target completion cannot be before the start date.');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Invalid initiative dates or progress.');
      return;
    }

    const created = {
      title: newInitiative.title || 'New Initiative',
      description: newInitiative.description || '',
      city: (newInitiative.city as any) || 'Aleppo',
      category: newInitiative.category || 'Youth Leadership',
      startDate,
      targetCompletionDate,
      status: (newInitiative.status as any) || 'Active',
      progressPercentage: progress,
      keyObjectives: (newInitiative.keyObjectives || []).filter((o) => o.trim() !== ''),
      upcomingMilestones: [],
    };

    let stored:Published<InitiativeItem>;
    try{stored=(await createInitiative(created)).entry;}catch(error){setActionError(error instanceof Error?error.message:'Initiative was not saved.');return;}
    setInitiatives((prev) => [stored, ...prev]);
    setShowAddInitiativeModal(false);
    setActionSuccessMsg(`Initiative "${stored.title}" was submitted for administrator approval.`);
    setTimeout(() => setActionSuccessMsg(''), 4000);
  };

  // Filtered Events
  const filteredEvents = events.filter((evt) => {
    const matchesCity = selectedCity === 'All Cities' || evt.city === selectedCity || evt.city === 'All Cities';
    const matchesCategory = selectedCategory === 'All Categories' || evt.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || evt.status === selectedStatus;
    const matchesSearch =
      searchQuery.trim() === '' ||
      evt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.organizerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCity && matchesCategory && matchesStatus && matchesSearch;
  });

  // Filtered Initiatives
  const filteredInitiatives = initiatives.filter((init) => {
    const matchesCity = selectedCity === 'All Cities' || init.city === selectedCity || init.city === 'All Cities';
    const matchesSearch =
      searchQuery.trim() === '' ||
      init.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      init.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      init.leadName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCity && matchesSearch;
  });

  // Helper for Category color styling
  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'Initiative Launch':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Training Session':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'Spiritual Retreat':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Community Outreach':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Youth Seminar':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'Evaluation':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-teal-100 text-teal-800 border-teal-300';
    }
  };

  // Export the event's actual time in its declared program time zone.
  const handleDownloadIcs = (evt: CalendarEvent) => {
    try {
      const blob = new Blob([createCalendarFile(evt)], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `leap-event-${encodeURIComponent(evt.id)}.ics`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Calendar export failed.');
    }
  };
  return (
    <div className="w-full min-w-0 max-w-[1280px] 2xl:max-w-[1600px] mx-auto px-3 sm:px-4 md:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 font-['Be_Vietnam_Pro']">
      {actionError && <div role="alert" className="fixed bottom-4 left-4 right-4 z-[60] rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 shadow-lg flex items-center justify-between gap-3"><span>{actionError}</span><button type="button" onClick={() => setActionError('')} aria-label={t('monthlyCalendarView.dismissCalendarError')}>Dismiss</button></div>}
      
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-[#073D55] via-[#0a4d6b] to-[#073D55] rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-10 text-white shadow-xl relative overflow-hidden border-b-4 border-[#3AA5AF]">
        <div className="absolute right-0 top-0 w-96 h-96 bg-[#3AA5AF]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-2 md:right-6 top-0 bottom-0 opacity-25 pointer-events-none hidden sm:flex items-center justify-end pr-4 md:pr-6">
          <LeapLogoSvg className="w-36 h-36 md:w-48 md:h-48 text-[#3AA5AF]" fill="#3AA5AF" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-between items-start gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-[#3AA5AF]/20 text-[#3AA5AF] border border-[#3AA5AF]/40 rounded-full text-xs font-mono font-bold uppercase tracking-widest">
                {t('monthlyCalendarView.christianHopeCenterLeap')}
              </span>
              <span className="px-2.5 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/30 rounded-full text-[10px] font-extrabold uppercase">
                {t('monthlyCalendarView.yearSchedule', { year })}
              </span>
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-wide font-['Cinzel'] text-white flex items-center gap-3">
              <span aria-hidden="true" className="material-symbols-outlined text-3xl md:text-4xl text-[#3AA5AF]">
                calendar_month
              </span>
              <span>{t('monthlyCalendarView.monthlyCalendarInitiatives')}</span>
            </h1>
            <p className="text-sm md:text-base text-slate-200 font-light leading-relaxed">
              {t('monthlyCalendarView.exploreUpcomingEventsRegionalLeadershipWorkshops')}
            </p>

            {/* Action Buttons - Horizontally aligned on left side so logo on right is unobscured */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => setShowAddEventModal(true)}
                className="px-5 py-2.5 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">event_available</span>
                <span>{t('monthlyCalendarView.scheduleEvent')}</span>
              </button>

              <button
                onClick={() => setShowAddInitiativeModal(true)}
                className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#073D55] font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">rocket_launch</span>
                <span>{t('monthlyCalendarView.launchInitiative')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Success Alert Message */}
      {actionSuccessMsg && (
        <div className="p-4 bg-emerald-50 border-2 border-emerald-400 rounded-2xl text-emerald-900 text-xs font-bold flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="material-symbols-outlined text-xl text-emerald-600">check_circle</span>
            <span>{actionSuccessMsg}</span>
          </div>
          <button
            onClick={() => setActionSuccessMsg('')}
            className="text-emerald-700 hover:text-emerald-900 font-bold text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Bar Navigation View Switches & Search Filters */}
      <div className="bg-white border border-[#073D55]/10 rounded-2xl p-4 md:p-6 shadow-sm space-y-4">
        
        {/* Top Control Switch Row */}
        <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
          
          {/* View Mode Tabs */}
          <div className="flex items-center overflow-x-auto p-1 bg-[#F4FAFC] rounded-xl border border-[#073D55]/10 shrink-0 max-w-full">
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                viewMode === 'calendar'
                  ? 'bg-[#073D55] text-white shadow-sm'
                  : 'text-[#073D55] hover:bg-white'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">calendar_view_month</span>
              <span>{t('monthlyCalendarView.calendarView')}</span>
            </button>

            <button
              onClick={() => setViewMode('initiatives')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                viewMode === 'initiatives'
                  ? 'bg-[#073D55] text-white shadow-sm'
                  : 'text-[#073D55] hover:bg-white'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">rocket_launch</span>
              <span>{t('monthlyCalendarView.initiativesBoardLength', { length: filteredInitiatives.length })}</span>
            </button>

            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                viewMode === 'list'
                  ? 'bg-[#073D55] text-white shadow-sm'
                  : 'text-[#073D55] hover:bg-white'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">format_list_bulleted</span>
              <span>{t('monthlyCalendarView.eventsListLength', { length: filteredEvents.length })}</span>
            </button>
          </div>

          {/* Quick Search */}
          <div className="relative flex-1 max-w-md">
            <span aria-hidden="true" className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-lg">
              search
            </span>
            <input
              type="text"
              aria-label={t('monthlyCalendarView.searchEventsAndInitiatives')}
              placeholder={t('monthlyCalendarView.searchEventsInitiativesLeadersOrLocations')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF] bg-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Filter Dropdowns Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
          {/* City Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[#073D55] font-bold text-[11px] uppercase tracking-wider shrink-0 flex items-center gap-1">
              <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">place</span>
              City:
            </span>
            <select
              aria-label={t('monthlyCalendarView.filterByCity')}
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full py-1.5 px-3 border border-[#073D55]/20 rounded-lg bg-white font-medium text-xs focus:outline-none focus:border-[#3AA5AF]"
            >
              <option value="All Cities">{t('monthlyCalendarView.allCitiesOnline')}</option>
              <option value="Aleppo">Aleppo</option>
              <option value="Damascus">Damascus</option>
              <option value="Homs">Homs</option>
              <option value="Lattakia">Lattakia</option>
              <option value="Tartous">Tartous</option>
              <option value="Online">{t('monthlyCalendarView.onlineWebinar')}</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[#073D55] font-bold text-[11px] uppercase tracking-wider shrink-0 flex items-center gap-1">
              <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">category</span>
              Category:
            </span>
            <select
              aria-label={t('monthlyCalendarView.filterByCategory')}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full py-1.5 px-3 border border-[#073D55]/20 rounded-lg bg-white font-medium text-xs focus:outline-none focus:border-[#3AA5AF]"
            >
              <option value="All Categories">{t('monthlyCalendarView.allCategories')}</option>
              <option value="Initiative Launch">{t('monthlyCalendarView.initiativeLaunch')}</option>
              <option value="Training Session">{t('monthlyCalendarView.trainingSession')}</option>
              <option value="Spiritual Retreat">{t('monthlyCalendarView.spiritualRetreat')}</option>
              <option value="Community Outreach">{t('monthlyCalendarView.communityOutreach')}</option>
              <option value="Youth Seminar">{t('monthlyCalendarView.youthSeminar')}</option>
              <option value="Leadership Forum">{t('monthlyCalendarView.leadershipForum')}</option>
              <option value="Evaluation">Evaluation</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[#073D55] font-bold text-[11px] uppercase tracking-wider shrink-0 flex items-center gap-1">
              <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">timelapse</span>
              Status:
            </span>
            <select
              aria-label={t('monthlyCalendarView.filterByStatus')}
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full py-1.5 px-3 border border-[#073D55]/20 rounded-lg bg-white font-medium text-xs focus:outline-none focus:border-[#3AA5AF]"
            >
              <option value="All">{t('monthlyCalendarView.allStatuses')}</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Ongoing">Ongoing</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* VIEW 1: MONTHLY CALENDAR GRID */}
      {viewMode === 'calendar' && (
        <div className="bg-white rounded-3xl border border-[#073D55]/10 shadow-lg overflow-hidden space-y-0">
          
          {/* Calendar Month Navigation Header */}
          <div className="bg-[#073D55] text-white p-4 md:p-6 flex flex-col sm:flex-row justify-between items-center gap-4 border-b-2 border-[#3AA5AF]">
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#3AA5AF] text-[#073D55] font-black flex items-center justify-center text-xl shadow-xs">
                {month + 1}
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-extrabold font-['Cinzel'] tracking-wide text-white">
                  {monthNames[month]} {year}
                </h2>
                <p className="text-[11px] text-[#C0C0C0] uppercase tracking-widest">
                  {filteredEvents.length} {t('monthlyCalendarView.scheduledEventsAvailable')}
                </p>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center gap-2">
              <button aria-label={t('monthlyCalendarView.previousMonth')}
                onClick={handlePrevMonth}
                className="p-2 bg-[#052b3c] hover:bg-[#084a68] border border-[#3AA5AF]/30 rounded-xl text-white transition-all flex items-center justify-center"
                title={t('monthlyCalendarView.previousMonth')}
              >
                <span aria-hidden="true" className="material-symbols-outlined text-xl">chevron_left</span>
              </button>

              <button
                onClick={handleToday}
                className="px-3.5 py-1.5 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] text-xs font-black uppercase rounded-xl transition-all shadow-2xs"
              >
                Today
              </button>

              <button aria-label={t('monthlyCalendarView.nextMonth')}
                onClick={handleNextMonth}
                className="p-2 bg-[#052b3c] hover:bg-[#084a68] border border-[#3AA5AF]/30 rounded-xl text-white transition-all flex items-center justify-center"
                title={t('monthlyCalendarView.nextMonth')}
              >
                <span aria-hidden="true" className="material-symbols-outlined text-xl">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto" role="region" aria-label={t('monthlyCalendarView.calendarGridHorizontallyScrollable')} tabIndex={0}>
          {/* Weekday Labels Grid Header */}
          <div className="grid grid-cols-7 min-w-[700px] bg-[#F4FAFC] border-b border-[#073D55]/10 text-center text-xs font-black text-[#073D55] uppercase tracking-wider py-3">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 min-w-[700px] divide-x divide-y divide-[#073D55]/10 bg-slate-50 min-h-[500px]">
            {/* Empty slots before day 1 */}
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="bg-slate-100/50 min-h-[110px] p-2" />
            ))}

            {/* Days in current month */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNumber = idx + 1;
              const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;

              // Events occurring on this specific date
              const dayEvents = filteredEvents.filter((evt) => evt.date === dateString);

              const isToday =
                new Date().getDate() === dayNumber &&
                new Date().getMonth() === month &&
                new Date().getFullYear() === year;

              return (
                <div
                  key={dateString}
                  className={`min-h-[110px] p-2 transition-all group hover:bg-white ${
                    isToday ? 'bg-amber-50/70 border-2 border-amber-400' : 'bg-white'
                  }`}
                >
                  {/* Day Number Header */}
                  <div className="flex justify-between items-center mb-1">
                    <span
                      className={`text-xs font-extrabold font-mono w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday
                          ? 'bg-amber-400 text-[#073D55]'
                          : dayEvents.length > 0
                          ? 'text-[#073D55]'
                          : 'text-slate-400'
                      }`}
                    >
                      {dayNumber}
                    </span>

                    <button
                      onClick={() => {
                        setNewEvent((prev) => ({ ...prev, date: dateString }));
                        setShowAddEventModal(true);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-[10px] bg-[#3AA5AF] text-[#073D55] font-extrabold px-1.5 py-0.5 rounded transition-all"
                      title={t('monthlyCalendarView.addEventOnThisDay')}
                    >
                      + Add
                    </button>
                  </div>

                  {/* Day Events Badges */}
                  <div className="space-y-1 overflow-y-auto max-h-[85px] scrollbar-thin">
                    {dayEvents.map((evt) => (
                      <button
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className={`w-full text-left p-1.5 rounded-lg border text-[11px] leading-tight font-semibold transition-all hover:scale-[1.02] shadow-2xs block ${getCategoryBadgeClass(
                          evt.category
                        )}`}
                      >
                        <div className="font-bold truncate">{evt.title}</div>
                        <div className="text-[9px] opacity-80 flex items-center justify-between mt-0.5">
                          <span>{evt.city}</span>
                          {evt.time && <span>{evt.time.split('-')[0]}</span>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {/* VIEW 2: INITIATIVES BOARD */}
      {viewMode === 'initiatives' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-[#073D55]/10 shadow-xs">
            <div>
              <h2 className="text-xl font-extrabold text-[#073D55] font-['Cinzel'] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-amber-500 text-2xl">rocket_launch</span>
                <span>{t('monthlyCalendarView.activeLeadershipInitiatives')}</span>
              </h2>
              <p className="text-xs text-[#778C8E] mt-0.5">
                {t('monthlyCalendarView.communityProjectsAndStrategicMissionsLed')}
              </p>
            </div>

            <button
              onClick={() => setShowAddInitiativeModal(true)}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-[#073D55] font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-xs"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">add</span>
              <span>{t('monthlyCalendarView.launchNewInitiative')}</span>
            </button>
          </div>

          {filteredInitiatives.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-[#073D55]/10">
              <span aria-hidden="true" className="material-symbols-outlined text-4xl text-slate-300 mb-2">inbox</span>
              <p className="text-sm font-bold text-[#073D55]">{t('monthlyCalendarView.noInitiativesMatchYourFilters')}</p>
              <p className="text-xs text-slate-400 mt-1">{t('monthlyCalendarView.tryResettingCityFiltersOrCreate')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredInitiatives.map((init) => {
                // Find matching leader profile photo if available
                const matchingProfile = profiles.find(
                  (p) => p.id === init.leadProfileId
                );

                // Find linked events for this initiative
                const linkedEvents = events.filter((e) => e.initiativeId === init.id);

                return (
                  <div
                    key={init.id}
                    className="bg-white rounded-2xl border border-[#073D55]/10 p-6 shadow-sm hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      {/* Top City & Category Badges */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 bg-[#F4FAFC] text-[#073D55] border border-[#073D55]/20 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                          <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">place</span>
                          {init.city}
                        </span>

                        <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-[10px] font-bold uppercase">
                          {init.status}
                        </span>
                      </div>

                      {/* Initiative Title */}
                      <h3 className="text-lg font-bold text-[#073D55] font-['Cinzel'] leading-snug">
                        {init.title}
                      </h3>

                      <p className="text-xs text-[#778C8E] leading-relaxed">
                        {init.description}
                      </p>

                      {/* Progress Bar */}
                      <div className="space-y-1 pt-2">
                        <div className="flex justify-between text-[11px] font-bold text-[#073D55]">
                          <span>{t('monthlyCalendarView.initiativeProgress')}</span>
                          <span className="text-[#3AA5AF]">{init.progressPercentage}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                          <div
                            className="h-full bg-[#3AA5AF] transition-all rounded-full"
                            style={{ width: `${init.progressPercentage}%` }}
                          />
                        </div>
                      </div>

                      {/* Key Objectives */}
                      {init.keyObjectives && init.keyObjectives.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-slate-100">
                          <p className="text-[10px] font-bold text-[#073D55] uppercase tracking-wider">
                            {t('monthlyCalendarView.keyObjectives')}
                          </p>
                          <ul className="space-y-1 text-xs text-slate-700">
                            {init.keyObjectives.map((obj, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span aria-hidden="true" className="material-symbols-outlined text-xs text-emerald-600 mt-0.5">
                                  check_circle
                                </span>
                                <span>{obj}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Linked Calendar Events */}
                      {linkedEvents.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 space-y-1.5">
                          <p className="text-[10px] font-bold text-[#3AA5AF] uppercase tracking-wider flex items-center gap-1">
                            <span aria-hidden="true" className="material-symbols-outlined text-xs">calendar_month</span>
                            {t('monthlyCalendarView.scheduledEvents')}{linkedEvents.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {linkedEvents.map((e) => (
                              <button
                                key={e.id}
                                onClick={() => setSelectedEvent(e)}
                                className="px-2.5 py-1 bg-sky-50 text-sky-900 border border-sky-200 rounded-lg text-[10px] font-bold hover:bg-sky-100 transition-colors"
                              >
                                {e.title} ({e.date})
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer Leader Information */}
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <LeaderAvatar
                          photo={matchingProfile?.photo}
                          gender={matchingProfile?.gender}
                          alt={init.leadName}
                          className="w-8 h-8 rounded-full shrink-0"
                          imgClassName="w-full h-full rounded-full object-cover border border-[#3AA5AF] bg-gradient-to-br from-[#3AA5AF] to-white"
                        />
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">{t('monthlyCalendarView.initiativeLead')}</p>
                          <p className="text-xs font-bold text-[#073D55]">{init.leadName}</p>
                        </div>
                      </div>

                      {matchingProfile && onSelectProfile && (
                        <button
                          onClick={() => onSelectProfile(matchingProfile.id)}
                          className="px-2.5 py-1 text-[10px] font-bold text-[#3AA5AF] border border-[#3AA5AF]/30 rounded-lg hover:bg-[#F4FAFC] transition-colors"
                        >
                          {t('monthlyCalendarView.viewLeader')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: EVENTS LIST VIEW */}
      {viewMode === 'list' && (
        <div className="bg-white rounded-3xl border border-[#073D55]/10 p-6 shadow-lg space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-[#073D55] font-['Cinzel'] flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">format_list_bulleted</span>
              <span>{t('monthlyCalendarView.allScheduledEvents')}{filteredEvents.length})</span>
            </h2>

            <span className="text-xs text-[#778C8E] font-medium">
              {t('monthlyCalendarView.sortedByDate')}
            </span>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <span aria-hidden="true" className="material-symbols-outlined text-4xl mb-2">event_busy</span>
              <p className="text-sm font-bold text-[#073D55]">{t('monthlyCalendarView.noEventsFound')}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="py-4 hover:bg-slate-50 rounded-xl px-3 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getCategoryBadgeClass(evt.category)}`}>
                        {evt.category}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#073D55]">
                        {evt.date}
                      </span>
                      {evt.time && (
                        <span className="text-xs text-slate-500 font-medium">
                          • {evt.time}
                        </span>
                      )}
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-md">
                        {evt.city}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#073D55] hover:text-[#3AA5AF] cursor-pointer transition-colors" onClick={() => setSelectedEvent(evt)}>
                      {evt.title}
                    </h3>

                    <p className="text-xs text-[#778C8E] line-clamp-2">
                      {evt.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">pin_drop</span>
                        {evt.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">person</span>
                        {evt.organizerName}
                      </span>
                      {evt.rsvps && (
                        <span className="flex items-center gap-1 text-emerald-700 font-bold">
                          <span aria-hidden="true" className="material-symbols-outlined text-xs">group</span>
                          {evt.rsvps.length} Attending
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end">
                    <button
                      onClick={() => handleToggleRsvp(evt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        evt.rsvps?.includes(currentUserId)
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                      }`}
                    >
                      {evt.rsvps?.includes(currentUserId)
                        ? '✓ Attending'
                        : 'RSVP'}
                    </button>

                    <button
                      onClick={() => setSelectedEvent(evt)}
                      className="px-3.5 py-1.5 bg-[#073D55] text-white hover:bg-[#0a4d6b] rounded-lg text-xs font-bold transition-all"
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: EVENT DETAILS DIALOG */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-label={selectedEvent.title} className="bg-white rounded-3xl max-w-xl w-full p-4 sm:p-6 md:p-8 space-y-6 shadow-2xl relative border-2 border-[#3AA5AF] animate-fade-in max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setSelectedEvent(null)}
              aria-label={t('monthlyCalendarView.close')}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-2xl">close</span>
            </button>

            {/* Category & Status */}
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getCategoryBadgeClass(selectedEvent.category)}`}>
                {selectedEvent.category}
              </span>
              <span className="px-2.5 py-0.5 bg-[#073D55] text-[#3AA5AF] rounded-full text-[10px] font-mono font-bold uppercase">
                {selectedEvent.status}
              </span>
            </div>

            {/* Title */}
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-[#073D55] font-['Cinzel']">
                {selectedEvent.title}
              </h2>
              {selectedEvent.initiativeTitle && (
                <p className="text-xs text-[#3AA5AF] font-bold mt-1 flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">rocket_launch</span>
                  {t('monthlyCalendarView.partOfInitiative')} {selectedEvent.initiativeTitle}
                </p>
              )}
            </div>

            {/* Event Details Grid */}
            <div className="bg-[#F4FAFC] p-4 rounded-2xl border border-[#073D55]/10 space-y-2.5 text-xs text-[#073D55]">
              <div className="flex items-center gap-2 font-semibold">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">calendar_today</span>
                <span>Date & Time: {selectedEvent.date} ({selectedEvent.time || 'All Day'}) — {selectedEvent.timeZone || PROGRAM_TIME_ZONE}</span>
              </div>

              <div className="flex items-center gap-2 font-semibold">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">place</span>
                <span>Location: {selectedEvent.location} ({selectedEvent.city})</span>
              </div>

              <div className="flex items-center gap-2 font-semibold">
                <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">person</span>
                <span>Organizer / Leader: {selectedEvent.organizerName}</span>
              </div>

              {selectedEvent.targetAudience && (
                <div className="flex items-start gap-2 font-medium text-slate-600">
                  <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF] mt-0.5">groups</span>
                  <span>{t('monthlyCalendarView.targetAudience')} {selectedEvent.targetAudience}</span>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-[#073D55] uppercase tracking-wider">
                {t('monthlyCalendarView.eventOverviewObjectives')}
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                {selectedEvent.description}
              </p>
            </div>

            {/* Attendees / RSVPs */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs font-bold text-[#073D55]">
                <span>{t('monthlyCalendarView.registeredAttendees')}{selectedEvent.rsvps?.length || 0})</span>
                <span className="text-emerald-600">
                  {selectedEvent.rsvps?.includes(currentUserId)
                    ? '✓ You are registered'
                    : 'Open for registration'}
                </span>
              </div>

              {selectedEvent.rsvps && selectedEvent.rsvps.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedEvent.rsvps.map((name, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-[10px] font-bold"
                    >
                      {rsvpNames[name] || profiles.find(profile=>profile.id===name)?.fullName || (t('monthlyCalendarView.participant'))}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleDownloadIcs(selectedEvent)}
                className="w-full sm:w-auto px-4 py-2 border border-[#073D55]/20 hover:bg-slate-50 text-[#073D55] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-sm">download</span>
                <span>{t('monthlyCalendarView.exportCalendarIcs')}</span>
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleToggleRsvp(selectedEvent.id)}
                  className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-xs flex items-center justify-center gap-1.5 ${
                    selectedEvent.rsvps?.includes(currentUserId)
                      ? 'bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">how_to_reg</span>
                  <span>
                    {selectedEvent.rsvps?.includes(currentUserId)
                      ? 'Cancel RSVP'
                      : 'RSVP / Attend Event'}
                  </span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MODAL 2: SCHEDULE NEW EVENT */}
      {showAddEventModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-label={t('monthlyCalendarView.scheduleEvent2')} className="bg-white rounded-3xl max-w-xl w-full p-4 sm:p-6 md:p-8 space-y-6 shadow-2xl relative border-2 border-[#3AA5AF] animate-fade-in max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setShowAddEventModal(false)}
              aria-label={t('monthlyCalendarView.close')}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-2xl">close</span>
            </button>

            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-[#3AA5AF] text-[#073D55] flex items-center justify-center font-bold">
                <span aria-hidden="true" className="material-symbols-outlined text-xl">event</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#073D55] font-['Cinzel']">{t('monthlyCalendarView.scheduleNewEvent')}</h2>
                <p className="text-xs text-[#778C8E]">{t('monthlyCalendarView.addAnEventOrWorkshopTo')}</p>
              </div>
            </div>

            <form onSubmit={handleAddEventSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  {t('monthlyCalendarView.eventTitle')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('monthlyCalendarView.eGDamascusServantLeadershipSeminar')}
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                    className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    {t('monthlyCalendarView.timeDurationAsiaDamascusBlankFor')}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 10:00 AM - 01:00 PM"
                    value={newEvent.time}
                    onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })}
                    className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    Category
                  </label>
                  <select
                    value={newEvent.category}
                    onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value as any })}
                    className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                  >
                    <option value="Training Session">{t('monthlyCalendarView.trainingSession')}</option>
                    <option value="Initiative Launch">{t('monthlyCalendarView.initiativeLaunch')}</option>
                    <option value="Spiritual Retreat">{t('monthlyCalendarView.spiritualRetreat')}</option>
                    <option value="Community Outreach">{t('monthlyCalendarView.communityOutreach')}</option>
                    <option value="Youth Seminar">{t('monthlyCalendarView.youthSeminar')}</option>
                    <option value="Leadership Forum">{t('monthlyCalendarView.leadershipForum')}</option>
                    <option value="Evaluation">Evaluation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    City / Venue
                  </label>
                  <select
                    value={newEvent.city}
                    onChange={(e) => setNewEvent({ ...newEvent, city: e.target.value as any })}
                    className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                  >
                    <option value="Aleppo">Aleppo</option>
                    <option value="Damascus">Damascus</option>
                    <option value="Homs">Homs</option>
                    <option value="Lattakia">Lattakia</option>
                    <option value="Tartous">Tartous</option>
                    <option value="Online">{t('monthlyCalendarView.onlineWebinar')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  {t('monthlyCalendarView.specificLocationHallAddress')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('monthlyCalendarView.eGSaintGeorgeParishHall')}
                  value={newEvent.location}
                  onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  {t('monthlyCalendarView.organizerLeadPersonName')}
                </label>
                <input
                  type="text"
                  value={activeProfile?.fullName || ''}
                  readOnly
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  {t('monthlyCalendarView.eventDescriptionGoals')}
                </label>
                <textarea
                  rows={3}
                  placeholder={t('monthlyCalendarView.describeThePurposeScheduleAndGoals')}
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(false)}
                  className="px-4 py-2 border border-[#073D55]/20 text-[#073D55] rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#3AA5AF] text-[#073D55] font-extrabold rounded-xl shadow-xs"
                >
                  {t('monthlyCalendarView.saveEvent')}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL 3: LAUNCH NEW INITIATIVE */}
      {showAddInitiativeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-label={t('monthlyCalendarView.launchInitiative2')} className="bg-white rounded-3xl max-w-xl w-full p-4 sm:p-6 md:p-8 space-y-6 shadow-2xl relative border-2 border-amber-400 animate-fade-in max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setShowAddInitiativeModal(false)}
              aria-label={t('monthlyCalendarView.close')}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-2xl">close</span>
            </button>

            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-[#073D55] flex items-center justify-center font-bold">
                <span aria-hidden="true" className="material-symbols-outlined text-xl">rocket_launch</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#073D55] font-['Cinzel']">{t('monthlyCalendarView.launchNewInitiative')}</h2>
                <p className="text-xs text-[#778C8E]">{t('monthlyCalendarView.registerACommunityOrLeadershipInitiative')}</p>
              </div>
            </div>

            <form onSubmit={handleAddInitiativeSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block font-bold text-[#073D55]">{t('monthlyCalendarView.startDate')}
                  <input name="startDate" type="date" required value={newInitiative.startDate} onChange={e => setNewInitiative({...newInitiative,startDate:e.target.value})} className="mt-1 w-full p-2.5 border rounded-xl" />
                </label>
                <label className="block font-bold text-[#073D55]">{t('monthlyCalendarView.targetCompletionDate')}
                  <input name="targetCompletionDate" type="date" required min={newInitiative.startDate} value={newInitiative.targetCompletionDate} onChange={e => setNewInitiative({...newInitiative,targetCompletionDate:e.target.value})} className="mt-1 w-full p-2.5 border rounded-xl" />
                </label>
                <label className="block font-bold text-[#073D55]">Progress (%)
                  <input name="progressPercentage" type="number" required min="0" max="100" step="1" value={newInitiative.progressPercentage} onChange={e => setNewInitiative({...newInitiative,progressPercentage:e.target.valueAsNumber})} className="mt-1 w-full p-2.5 border rounded-xl" />
                </label>
              </div>
              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  {t('monthlyCalendarView.initiativeTitle')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('monthlyCalendarView.eGAleppoYouthHopeOutreach')}
                  value={newInitiative.title}
                  onChange={(e) => setNewInitiative({ ...newInitiative, title: e.target.value })}
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    {t('monthlyCalendarView.cityTargetLocation')}
                  </label>
                  <select
                    value={newInitiative.city}
                    onChange={(e) => setNewInitiative({ ...newInitiative, city: e.target.value as any })}
                    className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-amber-400"
                  >
                    <option value="Aleppo">Aleppo</option>
                    <option value="Damascus">Damascus</option>
                    <option value="Homs">Homs</option>
                    <option value="Lattakia">Lattakia</option>
                    <option value="Tartous">Tartous</option>
                    <option value="All Cities">{t('monthlyCalendarView.allCitiesSyriaNational')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    {t('monthlyCalendarView.initiativeLeadName')}
                  </label>
                  <input
                    type="text"
                    value={activeProfile?.fullName || ''}
                    readOnly
                    className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  {t('monthlyCalendarView.initiativeSummaryVision')}
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder={t('monthlyCalendarView.explainTheVisionTargetGroupAnd')}
                  value={newInitiative.description}
                  onChange={(e) => setNewInitiative({ ...newInitiative, description: e.target.value })}
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddInitiativeModal(false)}
                  className="px-4 py-2 border border-[#073D55]/20 text-[#073D55] rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-amber-400 text-[#073D55] font-extrabold rounded-xl shadow-xs"
                >
                  {t('monthlyCalendarView.launchInitiative')}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};

