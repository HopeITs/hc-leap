import React, { useState, useEffect } from 'react';
import { LeaderProfile, CalendarEvent, InitiativeItem, CityOption, UserRole } from '../types';
import { LeapLogoSvg } from './LeapLogoSvg';
import { LeaderAvatar } from './GhostAvatar';
import { useLanguage } from '../context/LanguageContext';
import { CALENDAR_STORAGE_KEY, INITIATIVES_STORAGE_KEY, INITIAL_EVENTS } from '../data/initialCalendar';
import { createCalendarFile, eventDateLines, localDateValue, progressValue, PROGRAM_TIME_ZONE } from '../utils/calendar';

interface MonthlyCalendarViewProps {
  profiles: LeaderProfile[];
  activeProfile: LeaderProfile | null;
  isAdmin: boolean;
  userRole?: UserRole;
  onSelectProfile?: (id: string) => void;
  onNavigateLobby?: () => void;
}

// Seed Initial Initiatives
const INITIAL_INITIATIVES: InitiativeItem[] = [
  {
    id: 'init-1',
    title: 'Aleppo Youth Hope Leadership Initiative',
    description: 'Empowering young leaders in Aleppo through structured mentorship, community service projects, and conflict-resolution training.',
    city: 'Aleppo',
    leadName: 'HCCT (Aleppo)',
    leadProfileId: 'lead-owner-hcct',
    category: 'Youth Empowerment & Community Support',
    startDate: '2026-06-01',
    targetCompletionDate: '2026-11-30',
    status: 'Active',
    progressPercentage: 85,
    keyObjectives: [
      'Train 40 youth group leaders in Aleppo',
      'Execute 3 community service field projects',
      'Establish a monthly peer mentorship network',
    ],
    upcomingMilestones: [
      { title: 'Regional Youth Summit', date: '2026-08-12', completed: false },
      { title: 'Community Outreach Campaign', date: '2026-09-20', completed: false },
      { title: 'Final Program Impact Report', date: '2026-11-15', completed: false },
    ],
  },
  {
    id: 'init-2',
    title: 'Syria Leadership Capacity Building Series',
    description: 'A nationwide series of virtual and hybrid workshops focusing on DISC assessment, strategic SMART goals, and administrative tools.',
    city: 'Aleppo',
    leadName: 'HCCT (Aleppo)',
    leadProfileId: 'lead-owner-hcct',
    category: 'Leadership Education',
    startDate: '2026-05-15',
    targetCompletionDate: '2026-12-15',
    status: 'Active',
    progressPercentage: 80,
    keyObjectives: [
      'Conduct 6 interactive online workshops',
      'Distribute individual Crystal & DISC evaluation reports',
      'Publish online training resource modules',
    ],
    upcomingMilestones: [
      { title: 'DISC Personality & Team Workshop', date: '2026-08-18', completed: false },
      { title: 'SMART Goal Evaluation Forum', date: '2026-09-15', completed: false },
    ],
  },
  {
    id: 'init-3',
    title: 'Damascus Spiritual Growth & SHAPE Journey',
    description: 'A dedicated spiritual formation program guiding church leaders through SHAPE spiritual gifts discovery, prayer retreats, and Christian leader case studies.',
    city: 'Damascus',
    leadName: 'Father Boutros Sarkis',
    category: 'Spiritual Formation',
    startDate: '2026-07-01',
    targetCompletionDate: '2026-10-31',
    status: 'Active',
    progressPercentage: 50,
    keyObjectives: [
      'Guide 30 leaders through SHAPE spiritual gifts inventory',
      'Host 2 quiet day spiritual retreats in Saydnaya',
      'Create personalized spiritual growth maps for each participant',
    ],
    upcomingMilestones: [
      { title: 'Saydnaya Quiet Day Retreat', date: '2026-08-22', completed: false },
      { title: 'Spiritual Growth Map Submissions', date: '2026-10-05', completed: false },
    ],
  },
  {
    id: 'init-4',
    title: 'Homs Relief & Dignity Outreach',
    description: 'Direct humanitarian and pastoral care outreach providing essential food packages, warm winter clothing, and medical vouchers to elderly and vulnerable residents in Homs.',
    city: 'Homs',
    leadName: 'HCCT (Aleppo)',
    leadProfileId: 'lead-owner-hcct',
    category: 'Humanitarian & Pastoral Service',
    startDate: '2026-04-10',
    targetCompletionDate: '2026-12-31',
    status: 'Active',
    progressPercentage: 70,
    keyObjectives: [
      'Serve 150 vulnerable families in Homs',
      'Mobilize 25 young Christian volunteers',
      'Partner with local parish medical centers',
    ],
    upcomingMilestones: [
      { title: 'August Relief Package Distribution', date: '2026-08-28', completed: false },
      { title: 'Autumn Winter Preparation Drive', date: '2026-10-20', completed: false },
    ],
  },
];

export const MonthlyCalendarView: React.FC<MonthlyCalendarViewProps> = ({
  profiles,
  activeProfile,
  isAdmin,
  userRole,
  onSelectProfile,
  onNavigateLobby,
}) => {
  const { language, t } = useLanguage();
  const isAr = language === 'ar';

  // Calendar state
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [viewMode, setViewMode] = useState<'calendar' | 'initiatives' | 'list'>('calendar');

  // Loaded Events & Initiatives
  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem(CALENDAR_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to parse saved calendar events', e);
    }
    return INITIAL_EVENTS;
  });

  const [initiatives, setInitiatives] = useState<InitiativeItem[]>(() => {
    try {
      const saved = localStorage.getItem(INITIATIVES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to parse saved initiatives', e);
    }
    return INITIAL_INITIATIVES;
  });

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

  // Save to localStorage whenever events or initiatives update
  useEffect(() => {
    try {
      localStorage.setItem(CALENDAR_STORAGE_KEY, JSON.stringify(events));
    } catch (e) {
      console.error('Failed to save events', e);
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(INITIATIVES_STORAGE_KEY, JSON.stringify(initiatives));
    } catch (e) {
      console.error('Failed to save initiatives', e);
    }
  }, [initiatives]);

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
  const handleToggleRsvp = (eventId: string) => {
    const userDisplayName = activeProfile ? activeProfile.fullName : 'Guest Leader';
    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id === eventId) {
          const rsvps = evt.rsvps || [];
          const hasRsvp = rsvps.includes(userDisplayName);
          const updatedRsvps = hasRsvp
            ? rsvps.filter((n) => n !== userDisplayName)
            : [...rsvps, userDisplayName];
          
          const updatedEvt = { ...evt, rsvps: updatedRsvps };
          if (selectedEvent && selectedEvent.id === eventId) {
            setSelectedEvent(updatedEvt);
          }
          return updatedEvt;
        }
        return evt;
      })
    );
    setActionSuccessMsg('Your RSVP status has been updated successfully!');
    setTimeout(() => setActionSuccessMsg(''), 3500);
  };

  // Add Event submit
  const handleAddEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title || !newEvent.date || !newEvent.location) return;
    try {
      eventDateLines({ date: newEvent.date, time: newEvent.time, timeZone: PROGRAM_TIME_ZONE });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Invalid event time.');
      return;
    }

    const created: CalendarEvent = {
      id: `evt-custom-${Date.now()}`,
      title: newEvent.title || 'Untitled Event',
      description: newEvent.description || '',
      date: newEvent.date,
      time: newEvent.time || undefined,
      timeZone: PROGRAM_TIME_ZONE,
      category: (newEvent.category as any) || 'Training Session',
      city: (newEvent.city as any) || 'Aleppo',
      location: newEvent.location || 'Christian Hope Center',
      organizerName: newEvent.organizerName || (activeProfile ? activeProfile.fullName : 'Admin'),
      organizerProfileId: activeProfile?.id,
      initiativeId: newEvent.initiativeId,
      initiativeTitle: newEvent.initiativeTitle,
      status: (newEvent.status as any) || 'Upcoming',
      targetAudience: newEvent.targetAudience || '',
      rsvps: [activeProfile ? activeProfile.fullName : 'Admin'],
    };

    setEvents((prev) => [created, ...prev]);
    setShowAddEventModal(false);
    setActionSuccessMsg(`Event "${created.title}" scheduled successfully for ${created.date}!`);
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
  const handleAddInitiativeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInitiative.title || !newInitiative.description) return;
    let progress: number;
    try {
      progress = progressValue(newInitiative.progressPercentage);
      eventDateLines({ date: newInitiative.startDate || '' });
      eventDateLines({ date: newInitiative.targetCompletionDate || '' });
      if (newInitiative.targetCompletionDate! < newInitiative.startDate!) throw new Error('Target completion cannot be before the start date.');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Invalid initiative dates or progress.');
      return;
    }

    const created: InitiativeItem = {
      id: `init-custom-${Date.now()}`,
      title: newInitiative.title || 'New Initiative',
      description: newInitiative.description || '',
      city: (newInitiative.city as any) || 'Aleppo',
      leadName: newInitiative.leadName || (activeProfile ? activeProfile.fullName : 'Leader'),
      leadProfileId: activeProfile?.id,
      category: newInitiative.category || 'Youth Leadership',
      startDate: newInitiative.startDate!,
      targetCompletionDate: newInitiative.targetCompletionDate!,
      status: (newInitiative.status as any) || 'Active',
      progressPercentage: progress,
      keyObjectives: (newInitiative.keyObjectives || []).filter((o) => o.trim() !== ''),
      upcomingMilestones: [],
    };

    setInitiatives((prev) => [created, ...prev]);
    setShowAddInitiativeModal(false);
    setActionSuccessMsg(`Initiative "${created.title}" launched successfully!`);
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
    <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-8 space-y-8 font-['Be_Vietnam_Pro']">
      {actionError && <div role="alert" className="fixed bottom-4 left-4 right-4 z-[60] rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 shadow-lg flex items-center justify-between gap-3"><span>{actionError}</span><button type="button" onClick={() => setActionError('')} aria-label="Dismiss calendar error">Dismiss</button></div>}
      
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-[#073D55] via-[#0a4d6b] to-[#073D55] rounded-3xl p-6 md:p-10 text-white shadow-xl relative overflow-hidden border-b-4 border-[#3AA5AF]">
        <div className="absolute right-0 top-0 w-96 h-96 bg-[#3AA5AF]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-2 md:right-6 top-0 bottom-0 opacity-25 pointer-events-none hidden sm:flex items-center justify-end pr-4 md:pr-6">
          <LeapLogoSvg className="w-36 h-36 md:w-48 md:h-48 text-[#3AA5AF]" fill="#3AA5AF" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-between items-start gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-[#3AA5AF]/20 text-[#3AA5AF] border border-[#3AA5AF]/40 rounded-full text-xs font-mono font-bold uppercase tracking-widest">
                {isAr ? 'مركز رجاء المسيحي - LEAP' : 'Christian Hope Center LEAP'}
              </span>
              <span className="px-2.5 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/30 rounded-full text-[10px] font-extrabold uppercase">
                {isAr ? `جدول ${year}` : `${year} Schedule`}
              </span>
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-wide font-['Cinzel'] text-white flex items-center gap-3">
              <span className="material-symbols-outlined text-3xl md:text-4xl text-[#3AA5AF]">
                calendar_month
              </span>
              <span>{isAr ? 'التقويم الشهري والمبادرات' : 'Monthly Calendar & Initiatives'}</span>
            </h1>
            <p className="text-sm md:text-base text-slate-200 font-light leading-relaxed">
              {isAr
                ? 'استكشف الفعاليات القادمة، وورش العمل القيادية الإقليمية، والخلوات الروحية، ومبادرات الأثر المجتمعي في مختلف المحافظات السورية.'
                : 'Explore upcoming events, regional leadership workshops, spiritual retreats, and major community impact initiatives across Syrian cities.'}
            </p>

            {/* Action Buttons - Horizontally aligned on left side so logo on right is unobscured */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => setShowAddEventModal(true)}
                className="px-5 py-2.5 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-base">event_available</span>
                <span>{isAr ? 'جدولة فعالية' : 'Schedule Event'}</span>
              </button>

              <button
                onClick={() => setShowAddInitiativeModal(true)}
                className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#073D55] font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-base">rocket_launch</span>
                <span>{isAr ? 'إطلاق مبادرة' : 'Launch Initiative'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Success Alert Message */}
      {actionSuccessMsg && (
        <div className="p-4 bg-emerald-50 border-2 border-emerald-400 rounded-2xl text-emerald-900 text-xs font-bold flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-xl text-emerald-600">check_circle</span>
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
          <div className="flex items-center p-1 bg-[#F4FAFC] rounded-xl border border-[#073D55]/10 shrink-0">
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                viewMode === 'calendar'
                  ? 'bg-[#073D55] text-white shadow-sm'
                  : 'text-[#073D55] hover:bg-white'
              }`}
            >
              <span className="material-symbols-outlined text-base">calendar_view_month</span>
              <span>{isAr ? 'عرض التقويم' : 'Calendar View'}</span>
            </button>

            <button
              onClick={() => setViewMode('initiatives')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                viewMode === 'initiatives'
                  ? 'bg-[#073D55] text-white shadow-sm'
                  : 'text-[#073D55] hover:bg-white'
              }`}
            >
              <span className="material-symbols-outlined text-base">rocket_launch</span>
              <span>{isAr ? `لوحة المبادرات (${filteredInitiatives.length})` : `Initiatives Board (${filteredInitiatives.length})`}</span>
            </button>

            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                viewMode === 'list'
                  ? 'bg-[#073D55] text-white shadow-sm'
                  : 'text-[#073D55] hover:bg-white'
              }`}
            >
              <span className="material-symbols-outlined text-base">format_list_bulleted</span>
              <span>{isAr ? `قائمة الفعاليات (${filteredEvents.length})` : `Events List (${filteredEvents.length})`}</span>
            </button>
          </div>

          {/* Quick Search */}
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-lg">
              search
            </span>
            <input
              type="text"
              placeholder={isAr ? 'البحث عن الفعاليات، المبادرات، القادة، أو المدن...' : 'Search events, initiatives, leaders, or locations...'}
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
              <span className="material-symbols-outlined text-sm text-[#3AA5AF]">location_on</span>
              City:
            </span>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full py-1.5 px-3 border border-[#073D55]/20 rounded-lg bg-white font-medium text-xs focus:outline-none focus:border-[#3AA5AF]"
            >
              <option value="All Cities">All Cities & Online</option>
              <option value="Aleppo">Aleppo</option>
              <option value="Damascus">Damascus</option>
              <option value="Homs">Homs</option>
              <option value="Lattakia">Lattakia</option>
              <option value="Tartous">Tartous</option>
              <option value="Online">Online Webinar</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[#073D55] font-bold text-[11px] uppercase tracking-wider shrink-0 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm text-[#3AA5AF]">category</span>
              Category:
            </span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full py-1.5 px-3 border border-[#073D55]/20 rounded-lg bg-white font-medium text-xs focus:outline-none focus:border-[#3AA5AF]"
            >
              <option value="All Categories">All Categories</option>
              <option value="Initiative Launch">Initiative Launch</option>
              <option value="Training Session">Training Session</option>
              <option value="Spiritual Retreat">Spiritual Retreat</option>
              <option value="Community Outreach">Community Outreach</option>
              <option value="Youth Seminar">Youth Seminar</option>
              <option value="Leadership Forum">Leadership Forum</option>
              <option value="Evaluation">Evaluation</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[#073D55] font-bold text-[11px] uppercase tracking-wider shrink-0 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm text-[#3AA5AF]">timelapse</span>
              Status:
            </span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full py-1.5 px-3 border border-[#073D55]/20 rounded-lg bg-white font-medium text-xs focus:outline-none focus:border-[#3AA5AF]"
            >
              <option value="All">All Statuses</option>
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
                  {filteredEvents.length} Scheduled Events Available
                </p>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevMonth}
                className="p-2 bg-[#052b3c] hover:bg-[#084a68] border border-[#3AA5AF]/30 rounded-xl text-white transition-all flex items-center justify-center"
                title="Previous Month"
              >
                <span className="material-symbols-outlined text-xl">chevron_left</span>
              </button>

              <button
                onClick={handleToday}
                className="px-3.5 py-1.5 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] text-xs font-black uppercase rounded-xl transition-all shadow-2xs"
              >
                Today
              </button>

              <button
                onClick={handleNextMonth}
                className="p-2 bg-[#052b3c] hover:bg-[#084a68] border border-[#3AA5AF]/30 rounded-xl text-white transition-all flex items-center justify-center"
                title="Next Month"
              >
                <span className="material-symbols-outlined text-xl">chevron_right</span>
              </button>
            </div>
          </div>

          {/* Weekday Labels Grid Header */}
          <div className="grid grid-cols-7 bg-[#F4FAFC] border-b border-[#073D55]/10 text-center text-xs font-black text-[#073D55] uppercase tracking-wider py-3">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 divide-x divide-y divide-[#073D55]/10 bg-slate-50 min-h-[500px]">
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
                      title="Add Event on this Day"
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
      )}

      {/* VIEW 2: INITIATIVES BOARD */}
      {viewMode === 'initiatives' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-[#073D55]/10 shadow-xs">
            <div>
              <h2 className="text-xl font-extrabold text-[#073D55] font-['Cinzel'] flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-500 text-2xl">rocket_launch</span>
                <span>Active Leadership Initiatives</span>
              </h2>
              <p className="text-xs text-[#778C8E] mt-0.5">
                Community projects and strategic missions led by Christian Hope Center LEAP program members.
              </p>
            </div>

            <button
              onClick={() => setShowAddInitiativeModal(true)}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-[#073D55] font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-xs"
            >
              <span className="material-symbols-outlined text-base">add</span>
              <span>Launch New Initiative</span>
            </button>
          </div>

          {filteredInitiatives.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-[#073D55]/10">
              <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">inbox</span>
              <p className="text-sm font-bold text-[#073D55]">No initiatives match your filters</p>
              <p className="text-xs text-slate-400 mt-1">Try resetting city filters or create a new initiative.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredInitiatives.map((init) => {
                // Find matching leader profile photo if available
                const matchingProfile = profiles.find(
                  (p) => p.fullName.toLowerCase() === init.leadName.toLowerCase() || p.id === init.leadProfileId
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
                          <span className="material-symbols-outlined text-xs text-[#3AA5AF]">location_on</span>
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
                          <span>Initiative Progress</span>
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
                            Key Objectives
                          </p>
                          <ul className="space-y-1 text-xs text-slate-700">
                            {init.keyObjectives.map((obj, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="material-symbols-outlined text-xs text-emerald-600 mt-0.5">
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
                            <span className="material-symbols-outlined text-xs">calendar_month</span>
                            Scheduled Events ({linkedEvents.length})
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
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Initiative Lead</p>
                          <p className="text-xs font-bold text-[#073D55]">{init.leadName}</p>
                        </div>
                      </div>

                      {matchingProfile && onSelectProfile && (
                        <button
                          onClick={() => onSelectProfile(matchingProfile.id)}
                          className="px-2.5 py-1 text-[10px] font-bold text-[#3AA5AF] border border-[#3AA5AF]/30 rounded-lg hover:bg-[#F4FAFC] transition-colors"
                        >
                          View Leader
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
              <span className="material-symbols-outlined text-[#3AA5AF]">format_list_bulleted</span>
              <span>All Scheduled Events ({filteredEvents.length})</span>
            </h2>

            <span className="text-xs text-[#778C8E] font-medium">
              Sorted by date
            </span>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <span className="material-symbols-outlined text-4xl mb-2">event_busy</span>
              <p className="text-sm font-bold text-[#073D55]">No events found</p>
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
                        <span className="material-symbols-outlined text-xs text-[#3AA5AF]">pin_drop</span>
                        {evt.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs text-[#3AA5AF]">person</span>
                        {evt.organizerName}
                      </span>
                      {evt.rsvps && (
                        <span className="flex items-center gap-1 text-emerald-700 font-bold">
                          <span className="material-symbols-outlined text-xs">group</span>
                          {evt.rsvps.length} Attending
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end">
                    <button
                      onClick={() => handleToggleRsvp(evt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        evt.rsvps?.includes(activeProfile ? activeProfile.fullName : 'Guest Leader')
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                      }`}
                    >
                      {evt.rsvps?.includes(activeProfile ? activeProfile.fullName : 'Guest Leader')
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
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative border-2 border-[#3AA5AF] animate-fade-in max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setSelectedEvent(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <span className="material-symbols-outlined text-2xl">close</span>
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
                  <span className="material-symbols-outlined text-sm">rocket_launch</span>
                  Part of Initiative: {selectedEvent.initiativeTitle}
                </p>
              )}
            </div>

            {/* Event Details Grid */}
            <div className="bg-[#F4FAFC] p-4 rounded-2xl border border-[#073D55]/10 space-y-2.5 text-xs text-[#073D55]">
              <div className="flex items-center gap-2 font-semibold">
                <span className="material-symbols-outlined text-base text-[#3AA5AF]">calendar_today</span>
                <span>Date & Time: {selectedEvent.date} ({selectedEvent.time || 'All Day'}) — {selectedEvent.timeZone || PROGRAM_TIME_ZONE}</span>
              </div>

              <div className="flex items-center gap-2 font-semibold">
                <span className="material-symbols-outlined text-base text-[#3AA5AF]">location_on</span>
                <span>Location: {selectedEvent.location} ({selectedEvent.city})</span>
              </div>

              <div className="flex items-center gap-2 font-semibold">
                <span className="material-symbols-outlined text-base text-[#3AA5AF]">person</span>
                <span>Organizer / Leader: {selectedEvent.organizerName}</span>
              </div>

              {selectedEvent.targetAudience && (
                <div className="flex items-start gap-2 font-medium text-slate-600">
                  <span className="material-symbols-outlined text-base text-[#3AA5AF] mt-0.5">groups</span>
                  <span>Target Audience: {selectedEvent.targetAudience}</span>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-[#073D55] uppercase tracking-wider">
                Event Overview & Objectives
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                {selectedEvent.description}
              </p>
            </div>

            {/* Attendees / RSVPs */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs font-bold text-[#073D55]">
                <span>Registered Attendees ({selectedEvent.rsvps?.length || 0})</span>
                <span className="text-emerald-600">
                  {selectedEvent.rsvps?.includes(activeProfile ? activeProfile.fullName : 'Guest Leader')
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
                      {name}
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
                <span className="material-symbols-outlined text-sm">download</span>
                <span>Export Calendar (.ics)</span>
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleToggleRsvp(selectedEvent.id)}
                  className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-xs flex items-center justify-center gap-1.5 ${
                    selectedEvent.rsvps?.includes(activeProfile ? activeProfile.fullName : 'Guest Leader')
                      ? 'bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">how_to_reg</span>
                  <span>
                    {selectedEvent.rsvps?.includes(activeProfile ? activeProfile.fullName : 'Guest Leader')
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
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative border-2 border-[#3AA5AF] animate-fade-in max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setShowAddEventModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <span className="material-symbols-outlined text-2xl">close</span>
            </button>

            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-[#3AA5AF] text-[#073D55] flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-xl">event</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#073D55] font-['Cinzel']">Schedule New Event</h2>
                <p className="text-xs text-[#778C8E]">Add an event or workshop to the LEAP Monthly Calendar</p>
              </div>
            </div>

            <form onSubmit={handleAddEventSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Damascus Servant Leadership Seminar"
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
                    Time / Duration (Asia/Damascus; blank for all day)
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
                    <option value="Training Session">Training Session</option>
                    <option value="Initiative Launch">Initiative Launch</option>
                    <option value="Spiritual Retreat">Spiritual Retreat</option>
                    <option value="Community Outreach">Community Outreach</option>
                    <option value="Youth Seminar">Youth Seminar</option>
                    <option value="Leadership Forum">Leadership Forum</option>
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
                    <option value="Online">Online Webinar</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  Specific Location / Hall Address *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Saint George Parish Hall, Aleppo"
                  value={newEvent.location}
                  onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  Organizer / Lead Person Name
                </label>
                <input
                  type="text"
                  value={newEvent.organizerName}
                  onChange={(e) => setNewEvent({ ...newEvent, organizerName: e.target.value })}
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  Event Description & Goals
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the purpose, schedule, and goals of this event..."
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
                  Save Event
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL 3: LAUNCH NEW INITIATIVE */}
      {showAddInitiativeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative border-2 border-amber-400 animate-fade-in max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setShowAddInitiativeModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <span className="material-symbols-outlined text-2xl">close</span>
            </button>

            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-[#073D55] flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-xl">rocket_launch</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#073D55] font-['Cinzel']">Launch New Initiative</h2>
                <p className="text-xs text-[#778C8E]">Register a community or leadership initiative</p>
              </div>
            </div>

            <form onSubmit={handleAddInitiativeSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block font-bold text-[#073D55]">Start date
                  <input type="date" required value={newInitiative.startDate} onChange={e => setNewInitiative({...newInitiative,startDate:e.target.value})} className="mt-1 w-full p-2.5 border rounded-xl" />
                </label>
                <label className="block font-bold text-[#073D55]">Target completion date
                  <input type="date" required min={newInitiative.startDate} value={newInitiative.targetCompletionDate} onChange={e => setNewInitiative({...newInitiative,targetCompletionDate:e.target.value})} className="mt-1 w-full p-2.5 border rounded-xl" />
                </label>
                <label className="block font-bold text-[#073D55]">Progress (%)
                  <input type="number" required min="0" max="100" step="1" value={newInitiative.progressPercentage} onChange={e => setNewInitiative({...newInitiative,progressPercentage:e.target.valueAsNumber})} className="mt-1 w-full p-2.5 border rounded-xl" />
                </label>
              </div>
              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  Initiative Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aleppo Youth Hope Outreach"
                  value={newInitiative.title}
                  onChange={(e) => setNewInitiative({ ...newInitiative, title: e.target.value })}
                  className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    City / Target Location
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
                    <option value="All Cities">All Cities / Syria National</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    Initiative Lead Name
                  </label>
                  <input
                    type="text"
                    value={newInitiative.leadName}
                    onChange={(e) => setNewInitiative({ ...newInitiative, leadName: e.target.value })}
                    className="w-full p-2.5 border border-[#073D55]/20 rounded-xl focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#073D55] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  Initiative Summary & Vision *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Explain the vision, target group, and expected social/spiritual impact..."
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
                  Launch Initiative
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
