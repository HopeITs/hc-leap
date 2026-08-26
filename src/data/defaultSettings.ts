import { SiteSettings } from '../types';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  videoUrl: 'https://www.youtube.com/embed/7s0jhebp-3A?autoplay=1&mute=0&controls=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&disablekb=1',
  homeWelcomeTitle: 'LEADERSHIP EMPOWERMENT & ACHIEVEMENT PROGRAM',
  homeWelcomeSubtitle: 'LEAP PLATFORM',
  homeWelcomeMessage: 'Welcome to the official LEAP platform. We are dedicated to nurturing a new generation of Syrian Christian leaders grounded in servant leadership, authentic faith, strategic vision, and community impact across Syria and beyond.',
  homePhotos: [
    {
      id: 'hp-1',
      url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=1200',
      title: 'Strategic Mentorship Workshop',
      caption: 'LEAP leaders gathered for interactive personal values cross-referencing and strategic leadership alignment.',
    },
    {
      id: 'hp-2',
      url: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&q=80&w=1200',
      title: 'Community Empowerment Projects',
      caption: 'Young Christian leaders coordinating local restoration, shelter assistance, and youth volunteer networks.',
    },
    {
      id: 'hp-3',
      url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&q=80&w=1200',
      title: 'Spiritual Formation & Growth',
      caption: 'Celebrating spiritual gifts, SHAPE training missions, and long-term community dedication.',
    },
  ],
  currentLeadersOfTheMonth: {
    Aleppo: 'lead-001',
    Homs: 'lead-002',
  },
  leaderOfTheMonthHistory: [
    {
      id: 'lotm-001',
      profileId: 'lead-001',
      leaderName: 'Angella Smin',
      city: 'Aleppo',
      monthYear: 'August 2026',
      isCurrent: true,
      citation: 'Recognized for distinguished servant leadership and community impact.',
    },
    {
      id: 'lotm-002',
      profileId: 'lead-002',
      leaderName: 'Sarah K. Karam',
      city: 'Homs',
      monthYear: 'August 2026',
      isCurrent: true,
      citation: 'Designated Leader of the Month for exemplary dedication and community healthcare impact.',
    },
  ],
  aboutUs: {
    heroTitle: 'ABOUT US',
    heroSubtitle: 'Empowering Christian leaders through authentic self-reflection, unified vision, and continuous spiritual & organizational development.',
    programBriefTitle: 'Program Brief',
    programBriefText: 'The LEAP is designed to empower a new generation of young Syrian Christian leaders who live out their faith with integrity, insight, and empathy. Through a dynamic and values-driven approach, that will help them gain the leadership tools and practical skills needed to guide their communities with purpose and create meaningful, lasting impact.',
    growthTitle: 'A Systematic Space for Growth',
    growthText: 'LEAP is a carefully designed, systematic space for self-reflection and for documenting the personal and leadership growth journey of every leader. It is an integrated tool that empowers leaders to express their core values, document their distinct leadership traits, and articulate their mission and vision with profound clarity.',
    philosophyQuote: '"We believe that effective leadership begins with a deep understanding of oneself. When a leader knows who they are, what principles represent them, and where they are heading, they establish a solid foundation for conscious leadership and enlightened decision-making. True leadership is not measured by individual achievements alone, but by the ability to empower others and build a generation of leaders who will carry the mission forward."',
    platformTitle: 'The Platform',
    platformText: "This platform goes beyond a traditional CV; it is a dedicated Leadership Profile designed to reflect the authentic personality and life mission of Christian leaders. It serves as a constant companion on the leader's journey—a living record and a mirror reflecting their continuous development and spiritual formation.",
    objectiveTitle: 'Our Objective',
    objectiveText: "Our objective is to present LEAP leaders in a professional, inspiring, and human-centered manner. By standardizing these profiles into a unified and visually cohesive space, we highlight each leader's unique identity, leadership vision, current role, and community impact. Ultimately, this platform aims to enhance networking, facilitate the exchange of experiences, and build strong bridges of cooperation among all leaders within the LEAP community.",
    pillars: [
      { id: '1', icon: 'psychology', title: 'Self-Awareness', description: 'Deep understanding of principles, values, and personal mission.' },
      { id: '2', icon: 'verified', title: 'Authentic Identity', description: 'Reflecting individual calling beyond conventional professional resumes.' },
      { id: '3', icon: 'groups', title: 'Empowering Others', description: 'Building strong bridges of cooperation across community networks.' },
      { id: '4', icon: 'location_city', title: 'Community Unity', description: 'Connecting leaders across Syria and beyond.' },
    ],
  },
  contactUs: {
    title: 'Contact Us',
    subtitle: 'Leadership Empowerment & Achievement Program (LEAP)',
    description: 'We welcome inquiries, feedback, and collaboration opportunities from community leaders, program companions, and partner organizations.',
    email: 'info@hcsyria.org',
    phoneWhatsapp: '+963 944 000 000',
    address: 'Christian Hope Center, Syria',
    workingHours: 'Sunday – Thursday: 9:00 AM – 5:00 PM',
    chcWebsiteUrl: 'https://www.hcsyria.org',
    leapPublicUrl: 'https://www.hcsyria.org/projects/leap',
  },
  defaultAvatarStyle: 'minimal-silhouette',
};

/**
  Formats YouTube URL into a valid embed iframe URL with autoplay=1&mute=0 and hidden YouTube buttons.
 */
export function formatYouTubeEmbedUrl(inputUrl: string): string {
  const params = 'autoplay=1&mute=0&controls=1&modestbranding=1&rel=0&iv_load_policy=3&fs=0&disablekb=1';

  if (!inputUrl || !inputUrl.trim()) {
    return DEFAULT_SITE_SETTINGS.videoUrl;
  }

  const url = inputUrl.trim();

  // Extract video ID from youtube URL
  let videoId = '';

  if (url.includes('embed/')) {
    videoId = url.split('embed/')[1]?.split('?')[0]?.split('&')[0] || '';
  } else if (url.includes('v=')) {
    videoId = url.split('v=')[1]?.split('&')[0]?.split('?')[0] || '';
  } else if (url.includes('youtu.be/')) {
    videoId = url.split('youtu.be/')[1]?.split('?')[0]?.split('&')[0] || '';
  } else {
    // Check if raw ID was provided
    if (/^[a-zA-Z0-9_-]{11}$/.test(url)) {
      videoId = url;
    }
  }

  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}?${params}`;
  }

  if (url.includes('youtube.com/embed/')) {
    const baseUrl = url.split('?')[0];
    return `${baseUrl}?${params}`;
  }

  return url;
}
