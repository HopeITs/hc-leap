import { LeaderProfile } from '../types';

/**
 * Generates or retrieves the Executive Biography for a given leader profile.
 * If an explicit executiveBiography is provided, it returns that.
 * Otherwise, it crafts a coherent, elegant professional biography synthesised
 * from the leader's education, current role, city, leadership philosophy, and initiatives.
 */
export function getExecutiveBiography(profile: LeaderProfile, language: 'en' | 'ar' = 'en'): string {
  if (profile.executiveBiography && profile.executiveBiography.trim().length > 0) {
    return profile.executiveBiography.trim();
  }

  const isAr = language === 'ar';
  const name = profile.fullName || `${profile.name || ''} ${profile.surname || ''}`.trim() || (isAr ? 'القائد' : 'This leader');

  // 1. Education
  const qual = profile.education?.academicQualification;
  const field = profile.education?.fieldOfStudy;
  const uni = profile.education?.university;
  const eduString = [qual, field].filter(Boolean).join(isAr ? ' في ' : ' in ');

  // 2. Current Work / Role
  const firstWork =
    profile.workExperiences && profile.workExperiences.length > 0
      ? profile.workExperiences[0]
      : profile.workExperience && profile.workExperience.length > 0
      ? profile.workExperience[0]
      : undefined;

  const job = firstWork?.jobTitle;
  const org = firstWork?.workplace;
  const workString = [job, org].filter(Boolean).join(isAr ? ' لدى ' : ' at ');

  // 3. Location
  const city = profile.city && profile.city !== 'Syria' ? profile.city : '';

  // 4. Leadership Focus & Strengths
  const focusArea = profile.personalReflection?.currentAreaOfLeadership || profile.personalIdentity?.currentAreaOfLeadership;
  const values = profile.leadershipPhilosophy?.coreValues || profile.personalReflection?.personalValuesTest;
  const strengths = profile.personalReflection?.keyLeadershipStrengths || profile.personalIdentity?.distinguishingTraits;
  const definition = profile.leadershipPhilosophy?.definitionOfLeadership;
  const gifts = profile.spiritualGrowth?.spiritualGifts;

  // 5. Initiative & Vision
  const initiative = profile.teamPerformance?.initiativeNameAndDescription;
  const initiativeRole = profile.teamPerformance?.roleInInitiative;
  const vision = profile.strategicAspect?.personalLeadershipVision || profile.strategicAspect?.strategicVision;
  const quote = profile.leadershipQuote;
  const whoAmI = profile.personalReflection?.whoAmI || profile.personalIdentity?.whoAmI;

  if (isAr) {
    // Arabic synthesis
    const parts: string[] = [];

    let p1 = name;
    if (eduString) {
      p1 += `، حاصل${profile.gender === 'Female' ? 'ة' : ''} على ${eduString}${uni ? ` من ${uni}` : ''}`;
    }
    if (workString) {
      p1 += `، ويعمل ${workString}`;
    }
    if (city) {
      p1 += ` في مدينة ${city}`;
    }
    p1 += '.';
    parts.push(p1);

    if (focusArea) {
      parts.push(`يتركز نشاطه القيادي في ${focusArea}.`);
    } else if (whoAmI) {
      parts.push(whoAmI.length > 140 ? whoAmI.slice(0, 140) + '...' : whoAmI);
    } else if (strengths) {
      parts.push(`يتميز بنقاط قوة في ${strengths}، مع التزام راسخ بالقيادة الخادمة.`);
    } else if (values) {
      parts.push(`يسترشد بقيم جوهرية ترتكز على ${values}.`);
    } else if (quote) {
      parts.push(`شعار قيادته: "${quote}".`);
    }

    if (initiative) {
      parts.push(
        initiativeRole
          ? `يشارك كـ ${initiativeRole} في مبادرة: ${initiative.split('—')[0].trim()}.`
          : `يساهم في مبادرة ${initiative.split('—')[0].trim()}.`
      );
    } else if (vision) {
      parts.push(`رؤيته الاستراتيجية: ${vision.length > 120 ? vision.slice(0, 120) + '...' : vision}`);
    }

    return parts.join(' ');
  }

  // English synthesis
  const parts: string[] = [];

  // First sentence: Identity, Education, Role & Location
  let p1 = name;
  if (eduString) {
    p1 += ` holds an academic background in ${eduString}${uni ? ` from ${uni}` : ''}`;
  }
  if (workString) {
    if (eduString) {
      p1 += ` and currently serves as ${workString}`;
    } else {
      p1 += ` currently serves as ${workString}`;
    }
  }
  if (city) {
    p1 += ` based in ${city}`;
  }
  p1 += '.';
  parts.push(p1);

  // Second sentence: Leadership Focus / Identity / Strengths / Philosophy
  if (focusArea) {
    parts.push(`Focusing primarily on ${focusArea.toLowerCase()}${values ? `, guided by core values of ${values}` : ''}.`);
  } else if (whoAmI) {
    parts.push(whoAmI.length > 140 ? whoAmI.slice(0, 140) + '...' : whoAmI);
  } else if (strengths) {
    parts.push(`Recognized for strengths in ${strengths.toLowerCase()}${values ? ` and guided by ${values}` : ''}.`);
  } else if (values) {
    parts.push(`Guided by core leadership values of ${values}.`);
  } else if (gifts) {
    parts.push(`Leveraging spiritual gifts in ${gifts} for community service.`);
  } else if (quote) {
    parts.push(`Guided by the principle: "${quote}".`);
  } else if (definition) {
    parts.push(`Defines leadership as "${definition.length > 90 ? definition.slice(0, 90) + '...' : definition}".`);
  } else {
    parts.push(`Dedicated to servant leadership and active community development.`);
  }

  // Third sentence: Initiative or Strategic Vision
  if (initiativeRole && initiative) {
    parts.push(`Actively contributing as ${initiativeRole} on the ${initiative.split('—')[0].trim()}.`);
  } else if (initiative) {
    parts.push(`Currently contributing to "${initiative.length > 90 ? initiative.slice(0, 90) + '...' : initiative}".`);
  } else if (vision) {
    parts.push(`Driven by a strategic vision to ${vision.toLowerCase().replace(/^to\s+/, '')}.`);
  }

  return parts.join(' ');
}
