import React, { ErrorInfo, ReactNode } from 'react';
import { captureError } from '../utils/errorTracker';
import { getTranslation, type Language, type TranslationKey } from '../utils/translations';

/**
 * The boundary is a class component, and it renders precisely when the tree above it has
 * failed — so it reads the chosen language from storage rather than through React context,
 * which may be part of what broke. Storage can throw in a locked-down browser; Arabic is
 * the default the app itself starts from.
 */
const t = (key: TranslationKey): string => {
  let language: Language = 'ar';
  try {
    const saved = localStorage.getItem('leap_language');
    if (saved === 'en' || saved === 'ar') language = saved;
  } catch { /* storage unavailable */ }
  return getTranslation(language, key);
};

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
  onOpenDebugModal?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });

    // Track error in unified error tracker with component stack
    captureError(error, 'render', {
      componentStack: errorInfo.componentStack,
    }, 'fatal');
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[400px] flex items-center justify-center p-6 bg-[#F4FAFC]">
          <div className="max-w-xl w-full bg-white rounded-2xl border border-rose-200 shadow-xl p-8 text-center animate-fade-in font-['Be_Vietnam_Pro']">
            {/* Warning Icon Badge */}
            <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shadow-inner">
              <span aria-hidden="true" className="material-symbols-outlined text-3xl">error</span>
            </div>

            <h2 className="text-2xl font-bold text-[#073D55] font-['Cinzel'] tracking-tight mb-2">
              {this.props.fallbackTitle || t('errorBoundary.somethingWentWrong')}
            </h2>

            <p className="text-sm text-[#778C8E] mb-6 leading-relaxed">
              {t('errorBoundary.weEncounteredAnIssueRenderingThis')}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-5 py-2.5 bg-[#073D55] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#0A5676] transition-colors shadow-sm cursor-pointer flex items-center gap-2"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">refresh</span>
                {t('errorBoundary.tryAgainإعادةالمحاولة')}
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-5 py-2.5 bg-slate-100 text-[#073D55] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-slate-200 transition-colors cursor-pointer flex items-center gap-2"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">home</span>
                {t('errorBoundary.home')}
              </button>

              {this.props.onOpenDebugModal && (
                <button
                  type="button"
                  onClick={this.props.onOpenDebugModal}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-slate-50 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base text-amber-600">terminal</span>
                  {t('errorBoundary.debugLogs')}
                </button>
              )}
            </div>

            {/* Collapsible Error Stack Details */}
            <div className="text-left border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => this.setState((prev) => ({ showDetails: !prev.showDetails }))}
                className="text-xs font-medium text-slate-500 hover:text-slate-700 flex items-center gap-1 cursor-pointer mx-auto"
              >
                <span>{this.state.showDetails ? 'Hide technical details' : 'Show technical details'}</span>
                <span aria-hidden="true" className="material-symbols-outlined text-sm">
                  {this.state.showDetails ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              {this.state.showDetails && (
                <div className="mt-3 p-4 bg-slate-900 text-emerald-400 font-mono text-xs rounded-xl overflow-x-auto max-h-48 border border-slate-800 text-left">
                  <p className="font-bold text-rose-400 mb-1">{this.state.error?.toString()}</p>
                  <pre className="text-[11px] whitespace-pre-wrap leading-relaxed text-slate-300">
                    {this.state.error?.stack || this.state.errorInfo?.componentStack || 'No stack trace available'}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
