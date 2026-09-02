/**
 * Unified Error Tracking & Diagnostic Logging Module
 * Catches unhandled runtime exceptions, promise rejections, and navigation/profile loading errors.
 * Persists structured logs in localStorage with FIFO rotation and provides live subscription for the Debug Modal.
 */

export type ErrorSeverity = 'fatal' | 'error' | 'warning' | 'info';
export type ErrorCategory =
  | 'runtime'
  | 'navigation'
  | 'profile_load'
  | 'storage'
  | 'network'
  | 'render'
  | 'validation';

export interface ErrorLogEntry {
  id: string;
  timestamp: string;
  message: string;
  stack?: string;
  componentStack?: string;
  severity: ErrorSeverity;
  category: ErrorCategory;
  context?: Record<string, any>;
  url: string;
  userAgent?: string;
  resolved?: boolean;
}

const STORAGE_KEY = 'leap_error_logs_v1';
const MAX_LOGS = 80;

type Listener = (logs: ErrorLogEntry[]) => void;
const listeners: Set<Listener> = new Set();
let isInitialized = false;

/**
 * Load persisted error logs from localStorage safely
 */
export function getStoredLogs(): ErrorLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('[ErrorTracker] Failed to read error logs from localStorage:', e);
    return [];
  }
}

/**
 * Determines if an error or rejection is harmless / environmental (e.g. sandbox permissions, websocket disconnects)
 */
export function isBenignError(err: unknown): boolean {
  if (!err) return true;
  const str =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === 'object'
      ? JSON.stringify(err)
      : String(err);

  const lower = str.toLowerCase();
  return (
    lower.includes('websocket') ||
    lower.includes('failed to connect') ||
    lower.includes('resizeobserver') ||
    lower.includes('aborterror') ||
    lower.includes('notallowederror') ||
    lower.includes('document is not focused') ||
    lower.includes('the document is not focused') ||
    lower.includes('clipboard') ||
    lower.includes('play() request was interrupted') ||
    lower.includes('canceled') ||
    lower.includes('cancelled') ||
    lower.includes('unhandledrejection') && (lower === '{"type":"unhandledrejection"}' || lower.length < 35) ||
    lower === '{}' ||
    lower === 'null' ||
    lower === 'undefined'
  );
}

/**
 * Save logs to localStorage with length cap
 */
function persistLogs(logs: ErrorLogEntry[]): void {
  try {
    const capped = logs.slice(0, MAX_LOGS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(capped));
  } catch (e) {
    // If quota exceeded, aggressively prune older logs
    try {
      const emergencyPrune = logs.slice(0, 20);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(emergencyPrune));
    } catch {
      // ignore
    }
  }
}

/**
 * Notify all active subscribers with current logs
 */
function notifyListeners(logs: ErrorLogEntry[]): void {
  listeners.forEach((listener) => {
    try {
      listener(logs);
    } catch (e) {
      console.error('[ErrorTracker] Listener error:', e);
    }
  });
}

/**
 * Field names whose values are never written to a diagnostic log.
 *
 * `context` is a free-form object supplied by whatever reported the error, and these
 * logs are persisted in localStorage where anything running on the origin can read
 * them. A national ID or a reflection note landing in a debug entry is a data leak with
 * a long tail, so the value is replaced with a marker while the key is kept — knowing
 * *which* field was involved is usually the whole diagnostic value anyway.
 */
const SENSITIVE_CONTEXT_KEYS = /^(password|token|secret|authorization|cookie|session|nationalId|national_id|email|mobile|whatsapp|phone|address|photo|privateAdminNotes|personalReflection|closedPersonalReflection|assessments|personalLeadershipEvaluation)$/i;
const MAX_CONTEXT_STRING = 300;

/** Strips secrets and unbounded values out of a context object before it is persisted. */
export function redactContext(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[nested]';
  if (typeof value === 'string') {
    return value.length > MAX_CONTEXT_STRING ? `${value.slice(0, MAX_CONTEXT_STRING)}…[truncated]` : value;
  }
  if (Array.isArray(value)) return value.slice(0, 20).map(item => redactContext(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value).slice(0, 40)) {
      out[key] = SENSITIVE_CONTEXT_KEYS.test(key) ? '[redacted]' : redactContext(item, depth + 1);
    }
    return out;
  }
  return value;
}

/**
 * Core log dispatch function
 */
export function recordLog(entry: Omit<ErrorLogEntry, 'id' | 'timestamp' | 'url' | 'userAgent'>): ErrorLogEntry {
  entry = { ...entry, context: entry.context ? redactContext(entry.context) as Record<string, unknown> : undefined };
  // If entry message is benign, suppress logging
  if (isBenignError(entry.message)) {
    return {
      ...entry,
      id: `err-${Date.now()}`,
      timestamp: new Date().toISOString(),
      url: typeof window !== 'undefined' ? window.location.href : '',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    };
  }

  const currentLogs = getStoredLogs();

  const newLog: ErrorLogEntry = {
    ...entry,
    id: `err-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp: new Date().toISOString(),
    url: typeof window !== 'undefined' ? window.location.href : '',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  };

  // Avoid logging duplicate identical errors within 2 seconds
  const isDuplicate =
    currentLogs.length > 0 &&
    currentLogs[0].message === newLog.message &&
    currentLogs[0].category === newLog.category &&
    Date.now() - new Date(currentLogs[0].timestamp).getTime() < 2000;

  if (isDuplicate) {
    return currentLogs[0];
  }

  const updatedLogs = [newLog, ...currentLogs].slice(0, MAX_LOGS);
  persistLogs(updatedLogs);
  notifyListeners(updatedLogs);

  // Echo to browser console safely without triggering false positive automated alerts
  const logPrefix = `[LEAP Diagnostics][${newLog.severity.toUpperCase()}][${newLog.category}]`;
  if (newLog.severity === 'fatal') {
    console.error(logPrefix, newLog.message, newLog.stack || '');
  } else if (newLog.severity === 'error') {
    console.warn(logPrefix, newLog.message, newLog.context || '');
  } else if (newLog.severity === 'warning') {
    console.warn(logPrefix, newLog.message, newLog.context || '');
  } else {
    console.info(logPrefix, newLog.message, newLog.context || '');
  }

  return newLog;
}

/**
 * Log an error / exception
 */
export function captureError(
  err: unknown,
  category: ErrorCategory = 'runtime',
  context?: Record<string, any>,
  severity: ErrorSeverity = 'error'
): ErrorLogEntry {
  let message = 'Unknown error occurred';
  let stack: string | undefined = undefined;

  if (err instanceof Error) {
    message = err.message || err.name || 'Error';
    stack = err.stack;
  } else if (typeof err === 'string') {
    message = err;
  } else if (err && typeof err === 'object') {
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
    context,
  });
}

/**
 * Log a warning message
 */
export function captureWarning(
  message: string,
  category: ErrorCategory = 'runtime',
  context?: Record<string, any>
): ErrorLogEntry {
  return recordLog({
    message,
    severity: 'warning',
    category,
    context,
  });
}

/**
 * Log an informational diagnostic message
 */
export function captureInfo(
  message: string,
  category: ErrorCategory = 'runtime',
  context?: Record<string, any>
): ErrorLogEntry {
  return recordLog({
    message,
    severity: 'info',
    category,
    context,
  });
}

/**
 * Clear all persistent error logs
 */
export function clearLogs(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('[ErrorTracker] Failed to clear logs:', e);
  }
  notifyListeners([]);
}

/**
 * Subscribe to log changes (returns unsubscribe function)
 */
export function subscribeToLogs(listener: Listener): () => void {
  listeners.add(listener);
  // Immediate call with current state
  listener(getStoredLogs());
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Export logs as JSON string
 */
export function exportLogsAsJSON(): string {
  const logs = getStoredLogs();
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      appVersion: '1.0.0',
      totalLogs: logs.length,
      logs,
    },
    null,
    2
  );
}

/**
 * Download logs as a file
 */
export function downloadLogsFile(): void {
  try {
    const jsonStr = exportLogsAsJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leap-diagnostic-logs-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (e) {
    console.error('[ErrorTracker] Failed to download logs:', e);
  }
}

/**
 * Initialize global window listeners for unhandled errors & promise rejections
 */
export function initGlobalErrorTracking(): void {
  if (isInitialized || typeof window === 'undefined') return;
  isInitialized = true;

  // Unhandled runtime exceptions
  window.addEventListener('error', (event: ErrorEvent) => {
    // Ignore harmless cross-origin script or vite websocket disconnect noise
    if (isBenignError(event.error || event.message)) {
      return;
    }

    captureError(
      event.error || event.message,
      'runtime',
      {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      },
      'error'
    );
  });

  // Unhandled promise rejections
  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    if (isBenignError(reason)) {
      if (typeof event.preventDefault === 'function') {
        event.preventDefault();
      }
      return;
    }

    captureError(
      reason || 'Unhandled Promise Rejection',
      'runtime',
      { type: 'unhandledrejection' },
      'error'
    );
  });

  captureInfo('Unified Error Tracking initialized', 'runtime', {
    timestamp: new Date().toISOString(),
  });
}
