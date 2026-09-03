import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  ErrorLogEntry,
  ErrorSeverity,
  ErrorCategory,
  getStoredLogs,
  clearLogs,
  subscribeToLogs,
  downloadLogsFile,
  captureError,
  captureWarning,
  captureInfo,
} from '../utils/errorTracker';
import { copyToClipboard } from '../utils/clipboard';

interface ErrorDebugModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ErrorDebugModal: React.FC<ErrorDebugModalProps> = ({ isOpen, onClose }) => {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<ErrorLogEntry[]>([]);
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);

  // Subscribe to live log updates
  useEffect(() => {
    if (!isOpen) return;
    setLogs(getStoredLogs());
    const unsubscribe = subscribeToLogs((updatedLogs) => {
      setLogs(updatedLogs);
    });
    return unsubscribe;
  }, [isOpen]);

  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Filter logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Severity filter
      if (selectedSeverity !== 'all') {
        if (selectedSeverity === 'error' && log.severity !== 'error' && log.severity !== 'fatal') {
          return false;
        }
        if (selectedSeverity !== 'error' && log.severity !== selectedSeverity) {
          return false;
        }
      }

      // Category filter
      if (selectedCategory !== 'all' && log.category !== selectedCategory) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const msgMatch = log.message.toLowerCase().includes(q);
        const stackMatch = log.stack?.toLowerCase().includes(q) || false;
        const catMatch = log.category.toLowerCase().includes(q);
        const contextMatch = log.context ? JSON.stringify(log.context).toLowerCase().includes(q) : false;
        return msgMatch || stackMatch || catMatch || contextMatch;
      }

      return true;
    });
  }, [logs, selectedSeverity, selectedCategory, searchQuery]);

  const handleCopyLogs = async () => {
    try {
      const json = JSON.stringify(logs, null, 2);
      const ok = await copyToClipboard(json);
      if (ok) {
        setCopiedNotification(true);
        setTimeout(() => setCopiedNotification(false), 2000);
      }
    } catch {
      // ignore
    }
  };

  const handleSimulateTestError = () => {
    try {
      throw new Error('Test Diagnostic Exception: Simulated runtime error in application pipeline');
    } catch (err) {
      captureError(err, 'runtime', {
        simulatedBy: 'User from Debug Modal',
        testScenario: 'verification_test',
        currentPath: window.location.pathname,
      });
    }
  };

  const handleSimulateNavWarning = () => {
    captureWarning('Simulated Navigation Warning: Route transition encountered unmapped query param', 'navigation', {
      simulated: true,
      timestamp: new Date().toISOString(),
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-fade-in font-['Be_Vietnam_Pro']">
      <div className="relative w-full max-w-5xl bg-[#0B1724] text-slate-100 rounded-2xl shadow-2xl border border-slate-700/60 flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#08101A] border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <span aria-hidden="true" className="material-symbols-outlined text-xl">terminal</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-wide font-mono">{t('errorDebugModal.leapDiagnosticErrorMonitor')}</h3>
                <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-slate-800 text-slate-300 rounded border border-slate-700">
                  {logs.length} logged
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans">
                {t('errorDebugModal.persistentLocalExceptionTrackingNavigationDiagnostics')} <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-800 text-amber-300 rounded border border-slate-700">Ctrl+Shift+D</kbd>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLogs}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-lg text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-700"
              title={t('errorDebugModal.copyJsonToClipboard')}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-sm">content_copy</span>
              <span>{copiedNotification ? 'Copied!' : 'Copy JSON'}</span>
            </button>

            <button
              onClick={downloadLogsFile}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-lg text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-700"
              title={t('errorDebugModal.downloadLogsAsJsonFile')}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-sm">download</span>
              <span>Download</span>
            </button>

            <button
              onClick={() => {
                if (confirm('Are you sure you want to clear all persistent error logs?')) {
                  clearLogs();
                }
              }}
              className="px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer border border-rose-800/40"
              title={t('errorDebugModal.clearLocalStorageLogs')}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-sm">delete</span>
              <span>Clear</span>
            </button>

            <button aria-label="Close (Esc)"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-slate-700/60 ml-2"
              title="Close (Esc)"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </div>

        {/* Filter & Test Controls Bar */}
        <div className="px-6 py-3 bg-[#0c1622] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Severity Filter Pills */}
            <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800">
              {(['all', 'error', 'warning', 'info'] as const).map((sev) => (
                <button
                  key={sev}
                  onClick={() => setSelectedSeverity(sev)}
                  className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                    selectedSeverity === sev
                      ? 'bg-slate-700 text-white font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sev === 'error' ? 'Errors / Fatal' : sev}
                </button>
              ))}
            </div>

            {/* Category Filter Dropdown */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-slate-900 text-slate-300 border border-slate-800 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-amber-500/50 cursor-pointer"
            >
              <option value="all">{t('errorDebugModal.allCategories')}</option>
              <option value="runtime">Runtime</option>
              <option value="navigation">Navigation</option>
              <option value="profile_load">{t('errorDebugModal.profileLoading')}</option>
              <option value="storage">Storage</option>
              <option value="render">Render / Boundary</option>
              <option value="validation">Validation</option>
            </select>

            {/* Search Input */}
            <div className="relative">
              <span aria-hidden="true" className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-sm">
                search
              </span>
              <input
                type="text"
                placeholder={t('errorDebugModal.searchLogsMessagesStack')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-900 text-slate-200 pl-8 pr-3 py-1 rounded-lg border border-slate-800 text-xs w-48 sm:w-60 focus:outline-none focus:border-amber-500/50"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {/* Diagnostic Test Simulation Buttons */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400 hidden sm:inline">Simulate:</span>
            <button
              onClick={handleSimulateTestError}
              className="px-2.5 py-1 bg-rose-900/30 hover:bg-rose-900/50 text-rose-300 border border-rose-800/40 rounded text-[11px] font-medium transition-colors cursor-pointer"
            >
              + Error
            </button>
            <button
              onClick={handleSimulateNavWarning}
              className="px-2.5 py-1 bg-amber-900/30 hover:bg-amber-900/50 text-amber-300 border border-amber-800/40 rounded text-[11px] font-medium transition-colors cursor-pointer"
            >
              + Warning
            </button>
          </div>
        </div>

        {/* Logs Table / List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filteredLogs.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <span aria-hidden="true" className="material-symbols-outlined text-4xl text-slate-600 mb-2 block">
                check_circle
              </span>
              <p className="text-sm font-semibold text-slate-300">{t('errorDebugModal.noErrorLogsFound')}</p>
              <p className="text-xs text-slate-500 mt-1">
                {logs.length === 0
                  ? 'All application runtime operations and navigation paths are running smoothly.'
                  : 'No logs match your current filter criteria.'}
              </p>
            </div>
          ) : (
            filteredLogs.map((log) => {
  const { t } = useLanguage();
              const isExpanded = expandedLogId === log.id;
              const isFatal = log.severity === 'fatal';
              const isError = log.severity === 'error';
              const isWarning = log.severity === 'warning';

              const badgeColor = isFatal
                ? 'bg-red-500/20 text-red-300 border-red-500/40'
                : isError
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : isWarning
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';

              const timeStr = new Date(log.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });
              const dateStr = new Date(log.timestamp).toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
              });

              return (
                <div
                  key={log.id}
                  className={`rounded-xl border transition-all ${
                    isExpanded
                      ? 'bg-slate-900/90 border-slate-600 shadow-lg'
                      : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Summary Row */}
                  <div
                    onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                    className="p-3.5 flex items-start justify-between gap-3 cursor-pointer select-none"
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {/* Status Tag */}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold border shrink-0 mt-0.5 ${badgeColor}`}
                      >
                        {log.severity}
                      </span>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                            {log.category}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {dateStr} {timeStr}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-slate-200 font-semibold break-words leading-snug">
                          {log.message}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span aria-hidden="true" className="material-symbols-outlined text-slate-500 text-base">
                        {isExpanded ? 'expand_less' : 'expand_more'}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Detail Panel */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-800 text-xs font-mono space-y-3">
                      {/* URL context */}
                      {log.url && (
                        <div>
                          <span className="text-[11px] text-slate-400 font-bold block mb-0.5">{t('errorDebugModal.originUrl')}</span>
                          <div className="p-2 bg-slate-950 rounded text-slate-300 text-[11px] break-all border border-slate-800/80">
                            {log.url}
                          </div>
                        </div>
                      )}

                      {/* Context payload */}
                      {log.context && Object.keys(log.context).length > 0 && (
                        <div>
                          <span className="text-[11px] text-slate-400 font-bold block mb-0.5">Metadata & Context:</span>
                          <pre className="p-2.5 bg-slate-950 rounded text-amber-300/90 text-[11px] overflow-x-auto border border-slate-800/80 leading-relaxed">
                            {JSON.stringify(log.context, null, 2)}
                          </pre>
                        </div>
                      )}

                      {/* Stack Trace */}
                      {log.stack && (
                        <div>
                          <span className="text-[11px] text-slate-400 font-bold block mb-0.5">{t('errorDebugModal.stackTrace')}</span>
                          <pre className="p-2.5 bg-slate-950 rounded text-rose-300/90 text-[11px] overflow-x-auto border border-slate-800/80 leading-relaxed whitespace-pre-wrap max-h-44">
                            {log.stack}
                          </pre>
                        </div>
                      )}

                      {/* Component Stack */}
                      {log.componentStack && (
                        <div>
                          <span className="text-[11px] text-slate-400 font-bold block mb-0.5">{t('errorDebugModal.componentRenderStack')}</span>
                          <pre className="p-2.5 bg-slate-950 rounded text-emerald-300/90 text-[11px] overflow-x-auto border border-slate-800/80 leading-relaxed whitespace-pre-wrap max-h-44">
                            {log.componentStack}
                          </pre>
                        </div>
                      )}

                      {/* Copy specific entry button */}
                      <div className="pt-1 flex justify-end">
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            await copyToClipboard(JSON.stringify(log, null, 2));
                          }}
                          className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-xs">content_copy</span>
                          {t('errorDebugModal.copyThisLog')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Bar */}
        <div className="px-6 py-2.5 bg-[#08101A] border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-sans">
          <span>
            Storage: <strong className="text-slate-200 font-mono">localStorage['leap_error_logs_v1']</strong> {t('errorDebugModal.max80EntriesFifo')}
          </span>
          <span>Press <kbd className="px-1 py-0.5 bg-slate-800 text-amber-300 rounded font-mono text-[10px]">Esc</kbd> {t('errorDebugModal.toClose')}</span>
        </div>

      </div>
    </div>
  );
};
