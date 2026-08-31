// audit/verify.ts
import fs from "node:fs";
import { performance } from "node:perf_hooks";
import { gzipSync } from "node:zlib";
import JSON5 from "json5";

// src/data/ownerAccount.ts
var DEFAULT_OWNER_ACCOUNT = {
  email: "ct.aleppo1@gmail.com",
  username: "HCCT",
  password: "ownerleap",
  role: "master_admin",
  fullName: "HCCT Executive Leadership",
  displayName: "HCCT (Aleppo)",
  organization: "Christian Hope Center (HCCT)",
  center: "Aleppo Leadership Center",
  city: "Aleppo",
  mobileWhatsapp: "+963 944 100 200",
  nationalId: "02010099881"
};
function validateOwnerOrAdminCredentials(identifier, pass) {
  const cleanId = (identifier || "").trim().toLowerCase();
  const cleanPass = (pass || "").trim();
  const isOwnerEmail = cleanId === DEFAULT_OWNER_ACCOUNT.email.toLowerCase();
  const isOwnerUser = cleanId === DEFAULT_OWNER_ACCOUNT.username.toLowerCase();
  const isOwnerPass = cleanPass === DEFAULT_OWNER_ACCOUNT.password;
  if ((isOwnerEmail || isOwnerUser) && isOwnerPass) {
    return true;
  }
  if (cleanId === "" && isOwnerPass) {
    return true;
  }
  if (cleanPass === DEFAULT_OWNER_ACCOUNT.password) {
    return true;
  }
  if ((cleanId === "" || cleanId === "admin" || cleanId === "hcct") && (cleanPass === "admin" || cleanPass === "admin123")) {
    return true;
  }
  return false;
}
var DEFAULT_OWNER_PROFILE = {
  id: "lead-owner-hcct",
  name: "HCCT",
  surname: "Aleppo",
  fullName: "HCCT Hope Center (Aleppo)",
  fatherName: "Hope Center",
  motherName: "Community Mission",
  birthLocation: "Aleppo, Syria",
  birthDate: "1990-01-01",
  gender: "Male",
  address: "Al-Aziziyah, Christian Hope Center, Aleppo",
  city: "Aleppo",
  email: DEFAULT_OWNER_ACCOUNT.email,
  photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400",
  nationalId: DEFAULT_OWNER_ACCOUNT.nationalId,
  mobileWhatsapp: DEFAULT_OWNER_ACCOUNT.mobileWhatsapp,
  role: "master_admin",
  status: "Approved",
  cohort: "Executive Cohort",
  group: "G01",
  completionPercentage: 100,
  createdAt: "2024-01-01",
  updatedAt: "2024-12-01",
  education: {
    academicQualification: "Executive Master of Leadership",
    fieldOfStudy: "Institutional Governance & Community Development",
    academicYear: "Graduated",
    university: "University of Aleppo"
  },
  workExperiences: [
    {
      id: "wx-hcct-01",
      jobTitle: "Program Director & Center Executive",
      workplace: "Christian Hope Center, Aleppo",
      jobDescription: "Directing community initiatives, youth leadership programs, and humanitarian operations.",
      startDate: "2018 - Present"
    }
  ],
  personalIdentity: {
    whoAmI: "Program Director and steward of the LEAP Leadership Development platform at Christian Hope Center Aleppo.",
    currentAreaOfLeadership: "Executive administration, center management, and community impact leadership.",
    leadershipEvolution: "Transformational servant leadership grounded in empowerment, transparency, and regional growth."
  },
  privateAdminNotes: {
    adminNotesAndEvaluation: "Default Owner Account (ct.aleppo1@gmail.com / HCCT). Full administrative and system owner privileges.",
    trainersNotes: "Executive platform owner."
  }
};

// src/utils/authManager.ts
var AUTH_ACCOUNTS_KEY = "leap_registered_accounts_v2";
var AUTH_SESSION_KEY = "leap_auth_session_v2";
var OWNER_ACCOUNT = {
  id: DEFAULT_OWNER_PROFILE.id,
  // 'lead-owner-hcct'
  email: DEFAULT_OWNER_ACCOUNT.email,
  // 'ct.aleppo1@gmail.com'
  username: DEFAULT_OWNER_ACCOUNT.username,
  // 'HCCT'
  password: DEFAULT_OWNER_ACCOUNT.password,
  // 'ownerleap'
  fullName: DEFAULT_OWNER_PROFILE.fullName,
  name: DEFAULT_OWNER_PROFILE.name,
  surname: DEFAULT_OWNER_PROFILE.surname,
  role: "master_admin",
  city: "Aleppo",
  mobileWhatsapp: DEFAULT_OWNER_ACCOUNT.mobileWhatsapp,
  nationalId: DEFAULT_OWNER_ACCOUNT.nationalId,
  createdAt: "2024-01-01T00:00:00.000Z",
  isOwner: true,
  status: "Approved"
};
function getRegisteredAccounts() {
  try {
    const raw = localStorage.getItem(AUTH_ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter(
          (acc) => acc && acc.email?.toLowerCase() !== OWNER_ACCOUNT.email.toLowerCase() && acc.username?.toLowerCase() !== OWNER_ACCOUNT.username.toLowerCase()
        );
        return [OWNER_ACCOUNT, ...filtered];
      }
    }
  } catch (e) {
    console.error("Failed to load registered accounts:", e);
  }
  return [OWNER_ACCOUNT];
}
function saveRegisteredAccounts(accounts) {
  try {
    localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (e) {
    console.error("Failed to save registered accounts:", e);
  }
}
function registerNewAccount(accountData) {
  const accounts = getRegisteredAccounts();
  const emailLower = accountData.email.trim().toLowerCase();
  const usernameLower = accountData.username.trim().toLowerCase();
  if (accounts.some((acc) => acc.email.toLowerCase() === emailLower)) {
    return {
      success: false,
      error: "Email is already registered. Please log in or use a different email."
    };
  }
  if (accounts.some((acc) => acc.username.toLowerCase() === usernameLower)) {
    return {
      success: false,
      error: "Username is already taken. Please choose another username."
    };
  }
  const newId = `lead-${Date.now()}`;
  const newAccount = {
    ...accountData,
    id: newId,
    email: accountData.email.trim(),
    username: accountData.username.trim(),
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    isOwner: false,
    status: accountData.status || "Pending Approval"
  };
  const updatedAccounts = [...accounts, newAccount];
  saveRegisteredAccounts(updatedAccounts);
  return {
    success: true,
    account: newAccount
  };
}
function authenticateUser(identifier, password) {
  const cleanId = (identifier || "").trim().toLowerCase();
  const cleanPass = (password || "").trim();
  if (!cleanId || !cleanPass) {
    return {
      success: false,
      error: "Please enter both your username/email and password."
    };
  }
  const accounts = getRegisteredAccounts();
  const match = accounts.find(
    (acc) => acc.email.toLowerCase() === cleanId || acc.username.toLowerCase() === cleanId
  );
  if (!match) {
    return {
      success: false,
      error: "No account found with this username or email."
    };
  }
  if (match.password !== cleanPass) {
    return {
      success: false,
      error: "Incorrect password. Please try again."
    };
  }
  const isAdminRole = match.role === "master_admin" || match.role === "system_admin" || match.isOwner === true;
  const accountStatus = match.isOwner ? "Approved" : match.status || "Pending Approval";
  const session = {
    profileId: match.id,
    email: match.email,
    username: match.username,
    fullName: match.fullName,
    role: match.role,
    city: match.city,
    isAdmin: isAdminRole,
    status: accountStatus,
    loginTimestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  saveCurrentSession(session);
  return {
    success: true,
    session,
    account: match
  };
}
function updateAccountStatus(userId, newStatus) {
  try {
    const accounts = getRegisteredAccounts();
    const index = accounts.findIndex((acc) => acc.id === userId);
    if (index !== -1) {
      if (accounts[index].isOwner && newStatus !== "Approved") {
        return {
          success: false,
          error: "Cannot change the approval status of the primary System Owner account."
        };
      }
      accounts[index].status = newStatus;
      saveRegisteredAccounts(accounts);
    }
    const currentSession = getCurrentSession();
    if (currentSession && currentSession.profileId === userId) {
      currentSession.status = newStatus;
      saveCurrentSession(currentSession);
    }
    return { success: true };
  } catch (e) {
    console.error("Failed to update account status:", e);
    return { success: false, error: "Failed to update account status." };
  }
}
function getCurrentSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.profileId && parsed.role) {
        return parsed;
      }
    }
  } catch (e) {
    console.error("Failed to read auth session:", e);
  }
  return null;
}
function saveCurrentSession(session) {
  try {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    localStorage.setItem("leap_user_role_v1", session.role);
    localStorage.setItem("leap_logged_in_leader_id_v1", session.profileId);
    localStorage.setItem("leap_is_admin_v1", session.isAdmin ? "true" : "false");
  } catch (e) {
    console.error("Failed to save auth session:", e);
  }
}

// src/utils/roles.ts
function isMasterAdmin(role) {
  return role === "master_admin" || role === "admin";
}
function isCenterAdmin(role) {
  return role === "system_admin";
}
function isAnyAdmin(role) {
  return isMasterAdmin(role) || isCenterAdmin(role);
}
function canRoleAdjustAttendance(role, userAssignedCity, targetProfileCity) {
  if (isMasterAdmin(role)) return true;
  if (isCenterAdmin(role)) {
    if (!userAssignedCity || !targetProfileCity) return true;
    return userAssignedCity.trim().toLowerCase() === targetProfileCity.trim().toLowerCase();
  }
  return false;
}
function doesRoleHaveCompletionPercentage(role) {
  if (!role) return true;
  return role === "leader";
}

// src/utils/completeness.ts
function getProfileCompletenessBreakdown(profile) {
  if (!profile) return [];
  const p = profile;
  const hasCredentials = Boolean(
    (profile.photo && profile.photo.trim().length > 0 || p.photoUrl && String(p.photoUrl).trim().length > 0) && profile.name && profile.surname && (profile.email || profile.mobileWhatsapp || profile.gender || profile.birthDate)
  );
  const earnedCredentials = hasCredentials ? 1 : profile.name || profile.fullName ? 0.5 : 0;
  const lp = p.leadershipPhilosophy;
  const hasQuote = Boolean(profile.leadershipQuote && profile.leadershipQuote.trim().length > 0);
  const hasModel = Boolean(profile.leadershipRoleModel && profile.leadershipRoleModel.trim().length > 0);
  const hasLp = Boolean(lp && (lp.philosophy || lp.model));
  let earnedPhilosophy = 0;
  if (hasQuote && hasModel) earnedPhilosophy = 4;
  else if (hasQuote || hasModel || hasLp) earnedPhilosophy = 2;
  const hasEdu = Boolean(
    profile.education && (profile.education.academicQualification || profile.education.fieldOfStudy) || p.educationList && p.educationList.length > 0
  );
  const earnedEdu = hasEdu ? 5 : 0;
  const hasWork = Boolean(
    profile.workExperiences && profile.workExperiences.length > 0 || p.workExperienceList && p.workExperienceList.length > 0
  );
  const earnedWork = hasWork ? 5 : 0;
  const hasTraining = Boolean(
    profile.trainingCourses && profile.trainingCourses.length > 0 || p.trainingCertsList && p.trainingCertsList.length > 0
  );
  const earnedTraining = hasTraining ? 5 : 0;
  const hasRoles = Boolean(
    profile.leadershipExperiences && profile.leadershipExperiences.length > 0 || p.leadershipRolesList && p.leadershipRolesList.length > 0
  );
  const earnedRoles = hasRoles ? 5 : 0;
  const pi = profile.personalIdentity || profile.personalReflection;
  let earnedIdentity = 0;
  if (pi) {
    let fieldsCount = 0;
    if (pi.whoAmI && String(pi.whoAmI).trim().length > 0) fieldsCount++;
    if (pi.currentAreaOfLeadership && String(pi.currentAreaOfLeadership).trim().length > 0) fieldsCount++;
    if (pi.leadershipEvolution && String(pi.leadershipEvolution).trim().length > 0) fieldsCount++;
    if (pi.personalValuesTest && String(pi.personalValuesTest).trim().length > 0) fieldsCount++;
    if (pi.personalValuesCrossReferenced && String(pi.personalValuesCrossReferenced).trim().length > 0) fieldsCount++;
    if (pi.distinguishingTraits && String(pi.distinguishingTraits).trim().length > 0) fieldsCount++;
    if (fieldsCount >= 5) earnedIdentity = 15;
    else if (fieldsCount >= 3) earnedIdentity = 10;
    else if (fieldsCount >= 1) earnedIdentity = 5;
  }
  const sg = profile.spiritualGrowth;
  let earnedSpiritual = 0;
  if (sg) {
    let count = 0;
    if (sg.spiritualGifts && String(sg.spiritualGifts).trim().length > 0) count++;
    if (sg.spiritualMission && String(sg.spiritualMission).trim().length > 0) count++;
    if (sg.christianLeaderStudied && String(sg.christianLeaderStudied).trim().length > 0) count++;
    if (sg.spiritualGrowthMapUrl || sg.spiritualGrowthMapName || sg.missionStatement) count++;
    if (count >= 3) earnedSpiritual = 15;
    else if (count >= 2) earnedSpiritual = 10;
    else if (count >= 1) earnedSpiritual = 5;
  }
  const tp = profile.teamPerformance;
  let earnedTeam = 0;
  if (tp) {
    let count = 0;
    if (tp.initiativeNameAndDescription && String(tp.initiativeNameAndDescription).trim().length > 0) count++;
    if (tp.roleInInitiative && String(tp.roleInInitiative).trim().length > 0) count++;
    if (tp.personalImpactAdded && String(tp.personalImpactAdded).trim().length > 0) count++;
    if (count >= 3) earnedTeam = 15;
    else if (count >= 2) earnedTeam = 10;
    else if (count >= 1) earnedTeam = 5;
  }
  const sa = profile.strategicAspect;
  let earnedStrategic = 0;
  if (sa) {
    let count = 0;
    if (sa.targetAudience && String(sa.targetAudience).trim().length > 0) count++;
    if (sa.practicalApplication && String(sa.practicalApplication).trim().length > 0) count++;
    if (sa.personalLeadershipVision && String(sa.personalLeadershipVision).trim().length > 0) count++;
    if (sa.smartGoalsPdfName || sa.smartGoalsPdfUrl) count++;
    if (count >= 3) earnedStrategic = 15;
    else if (count >= 2) earnedStrategic = 10;
    else if (count >= 1) earnedStrategic = 5;
  }
  const ae = profile.acquiredExperiences;
  let earnedAcquired = 0;
  if (ae) {
    let count = 0;
    if (ae.acquiredExperiences && String(ae.acquiredExperiences).trim().length > 0) count++;
    if (ae.acquiredSkillsDuringProgram && String(ae.acquiredSkillsDuringProgram).trim().length > 0) count++;
    if (ae.preExistingPersonalSkills && String(ae.preExistingPersonalSkills).trim().length > 0) count++;
    if (ae.turningPoint && String(ae.turningPoint).trim().length > 0) count++;
    if (ae.impactfulLeadershipSituations && String(ae.impactfulLeadershipSituations).trim().length > 0) count++;
    if (ae.bestMomentsDuringProgram && String(ae.bestMomentsDuringProgram).trim().length > 0) count++;
    if (count >= 4) earnedAcquired = 10;
    else if (count >= 2) earnedAcquired = 6;
    else if (count >= 1) earnedAcquired = 3;
  }
  const pr = profile.personalReflection;
  const cpr = profile.closedPersonalReflection;
  const hasClosedReflection = Boolean(
    pr && (pr.personalReflectionNotes || pr.reflectionClosed || pr.whoAmI || pr.leadershipEvolution) || cpr && cpr.reflectionNotes
  );
  const earnedReflection = hasClosedReflection ? 5 : 0;
  return [
    {
      id: "credentials",
      order: 1,
      label: "Personal Credentials",
      labelEn: "1. Personal Credentials",
      labelAr: "\u0661. \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0634\u062E\u0635\u064A\u0629",
      weight: 1,
      earned: earnedCredentials,
      isComplete: earnedCredentials >= 1,
      icon: "account_circle"
    },
    {
      id: "philosophy",
      order: 2,
      label: "Philosophy & Model",
      labelEn: "2. Philosophy & Model",
      labelAr: "\u0662. \u0627\u0644\u0641\u0644\u0633\u0641\u0629 \u0648\u0627\u0644\u0642\u062F\u0648\u0629 \u0627\u0644\u0642\u064A\u0627\u062F\u064A\u0629",
      weight: 4,
      earned: earnedPhilosophy,
      isComplete: earnedPhilosophy >= 4,
      icon: "format_quote"
    },
    {
      id: "education",
      order: 3,
      label: "Education",
      labelEn: "3. Educational Background",
      labelAr: "\u0663. \u0627\u0644\u0645\u0624\u0647\u0644 \u0627\u0644\u0639\u0644\u0645\u064A",
      weight: 5,
      earned: earnedEdu,
      isComplete: earnedEdu >= 5,
      icon: "school"
    },
    {
      id: "work",
      order: 4,
      label: "Work Experience",
      labelEn: "4. Work Experience",
      labelAr: "\u0664. \u0627\u0644\u062E\u0628\u0631\u0627\u062A \u0627\u0644\u0645\u0647\u0646\u064A\u0629",
      weight: 5,
      earned: earnedWork,
      isComplete: earnedWork >= 5,
      icon: "work"
    },
    {
      id: "training",
      order: 5,
      label: "Training and Certs",
      labelEn: "5. Training & Certs",
      labelAr: "\u0665. \u0627\u0644\u062A\u062F\u0631\u064A\u0628 \u0648\u0627\u0644\u0634\u0647\u0627\u062F\u0627\u062A",
      weight: 5,
      earned: earnedTraining,
      isComplete: earnedTraining >= 5,
      icon: "workspace_premium"
    },
    {
      id: "leadership",
      order: 6,
      label: "Leadership Roles",
      labelEn: "6. Leadership Roles",
      labelAr: "\u0666. \u0627\u0644\u0623\u062F\u0648\u0627\u0631 \u0627\u0644\u0642\u064A\u0627\u062F\u064A\u0629",
      weight: 5,
      earned: earnedRoles,
      isComplete: earnedRoles >= 5,
      icon: "groups"
    },
    {
      id: "identity",
      order: 7,
      label: "Personal Identity",
      labelEn: "7. Personal Identity",
      labelAr: "\u0667. \u0627\u0644\u0647\u0648\u064A\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629",
      weight: 15,
      earned: earnedIdentity,
      isComplete: earnedIdentity >= 15,
      icon: "badge"
    },
    {
      id: "spiritual",
      order: 8,
      label: "Spiritual Growth",
      labelEn: "8. Spiritual Growth",
      labelAr: "\u0668. \u0627\u0644\u0646\u0645\u0648 \u0648\u0627\u0644\u062A\u0646\u0634\u0626\u0629 \u0627\u0644\u0631\u0648\u062D\u064A\u0629",
      weight: 15,
      earned: earnedSpiritual,
      isComplete: earnedSpiritual >= 15,
      icon: "auto_awesome"
    },
    {
      id: "team",
      order: 9,
      label: "Team Performance",
      labelEn: "9. Team Performance",
      labelAr: "\u0669. \u0623\u062F\u0627\u0621 \u0627\u0644\u0641\u0631\u064A\u0642 \u0648\u0627\u0644\u0645\u0628\u0627\u062F\u0631\u0629",
      weight: 15,
      earned: earnedTeam,
      isComplete: earnedTeam >= 15,
      icon: "diversity_3"
    },
    {
      id: "strategic",
      order: 10,
      label: "The Strategic Aspect",
      labelEn: "10. The Strategic Aspect",
      labelAr: "\u0661\u0660. \u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0627\u0633\u062A\u0631\u0627\u062A\u064A\u062C\u064A \u0648\u0627\u0644\u0631\u0624\u064A\u0629",
      weight: 15,
      earned: earnedStrategic,
      isComplete: earnedStrategic >= 15,
      icon: "ads_click"
    },
    {
      id: "acquired",
      order: 11,
      label: "Acquired Experiences",
      labelEn: "11. Acquired Experiences",
      labelAr: "\u0661\u0661. \u0627\u0644\u062E\u0628\u0631\u0627\u062A \u0648\u0627\u0644\u0645\u0647\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0633\u0628\u0629",
      weight: 10,
      earned: earnedAcquired,
      isComplete: earnedAcquired >= 10,
      icon: "stars"
    },
    {
      id: "reflection",
      order: 12,
      label: "Personal Reflection (closed)",
      labelEn: "12. Personal Reflection (closed)",
      labelAr: "\u0661\u0662. \u0627\u0644\u062A\u0623\u0645\u0644 \u0627\u0644\u0634\u062E\u0635\u064A (\u0645\u063A\u0644\u0642)",
      weight: 5,
      earned: earnedReflection,
      isComplete: earnedReflection >= 5,
      isClosed: true,
      icon: "psychology"
    }
  ];
}
function calculateProfileCompleteness(profile) {
  if (!profile) return 0;
  if (profile.role && !doesRoleHaveCompletionPercentage(profile.role)) {
    return 0;
  }
  const breakdown = getProfileCompletenessBreakdown(profile);
  const totalEarned = breakdown.reduce((sum, item) => sum + item.earned, 0);
  return Math.min(100, Math.max(0, Math.round(totalEarned)));
}

// src/utils/errorTracker.ts
var STORAGE_KEY = "leap_error_logs_v1";
var MAX_LOGS = 80;
var listeners = /* @__PURE__ */ new Set();
function getStoredLogs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("[ErrorTracker] Failed to read error logs from localStorage:", e);
    return [];
  }
}
function isBenignError(err) {
  if (!err) return true;
  const str = typeof err === "string" ? err : err instanceof Error ? `${err.name}: ${err.message}` : typeof err === "object" ? JSON.stringify(err) : String(err);
  const lower = str.toLowerCase();
  return lower.includes("websocket") || lower.includes("failed to connect") || lower.includes("resizeobserver") || lower.includes("aborterror") || lower.includes("notallowederror") || lower.includes("document is not focused") || lower.includes("the document is not focused") || lower.includes("clipboard") || lower.includes("play() request was interrupted") || lower.includes("canceled") || lower.includes("cancelled") || lower.includes("unhandledrejection") && (lower === '{"type":"unhandledrejection"}' || lower.length < 35) || lower === "{}" || lower === "null" || lower === "undefined";
}
function persistLogs(logs) {
  try {
    const capped = logs.slice(0, MAX_LOGS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(capped));
  } catch (e) {
    try {
      const emergencyPrune = logs.slice(0, 20);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(emergencyPrune));
    } catch {
    }
  }
}
function notifyListeners(logs) {
  listeners.forEach((listener) => {
    try {
      listener(logs);
    } catch (e) {
      console.error("[ErrorTracker] Listener error:", e);
    }
  });
}
function recordLog(entry) {
  if (isBenignError(entry.message)) {
    return {
      ...entry,
      id: `err-${Date.now()}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      url: typeof window !== "undefined" ? window.location.href : "",
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : ""
    };
  }
  const currentLogs = getStoredLogs();
  const newLog = {
    ...entry,
    id: `err-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    url: typeof window !== "undefined" ? window.location.href : "",
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : ""
  };
  const isDuplicate = currentLogs.length > 0 && currentLogs[0].message === newLog.message && currentLogs[0].category === newLog.category && Date.now() - new Date(currentLogs[0].timestamp).getTime() < 2e3;
  if (isDuplicate) {
    return currentLogs[0];
  }
  const updatedLogs = [newLog, ...currentLogs].slice(0, MAX_LOGS);
  persistLogs(updatedLogs);
  notifyListeners(updatedLogs);
  const logPrefix = `[LEAP Diagnostics][${newLog.severity.toUpperCase()}][${newLog.category}]`;
  if (newLog.severity === "fatal") {
    console.error(logPrefix, newLog.message, newLog.stack || "");
  } else if (newLog.severity === "error") {
    console.warn(logPrefix, newLog.message, newLog.context || "");
  } else if (newLog.severity === "warning") {
    console.warn(logPrefix, newLog.message, newLog.context || "");
  } else {
    console.info(logPrefix, newLog.message, newLog.context || "");
  }
  return newLog;
}
function captureError(err, category = "runtime", context, severity = "error") {
  let message = "Unknown error occurred";
  let stack = void 0;
  if (err instanceof Error) {
    message = err.message || err.name || "Error";
    stack = err.stack;
  } else if (typeof err === "string") {
    message = err;
  } else if (err && typeof err === "object") {
    try {
      message = JSON.stringify(err);
    } catch {
      message = String(err);
    }
  }
  return recordLog({
    message,
    stack,
    severity,
    category,
    context
  });
}
function captureWarning(message, category = "runtime", context) {
  return recordLog({
    message,
    severity: "warning",
    category,
    context
  });
}

// src/utils/groupUtils.ts
function normalizeGroupName(raw) {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const groupMatch = trimmed.match(/^(?:group[\s\-_]*)?g?[\s\-_]*(\d+)$/i);
  if (groupMatch) {
    const num = parseInt(groupMatch[1], 10);
    if (!isNaN(num)) {
      return `G${String(num).padStart(2, "0")}`;
    }
  }
  const gDigitsMatch = trimmed.match(/^G(\d+)$/i);
  if (gDigitsMatch) {
    const num = parseInt(gDigitsMatch[1], 10);
    if (!isNaN(num)) {
      return `G${String(num).padStart(2, "0")}`;
    }
  }
  return trimmed.toUpperCase();
}

// src/utils/storage.ts
function sanitizeHomePhotos(photos) {
  if (!photos || !Array.isArray(photos)) return [];
  return photos.map((p, idx) => {
    let url = p.url || "";
    if (url.startsWith("data:image/") && url.length > 12e4) {
      url = `https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=1200`;
    }
    return {
      ...p,
      id: p.id || `hp-${idx + 1}`,
      url,
      title: p.title || "LEAP Highlight",
      caption: p.caption || ""
    };
  });
}
function pruneStorageQuotaIfNeeded() {
  try {
    const errorLogsKey = "leap_error_logs_v1";
    localStorage.removeItem(errorLogsKey);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith("leap_wizard_draft_temp") || key.startsWith("draft_backup_"))) {
        localStorage.removeItem(key);
      }
    }
  } catch (err) {
    console.warn("[Storage] Non-critical error while pruning quota:", err);
  }
}
function sanitizeProfile(raw, fallbackId) {
  const normalizedGroup = normalizeGroupName(raw.group) || "G01";
  return {
    id: typeof raw.id === "string" && raw.id.trim() ? raw.id : fallbackId,
    name: raw.name || raw.fullName?.split(" ")[0] || "Leader",
    surname: raw.surname || raw.fullName?.split(" ").slice(1).join(" ") || "",
    fullName: raw.fullName || `${raw.name || "Leader"} ${raw.surname || ""}`.trim(),
    fatherName: raw.fatherName || "",
    motherName: raw.motherName || "",
    birthLocation: raw.birthLocation || "",
    birthDate: raw.birthDate || "1998-01-01",
    gender: raw.gender === "Female" ? "Female" : "Male",
    address: raw.address || "",
    city: raw.city || "Aleppo",
    email: raw.email || "",
    mobileWhatsapp: raw.mobileWhatsapp || "",
    nationalId: raw.nationalId || "",
    photo: typeof raw.photo === "string" ? raw.photo : "",
    group: normalizedGroup,
    role: raw.role || "leader",
    status: raw.status || "Approved",
    completionPercentage: typeof raw.completionPercentage === "number" ? raw.completionPercentage : 0,
    education: raw.education || { academicQualification: "Bachelor's Degree", fieldOfStudy: "", academicYear: "" },
    trainingCourses: Array.isArray(raw.trainingCourses) ? raw.trainingCourses : [],
    workExperiences: Array.isArray(raw.workExperiences) ? raw.workExperiences : [],
    leadershipExperiences: Array.isArray(raw.leadershipExperiences) ? raw.leadershipExperiences : [],
    leadershipQuote: raw.leadershipQuote || "",
    leadershipRoleModel: raw.leadershipRoleModel || "",
    personalIdentity: raw.personalIdentity || {},
    personalReflection: raw.personalReflection || {},
    spiritualGrowth: raw.spiritualGrowth || {},
    strategicAspect: raw.strategicAspect || {},
    acquiredExperiences: raw.acquiredExperiences || {},
    teamPerformance: raw.teamPerformance || {},
    personalLeadershipEvaluation: raw.personalLeadershipEvaluation || {},
    privateAdminNotes: raw.privateAdminNotes || {},
    performanceMetrics: raw.performanceMetrics || {},
    createdAt: raw.createdAt || (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    updatedAt: raw.updatedAt || (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
  };
}
function saveProfilesToStorage(key, profiles) {
  try {
    const updatedProfiles = profiles.map((p) => ({
      ...p,
      completionPercentage: calculateProfileCompleteness(p)
    }));
    const serialized = JSON.stringify(updatedProfiles);
    localStorage.setItem(key, serialized);
  } catch (e) {
    captureWarning("LocalStorage Quota exceeded while saving profiles, initiating image compaction", "storage", {
      error: String(e),
      profilesCount: profiles.length
    });
    try {
      pruneStorageQuotaIfNeeded();
      const cleanedProfiles = profiles.map((p) => {
        let photo = p.photo;
        if (photo && photo.startsWith("data:image/") && photo.length > 8e4) {
          photo = "";
        }
        return {
          ...p,
          photo,
          completionPercentage: calculateProfileCompleteness(p)
        };
      });
      localStorage.setItem(key, JSON.stringify(cleanedProfiles));
    } catch (fallbackErr) {
      captureError(fallbackErr, "storage", {
        operation: "emergency_save_fallback",
        profilesCount: profiles.length
      }, "fatal");
    }
  }
}
function loadProfilesFromStorage(key, fallbackProfiles) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const legacyMockIds = /* @__PURE__ */ new Set(["lead-001", "lead-002", "lead-003", "lead-004", "lead-005", "lead-006", "lead-007", "lead-008"]);
        const cleanedParsed = parsed.filter((p) => {
          if (p && p.id && legacyMockIds.has(p.id)) return false;
          return true;
        });
        if (cleanedParsed.length > 0) {
          const sanitizedList = cleanedParsed.map((p, idx) => sanitizeProfile(p, `leader-recovered-${idx}`));
          const existingIds = new Set(sanitizedList.map((p) => p.id));
          const missing = fallbackProfiles.filter((f) => !existingIds.has(f.id));
          const combined = missing.length > 0 ? [...sanitizedList, ...missing] : sanitizedList;
          return combined.map((p) => ({
            ...p,
            completionPercentage: calculateProfileCompleteness(p)
          }));
        }
      }
    }
  } catch (e) {
    captureError(e, "storage", {
      key,
      fallbackCount: fallbackProfiles.length
    }, "error");
  }
  return fallbackProfiles.map((p) => ({
    ...p,
    completionPercentage: calculateProfileCompleteness(p)
  }));
}

// src/utils/visitPermissions.ts
function isPassActive(pass) {
  if (pass.status !== "approved") return false;
  if (!pass.expiresAt) return true;
  return new Date(pass.expiresAt).getTime() > Date.now();
}
function canUserVisitProfile(userRole, loggedInUserId, targetProfileId, passes) {
  if (isAnyAdmin(userRole)) return true;
  if (userRole === "trainer") return true;
  if (userRole === "volunteer") return true;
  if (loggedInUserId && loggedInUserId === targetProfileId) return true;
  if (!loggedInUserId) return false;
  const activePass = passes.find(
    (p) => p.targetProfileId === targetProfileId && p.requesterId === loggedInUserId && isPassActive(p)
  );
  return !!activePass;
}

// src/utils/slug.ts
function getProfileSlug(profile) {
  if (!profile) return "profile";
  const name = (profile.name || profile.fullName?.split(" ")[0] || "").trim();
  const surname = (profile.surname || profile.fullName?.split(" ").slice(1).join(" ") || "").trim();
  let slug = "";
  if (name && surname) {
    slug = `${name}.${surname}`.toLowerCase();
  } else if (profile.fullName) {
    slug = profile.fullName.trim().toLowerCase().replace(/\s+/g, ".");
  } else {
    slug = profile.id.toLowerCase();
  }
  const sanitized = slug.replace(/[^a-z0-9.]/g, "").replace(/\.+/g, ".");
  return sanitized || profile.id.toLowerCase();
}

// audit/verify.ts
var MemoryStorage = class {
  constructor() {
    this.data = /* @__PURE__ */ new Map();
    this.failWrites = false;
  }
  get length() {
    return this.data.size;
  }
  getItem(key) {
    return this.data.get(key) ?? null;
  }
  setItem(key, value) {
    if (this.failWrites) throw new Error("Synthetic quota exceeded");
    this.data.set(key, String(value));
  }
  removeItem(key) {
    this.data.delete(key);
  }
  key(i) {
    return [...this.data.keys()][i] ?? null;
  }
  clear() {
    this.data.clear();
  }
};
var storage = new MemoryStorage();
Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
var report = { date: (/* @__PURE__ */ new Date()).toISOString(), scope: "Isolated synthetic code probes + localhost production HTTP; not live-user traffic", checks: {} };
var checks = report.checks;
var originalError = console.error;
console.error = () => {
};
var sample = { ...DEFAULT_OWNER_PROFILE, id: "audit-user", name: "Audit", surname: "Example", fullName: "Audit Example", role: "leader", status: "Pending Approval", executiveBiography: "Keep this biography", cohort: "Audit cohort", assignedCenter: "Damascus", churchOrMinistry: "Audit ministry", assignedMinistry: "Audit mission", assignedProfileIds: ["audit-target"], leadershipPhilosophy: { philosophy: "Keep this" }, closedPersonalReflection: { reflectionNotes: "Keep this reflection" }, assessments: { discDescription: "Keep this assessment" }, leaderOfTheMonthBadges: [{ id: "badge", city: "Damascus", monthYear: "August 2026", isCurrent: true }], isCurrentLeaderOfTheMonth: true };
saveProfilesToStorage("audit-profiles", [sample]);
var restored = loadProfilesFromStorage("audit-profiles", [])[0];
checks.fieldsLostOnReload = Object.keys(sample).filter((key) => !(key in restored));
checks.unassignedGroupAfterReload = loadProfilesFromStorage("audit-profiles", [sample]).length;
storage.setItem("audit-profiles", JSON.stringify([{ ...sample, group: "" }]));
checks.unassignedGroupAfterReload = loadProfilesFromStorage("audit-profiles", [])[0].group;
storage.setItem("audit-profiles", JSON.stringify([sample, null]));
checks.oneMalformedRecord = { inputValidRecords: 1, restoredValidRecords: loadProfilesFromStorage("audit-profiles", []).length };
checks.legacyAdminPasswordAccepted = validateOwnerOrAdminCredentials("admin", "admin");
checks.ownerPasswordWithWrongIdentifierAccepted = validateOwnerOrAdminCredentials("unrelated-user", "ownerleap");
storage.setItem(AUTH_SESSION_KEY, JSON.stringify({ profileId: "does-not-exist", role: "master_admin", isAdmin: true }));
checks.forgedSessionAccepted = getCurrentSession()?.isAdmin === true;
storage.clear();
var reg = registerNewAccount({ email: "audit@example.invalid", username: "audit-only", password: "Audit-only-Password", name: "Audit", surname: "Example", fullName: "Audit Example", role: "volunteer", city: "Damascus" });
checks.rawStoredPasswordMatches = JSON.parse(storage.getItem(AUTH_ACCOUNTS_KEY)).some((x) => x.id === reg.account?.id && x.password === "Audit-only-Password");
checks.pendingVolunteerLogin = authenticateUser("audit-only", "Audit-only-Password").session?.status;
checks.pendingVolunteerCanVisitOthers = canUserVisitProfile("volunteer", reg.account?.id, "unrelated-profile", []);
updateAccountStatus(reg.account.id, "Rejected");
checks.rejectedAccountCanLogin = authenticateUser("audit-only", "Audit-only-Password").success;
checks.unscopedCenterAdminCanAdjustAttendance = canRoleAdjustAttendance("system_admin");
checks.sameNameSlugCollision = getProfileSlug({ ...sample, id: "a" }) === getProfileSlug({ ...sample, id: "b" });
checks.arabicSlugA = getProfileSlug({ ...sample, name: "\u0623\u062D\u0645\u062F", surname: "\u062E\u0627\u0644\u062F" });
checks.arabicSlugB = getProfileSlug({ ...sample, name: "\u0633\u0627\u0645\u064A", surname: "\u062D\u0633\u0646" });
storage.failWrites = true;
checks.accountCreationReportsSuccessOnWriteFailure = registerNewAccount({ email: "quota@example.invalid", username: "quota-only", password: "Audit-only-Password", name: "Quota", surname: "Example", fullName: "Quota Example", role: "leader", city: "Damascus" }).success;
storage.failWrites = false;
checks.oversizePhotoReplaced = sanitizeHomePhotos([{ id: "test", url: "data:image/png;base64," + "A".repeat(120001) }])[0].url.startsWith("https://images.unsplash.com/");
var reflection = { ...sample, personalIdentity: void 0, personalReflection: { whoAmI: "a", currentAreaOfLeadership: "b", leadershipEvolution: "c", personalValuesTest: "d", distinguishingTraits: "e" } };
saveProfilesToStorage("audit-reflection", [reflection]);
checks.completenessBeforeAndAfterReload = { before: calculateProfileCompleteness(reflection), after: calculateProfileCompleteness(loadProfilesFromStorage("audit-reflection", [])[0]) };
console.error = originalError;
report.bundle = fs.readdirSync("dist/assets").map((file) => {
  const data = fs.readFileSync("dist/assets/" + file);
  return { file, bytes: data.length, gzipBytes: gzipSync(data).length };
});
report.http = [];
for (const path of ["/", "/api/health", "/api/missing", "/missing-page", "/server.cjs", "/server.cjs.map"]) {
  const response2 = await fetch("http://localhost:4173" + path);
  await response2.arrayBuffer();
  report.http.push({ path, status: response2.status, headers: Object.fromEntries(response2.headers) });
}
var jsFile = report.bundle.find((entry) => entry.bytes > 1e6).file;
var response = await fetch("http://localhost:4173/assets/" + jsFile, { headers: { "Accept-Encoding": "gzip, br" } });
await response.arrayBuffer();
report.assetHeaders = Object.fromEntries(response.headers);
report.latency = [];
for (const path of ["/api/health", "/"]) {
  await (await fetch("http://localhost:4173" + path)).arrayBuffer();
  const samples = [];
  for (let n = 0; n < 30; n++) {
    const start = performance.now();
    await (await fetch("http://localhost:4173" + path)).arrayBuffer();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  report.latency.push({ path, samples: 30, concurrency: 1, medianMs: samples[15], p95Ms: samples[28] });
}
report.dataSizes = [100, 1e3, 1e4].map((count) => {
  const list = Array.from({ length: count }, (_, i) => ({ ...sample, id: "audit-" + i }));
  const start = performance.now();
  const json = JSON.stringify(list);
  return { count, utf8Bytes: Buffer.byteLength(json), stringifyMs: performance.now() - start };
});
fs.writeFileSync("audit/verification-results.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
var lock = JSON5.parse(fs.readFileSync("bun.lock", "utf8"));
var packages = {};
for (const entry of Object.values(lock.packages)) {
  const spec = entry[0];
  const at = spec.lastIndexOf("@");
  const name = spec.slice(0, at), version = spec.slice(at + 1);
  packages[name] ??= [];
  if (!packages[name].includes(version)) packages[name].push(version);
}
try {
  const auditResponse = await fetch("https://registry.npmjs.org/-/npm/v1/security/advisories/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(packages), signal: AbortSignal.timeout(2e4) });
  const advisories = await auditResponse.json();
  fs.writeFileSync("audit/dependency-advisories.json", JSON.stringify({ date: (/* @__PURE__ */ new Date()).toISOString(), status: auditResponse.status, packageNamesQueried: Object.keys(packages).length, advisories }, null, 2));
  console.log("DEPENDENCY_ADVISORIES", JSON.stringify(advisories));
} catch (error) {
  console.log("DEPENDENCY_AUDIT_UNAVAILABLE", String(error));
}
