import React, { useState } from 'react';

import { LeaderProfile, SiteSettings, ContactUsDetails, AvatarStyle } from '../types';
import { formatYouTubeEmbedUrl, DEFAULT_SITE_SETTINGS } from '../data/defaultSettings';
import { GhostAvatar, AVATAR_STYLE_OPTIONS, getActiveAvatarStyle, setActiveAvatarStyle } from './GhostAvatar';
import { useLanguage } from '../context/LanguageContext';
import { compressImage } from '../utils/imageCompressor';
import type { useAdminQuotes } from './useAdminQuotes';

type QuotesController = ReturnType<typeof useAdminQuotes>;

/**
 * The Pages & Content tab of the administration suite.
 *
 * Split out of AdminApprovalView, which had grown past three thousand lines — a file
 * where nothing could be tested in isolation and a merge conflict was effectively
 * unresolvable. This tab was the clean seam: nineteen pieces of state and nine handlers
 * were used by nothing else in that file, so they moved with the markup instead of being
 * threaded back through props.
 *
 * Two things deliberately stay with the parent. The tab selection, because the parent
 * draws the tab bar, so `contentSubTab` arrives as a prop. And the quotes state, because
 * that same tab bar shows a live count of quotes — the hook owns it and both consumers
 * read from there rather than keeping two copies in step.
 */
export interface AdminContentPanelProps {
  siteSettings: SiteSettings;
  onUpdateSiteSettings: (settings: SiteSettings) => void;
  contentSubTab: string;
  quotes: QuotesController;
}

export const AdminContentPanel: React.FC<AdminContentPanelProps> = ({
  siteSettings,
  onUpdateSiteSettings,
  contentSubTab,
  quotes,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const {
    quotesList,
    newQuoteText, setNewQuoteText,
    newQuoteAuthor, setNewQuoteAuthor,
    newQuoteCategory, setNewQuoteCategory,
    newQuoteIsBiblical, setNewQuoteIsBiblical,
    editingQuote, setEditingQuote,
    quoteToDelete, setQuoteToDelete,
    showResetQuotesConfirm, setShowResetQuotesConfirm,
    quotesSavedNotice,
    quoteSearch, setQuoteSearch,
    handleAddQuote,
    handleUpdateQuote,
    confirmDeleteQuote,
    confirmResetQuotesToDefault,
  } = quotes;

  const [welcomeTitle, setWelcomeTitle] = useState(siteSettings.homeWelcomeTitle || '');
  const [welcomeSubtitle, setWelcomeSubtitle] = useState(siteSettings.homeWelcomeSubtitle || '');
  const [welcomeMessage, setWelcomeMessage] = useState(siteSettings.homeWelcomeMessage || '');
  const [welcomeTitleAr, setWelcomeTitleAr] = useState(siteSettings.homeWelcomeTitleAr || '');
  const [welcomeSubtitleAr, setWelcomeSubtitleAr] = useState(siteSettings.homeWelcomeSubtitleAr || '');
  const [welcomeMessageAr, setWelcomeMessageAr] = useState(siteSettings.homeWelcomeMessageAr || '');
  const [welcomeSavedNotice, setWelcomeSavedNotice] = useState(false);
  const [photosList, setPhotosList] = useState(siteSettings.homePhotos || []);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoTitle, setNewPhotoTitle] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [videoInput, setVideoInput] = useState(siteSettings.videoUrl);
  const [videoSavedNotice, setVideoSavedNotice] = useState(false);
  const [aboutUsForm, setAboutUsForm] = useState(siteSettings.aboutUs);
  const [aboutUsSavedNotice, setAboutUsSavedNotice] = useState(false);
  const [contactUsForm, setContactUsForm] = useState<ContactUsDetails>(
    () => siteSettings.contactUs || DEFAULT_SITE_SETTINGS.contactUs!
  );
  const [contactUsSavedNotice, setContactUsSavedNotice] = useState(false);
  const [selectedAvatarStyle, setSelectedAvatarStyle] = useState<AvatarStyle>(
    () => siteSettings.defaultAvatarStyle || getActiveAvatarStyle()
  );
  const [avatarStyleSavedNotice, setAvatarStyleSavedNotice] = useState(false);

  const handleSaveVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatYouTubeEmbedUrl(videoInput);
    onUpdateSiteSettings({
      ...siteSettings,
      videoUrl: formatted,
    });
    setVideoInput(formatted);
    setVideoSavedNotice(true);
    setTimeout(() => setVideoSavedNotice(false), 3000);
  };

  const handleSaveAboutUs = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSiteSettings({
      ...siteSettings,
      aboutUs: aboutUsForm,
    });
    setAboutUsSavedNotice(true);
    setTimeout(() => setAboutUsSavedNotice(false), 3000);
  };

  const handleSaveContactUs = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSiteSettings({
      ...siteSettings,
      contactUs: contactUsForm,
    });
    setContactUsSavedNotice(true);
    setTimeout(() => setContactUsSavedNotice(false), 3000);
  };

  const handleSaveAvatarStyle = (style: AvatarStyle) => {
    setSelectedAvatarStyle(style);
    setActiveAvatarStyle(style);
    onUpdateSiteSettings({
      ...siteSettings,
      defaultAvatarStyle: style,
    });
    setAvatarStyleSavedNotice(true);
    setTimeout(() => setAvatarStyleSavedNotice(false), 3000);
  };

  const handlePillarChange = (index: number, field: 'title' | 'description' | 'icon', value: string) => {
    const updatedPillars = [...aboutUsForm.pillars];
    updatedPillars[index] = { ...updatedPillars[index], [field]: value };
    setAboutUsForm({ ...aboutUsForm, pillars: updatedPillars });
  };

  const handleSaveWelcomeMessage = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSiteSettings({
      ...siteSettings,
      homeWelcomeTitle: welcomeTitle,
      homeWelcomeSubtitle: welcomeSubtitle,
      homeWelcomeMessage: welcomeMessage,
      homeWelcomeTitleAr: welcomeTitleAr,
      homeWelcomeSubtitleAr: welcomeSubtitleAr,
      homeWelcomeMessageAr: welcomeMessageAr,
    });
    setWelcomeSavedNotice(true);
    setTimeout(() => setWelcomeSavedNotice(false), 3000);
  };

  const handleAddPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhotoUrl.trim()) {
      alert('Please enter an image URL or upload an image file.');
      return;
    }
    const newPhoto = {
      id: `hp-${Date.now()}`,
      url: newPhotoUrl.trim(),
      title: newPhotoTitle.trim() || 'LEAP Highlight',
      caption: newPhotoCaption.trim() || '',
    };
    const updatedPhotos = [...photosList, newPhoto];
    setPhotosList(updatedPhotos);
    onUpdateSiteSettings({
      ...siteSettings,
      homePhotos: updatedPhotos,
    });
    setNewPhotoUrl('');
    setNewPhotoTitle('');
    setNewPhotoCaption('');
  };

  const handleDeletePhoto = (photoId: string) => {
    if (confirm('Delete this photo from the home page gallery?')) {
      const updatedPhotos = photosList.filter((p) => p.id !== photoId);
      setPhotosList(updatedPhotos);
      onUpdateSiteSettings({
        ...siteSettings,
        homePhotos: updatedPhotos,
      });
    }
  };

  const handlePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedBase64 = await compressImage(file, 900, 600, 0.75);
        if (compressedBase64) {
          setNewPhotoUrl(compressedBase64);
          if (!newPhotoTitle) {
            setNewPhotoTitle(file.name.replace(/\.[^/.]+$/, ''));
          }
        }
      } catch (err) {
        console.warn('Failed to compress home photo:', err);
      }
    }
  };

  return (
    <>
      {/* GROUP 3 - SUB-TAB: LEADERSHIP QUOTES MANAGEMENT */}
      {contentSubTab === 'quotes' && (
        <div className="space-y-8 animate-fade-in">
          {/* Header */}
          <div className="bg-white p-6 rounded-2xl border border-[#073D55]/15 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">format_quote</span>
                <span>Manage Leadership & Scripture Quotes</span>
              </h2>
              <p className="text-xs text-[#778C8E] mt-1">
                Add, edit, or remove quotes displayed in the homepage reflections slider.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowResetQuotesConfirm(true)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-[#073D55] border border-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base text-amber-600">restart_alt</span>
                <span>Restore Default Quotes</span>
              </button>
            </div>
          </div>

          {quotesSavedNotice && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center gap-2 text-emerald-800 text-xs font-bold animate-fade-in">
              <span aria-hidden="true" className="material-symbols-outlined text-emerald-600">check_circle</span>
              <span>Quotes library updated! Changes are live on the homepage slider.</span>
            </div>
          )}

          {/* CONFIRM DELETE MODAL */}
          {quoteToDelete && (
            <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4 animate-scale-up">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                  <span aria-hidden="true" className="material-symbols-outlined text-2xl">delete_forever</span>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-base">
                    Delete Quote?
                  </h3>
                  <p className="text-xs text-slate-600 font-serif italic line-clamp-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    "{quoteToDelete.quote}"
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Are you sure you want to remove this quote by <span className="font-bold text-[#073D55]">{quoteToDelete.author}</span> from the leadership quotes library?
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setQuoteToDelete(null)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmDeleteQuote}
                    className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">delete</span>
                    <span>Confirm Delete</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CONFIRM RESET DEFAULT QUOTES MODAL */}
          {showResetQuotesConfirm && (
            <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-amber-200 space-y-4 animate-scale-up">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                  <span aria-hidden="true" className="material-symbols-outlined text-2xl">restart_alt</span>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-base">
                    Restore Default Quotes?
                  </h3>
                  <p className="text-xs text-slate-600">
                    This will replace your custom edits and reset the quotes library back to the original default collection (13 quotes).
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowResetQuotesConfirm(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmResetQuotesToDefault}
                    className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#073D55] bg-amber-400 hover:bg-amber-300 rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">restart_alt</span>
                    <span>Restore Defaults</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ADD NEW QUOTE FORM */}
          <div className="bg-white p-6 rounded-2xl border border-[#073D55]/15 shadow-sm space-y-4">
            <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] flex items-center gap-2 border-b border-slate-100 pb-3">
              <span aria-hidden="true" className="material-symbols-outlined text-amber-500">add_circle</span>
              <span>Add New Quote</span>
            </h3>

            <form onSubmit={handleAddQuote} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#073D55] mb-1">
                  Quote Text <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={newQuoteText}
                  onChange={(e) => setNewQuoteText(e.target.value)}
                  placeholder="e.g., A leader is one who knows the way, goes the way, and shows the way."
                  className="w-full p-3 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#073D55] mb-1">
                    Author / Citation <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newQuoteAuthor}
                    onChange={(e) => setNewQuoteAuthor(e.target.value)}
                    placeholder="e.g., John C. Maxwell or (Mark 10:43-44, NIV)"
                    className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#073D55] mb-1">
                    Category Tag
                  </label>
                  <input
                    type="text"
                    value={newQuoteCategory}
                    onChange={(e) => setNewQuoteCategory(e.target.value)}
                    placeholder="e.g., Servant Leadership"
                    className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#073D55] bg-[#F8FCFD] p-2.5 border border-[#073D55]/20 rounded-xl w-full">
                    <input
                      type="checkbox"
                      checked={newQuoteIsBiblical}
                      onChange={(e) => setNewQuoteIsBiblical(e.target.checked)}
                      className="w-4 h-4 text-[#3AA5AF] rounded border-slate-300 focus:ring-[#3AA5AF]"
                    />
                    <span>Biblical Scripture Quote (✝)</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">add</span>
                  <span>Add Quote to Library</span>
                </button>
              </div>
            </form>
          </div>

          {/* EDIT QUOTE MODAL IF EDITING */}
          {editingQuote && (
            <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#073D55]/10 space-y-4 animate-scale-up">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold font-['Cinzel'] text-[#073D55] text-base flex items-center gap-2">
                    <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">edit</span>
                    <span>Edit Quote</span>
                  </h3>
                  <button
                    onClick={() => setEditingQuote(null)}
                    className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer p-1"
                  >
                    &times;
                  </button>
                </div>

                <form onSubmit={handleUpdateQuote} className="space-y-4">
                  <div>
                    <label htmlFor="content-quote" className="block text-xs font-bold text-[#073D55] mb-1">
                      Quote Text <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="content-quote"
                      required
                      rows={3}
                      value={editingQuote.quote}
                      onChange={(e) => setEditingQuote({ ...editingQuote, quote: e.target.value })}
                      className="w-full p-3 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="content-author" className="block text-xs font-bold text-[#073D55] mb-1">
                        Author / Citation <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="content-author"
                        type="text"
                        required
                        value={editingQuote.author}
                        onChange={(e) => setEditingQuote({ ...editingQuote, author: e.target.value })}
                        className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                      />
                    </div>

                    <div>
                      <label htmlFor="content-category" className="block text-xs font-bold text-[#073D55] mb-1">
                        Category Tag
                      </label>
                      <input
                        id="content-category"
                        type="text"
                        value={editingQuote.category}
                        onChange={(e) => setEditingQuote({ ...editingQuote, category: e.target.value })}
                        className="w-full p-2.5 bg-[#F8FCFD] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#073D55] bg-[#F8FCFD] p-2.5 border border-[#073D55]/20 rounded-xl">
                    <input
                      type="checkbox"
                      checked={!!editingQuote.isBiblical}
                      onChange={(e) => setEditingQuote({ ...editingQuote, isBiblical: e.target.checked })}
                      className="w-4 h-4 text-[#3AA5AF] rounded border-slate-300 focus:ring-[#3AA5AF]"
                    />
                    <span>Biblical Scripture Quote (✝)</span>
                  </label>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setQuoteToDelete(editingQuote);
                      }}
                      className="px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-base">delete</span>
                      <span>Delete</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingQuote(null)}
                        className="px-4 py-2 text-xs text-slate-500 hover:text-slate-700 font-bold cursor-pointer rounded-xl hover:bg-slate-100 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-[#3AA5AF] hover:bg-[#48b9c4] text-[#073D55] text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer font-bold shadow-xs transition-all flex items-center gap-1.5"
                      >
                        <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                        <span>Save Changes</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* EXISTING QUOTES LIST */}
          <div className="bg-white p-6 rounded-2xl border border-[#073D55]/15 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">format_list_bulleted</span>
                <span>Active Quotes Library ({quotesList.length})</span>
              </h3>

              <div className="w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Search quotes or authors..."
                  value={quoteSearch}
                  onChange={(e) => setQuoteSearch(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quotesList
                .filter(
                  (q) =>
                    q.quote.toLowerCase().includes(quoteSearch.toLowerCase()) ||
                    q.author.toLowerCase().includes(quoteSearch.toLowerCase()) ||
                    q.category.toLowerCase().includes(quoteSearch.toLowerCase())
                )
                .map((q) => (
                  <div
                    key={q.id}
                    className="p-4 bg-[#F8FCFD] border border-[#073D55]/15 rounded-2xl flex flex-col justify-between space-y-3 relative hover:border-[#3AA5AF] transition-all shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                            q.isBiblical
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-[#3AA5AF]/15 text-[#073D55] border-[#3AA5AF]/30'
                          }`}
                        >
                          {q.isBiblical ? '✝ ' : ''}
                          {q.category}
                        </span>

                        {/* Always visible, crisp action buttons */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingQuote(q)}
                            className="px-2.5 py-1 bg-white hover:bg-[#073D55] text-[#073D55] hover:text-white border border-[#073D55]/20 hover:border-[#073D55] rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                            title="Edit Quote"
                          >
                            <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">edit</span>
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuoteToDelete(q)}
                            className="px-2.5 py-1 bg-white hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                            title="Delete Quote"
                          >
                            <span aria-hidden="true" className="material-symbols-outlined text-sm">delete</span>
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-[#073D55] font-serif leading-relaxed pt-1">
                        "{q.quote}"
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#073D55]/10 flex items-center justify-between text-[11px] font-bold text-amber-900">
                      <span>— {q.author}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: HOME PAGE & LEADER OF THE MONTH MANAGEMENT */}
      {contentSubTab === 'home-content' && (
        <div className="space-y-8 animate-fade-in">

          {/* 1. Welcoming Phrase Settings */}
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#073D55]/10 pb-4">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">edit_note</span>
                  <span>Landing Page Welcoming Text</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  Customize the title, badge subtitle, and welcoming message displayed on the Home Landing Page.
                </p>
              </div>

              {welcomeSavedNotice && (
                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">check_circle</span>
                  <span>Welcoming Text Saved!</span>
                </span>
              )}
            </div>

            <form onSubmit={handleSaveWelcomeMessage} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  Welcoming Subtitle Badge
                </label>
                <input
                  type="text"
                  value={welcomeSubtitle}
                  onChange={(e) => setWelcomeSubtitle(e.target.value)}
                  placeholder="e.g., Christian Hope Center • Empowering Syrian Leaders"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs font-bold text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  Main Welcoming Title
                </label>
                <input
                  type="text"
                  value={welcomeTitle}
                  onChange={(e) => setWelcomeTitle(e.target.value)}
                  placeholder="e.g., Empowering Christian Leaders for Syria"
                  className="w-full p-2.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-sm font-bold text-[#073D55] font-['Cinzel'] focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-1">
                  Welcoming Phrase / Message Body
                </label>
                <textarea
                  rows={4}
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  placeholder="Write a welcoming message introducing the program..."
                  className="w-full p-3 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs text-[#073D55] leading-relaxed focus:outline-none focus:border-[#3AA5AF]"
                />
              </div>

              <fieldset dir="rtl" className="space-y-3 rounded-2xl border border-[#3AA5AF]/30 bg-[#F4FAFC] p-4">
                <legend className="px-2 text-xs font-bold text-[#073D55]">المحتوى العربي للصفحة الرئيسية</legend>
                <label htmlFor="content-welcome-subtitle-ar" className="block text-xs font-bold text-[#073D55]">الشارة العربية
                  <input type="text" value={welcomeSubtitleAr} onChange={e=>setWelcomeSubtitleAr(e.target.value)} className="mt-1 w-full p-2.5 bg-white border border-[#073D55]/20 rounded-xl text-xs" />
                    id="content-welcome-subtitle-ar"
                </label>
                <label htmlFor="content-welcome-title-ar" className="block text-xs font-bold text-[#073D55]">العنوان العربي
                  <input type="text" value={welcomeTitleAr} onChange={e=>setWelcomeTitleAr(e.target.value)} className="mt-1 w-full p-2.5 bg-white border border-[#073D55]/20 rounded-xl text-sm font-bold" />
                    id="content-welcome-title-ar"
                </label>
                <label htmlFor="content-welcome-message-ar" className="block text-xs font-bold text-[#073D55]">رسالة الترحيب العربية
                  <textarea rows={4} value={welcomeMessageAr} onChange={e=>setWelcomeMessageAr(e.target.value)} className="mt-1 w-full p-3 bg-white border border-[#073D55]/20 rounded-xl text-xs leading-relaxed" />
                    id="content-welcome-message-ar"
                </label>
              </fieldset>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-xs"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                  <span>Save Welcoming Phrase</span>
                </button>
              </div>
            </form>
          </div>


          {/* 3. Landing Page Photos Manager */}
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-[#073D55]/10 pb-4">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">photo_library</span>
                  <span>Manage Home Page Photo Gallery</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  Upload photos or provide image URLs to populate the home page gallery.
                </p>
              </div>
              <span className="text-xs text-[#778C8E] font-bold font-mono bg-[#F4FAFC] px-3 py-1 rounded-lg border">
                {photosList.length} Photos
              </span>
            </div>

            {/* Add Photo Form */}
            <form onSubmit={handleAddPhoto} className="bg-[#F4FAFC] p-4 rounded-xl border border-[#073D55]/10 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#073D55]">Add New Gallery Photo</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label htmlFor="content-new-photo-url" className="block text-[10px] font-bold text-[#778C8E] uppercase mb-1">Image URL or Upload File</label>
                  <div className="flex gap-2">
                    <input
                      id="content-new-photo-url"
                      type="text"
                      placeholder="Paste image URL (https://...)"
                      value={newPhotoUrl}
                      onChange={(e) => setNewPhotoUrl(e.target.value)}
                      className="flex-1 p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-mono text-[#073D55]"
                    />
                    <label className="px-3 py-2 bg-[#052B3C] text-white text-xs font-bold rounded-lg cursor-pointer hover:bg-[#073D55] flex items-center gap-1 shrink-0">
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">upload_file</span>
                      <span>Upload</span>
                      <input type="file" accept="image/*" onChange={handlePhotoFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <div>
                  <label htmlFor="content-new-photo-title" className="block text-[10px] font-bold text-[#778C8E] uppercase mb-1">Title</label>
                  <input
                    id="content-new-photo-title"
                    type="text"
                    placeholder="Photo Title"
                    value={newPhotoTitle}
                    onChange={(e) => setNewPhotoTitle(e.target.value)}
                    className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs font-bold text-[#073D55]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="content-new-photo-caption" className="block text-[10px] font-bold text-[#778C8E] uppercase mb-1">Caption / Description</label>
                <input
                  id="content-new-photo-caption"
                  type="text"
                  placeholder="Optional caption describing the event or activity"
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                  className="w-full p-2 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] text-xs font-extrabold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-sm">add_photo_alternate</span>
                  <span>Add Photo to Home Gallery</span>
                </button>
              </div>
            </form>

            {/* Photo List Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {photosList.map((photo) => (
                <div key={photo.id} className="bg-[#F4FAFC] p-3 rounded-xl border border-[#073D55]/10 relative group">
                  <div className="w-full h-36 rounded-lg overflow-hidden bg-black mb-2">
                    <img src={photo.url} alt={photo.title || 'Gallery'} className="w-full h-full object-cover" />
                  </div>
                  <h4 className="font-bold text-xs text-[#073D55] truncate">{photo.title || 'Untitled Photo'}</h4>
                  <p className="text-[11px] text-[#778C8E] truncate">{photo.caption || 'No caption'}</p>

                  <button
                    onClick={() => handleDeletePhoto(photo.id)}
                    className="absolute top-4 right-4 w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-700 shadow-sm"
                    title="Delete Photo"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* GROUP 3 - SUB-TAB: VIDEO OVERVIEW SETTINGS */}
      {contentSubTab === 'video' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="mb-6 pb-4 border-b border-[#073D55]/10">
              <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">play_circle</span>
                <span>Change Embedded Program Video</span>
              </h2>
              <p className="text-xs text-[#778C8E] mt-0.5">
                Update the video link displayed on the main "Meet the Leaders" page. Paste any YouTube video link or embed code.
              </p>
            </div>

            <form onSubmit={handleSaveVideo} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-[#073D55] uppercase tracking-wider mb-2">
                  YouTube Video Link or Embed URL
                </label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={videoInput}
                    onChange={(e) => setVideoInput(e.target.value)}
                    placeholder="e.g. https://www.youtube.com/watch?v=7s0jhebp-3A"
                    className="flex-1 p-3 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs font-mono text-[#073D55] focus:outline-none focus:border-[#3AA5AF]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-xs"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                    <span>Save Video URL</span>
                  </button>
                </div>
                {videoSavedNotice && (
                  <p className="text-xs font-bold text-emerald-600 mt-2 flex items-center gap-1">
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">check_circle</span>
                    <span>Video URL updated successfully! It is now live on the Meet tab.</span>
                  </p>
                )}
              </div>

              {/* Live Preview Container */}
              <div className="mt-6">
                <h3 className="text-xs font-bold text-[#073D55] uppercase tracking-wider mb-3">
                  Video Embed Preview:
                </h3>
                <div className="bg-black/90 rounded-2xl overflow-hidden aspect-video w-full max-w-3xl border border-[#073D55]/20 shadow-lg">
                  <iframe
                    src={formatYouTubeEmbedUrl(videoInput)}
                    title="YouTube video player preview"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="w-full h-full border-0 block"
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: ABOUT US CONTENT EDITOR */}
      {contentSubTab === 'about-us' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#073D55]/10">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">edit_note</span>
                  <span>Edit About Us Page Details</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  Customize text sections, program briefs, core philosophy quote, and pillars shown on the public About Us view.
                </p>
              </div>

              <button
                onClick={handleSaveAboutUs}
                className="px-6 py-2.5 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-xs"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                <span>Save All Changes</span>
              </button>
            </div>

            {aboutUsSavedNotice && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3 rounded-xl mb-6 text-xs font-bold flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">check_circle</span>
                <span>About Us content saved successfully! Changes are live on the About Us page.</span>
              </div>
            )}

            <form onSubmit={handleSaveAboutUs} className="space-y-6">
              {/* Hero Banner Section */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  1. Hero Banner
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="content-hero-title" className="block text-xs font-bold text-[#073D55] mb-1">Page Title</label>
                    <input
                      id="content-hero-title"
                      type="text"
                      value={aboutUsForm.heroTitle}
                      onChange={(e) => setAboutUsForm({ ...aboutUsForm, heroTitle: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="content-hero-subtitle" className="block text-xs font-bold text-[#073D55] mb-1">Tagline / Subtitle</label>
                    <input
                      id="content-hero-subtitle"
                      type="text"
                      value={aboutUsForm.heroSubtitle}
                      onChange={(e) => setAboutUsForm({ ...aboutUsForm, heroSubtitle: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:border-[#3AA5AF]"
                    />
                  </div>
                </div>
              </div>

              {/* Program Brief */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  2. Program Brief
                </h3>
                <div>
                  <label htmlFor="content-program-brief-title" className="block text-xs font-bold text-[#073D55] mb-1">Section Title</label>
                  <input
                    id="content-program-brief-title"
                    type="text"
                    value={aboutUsForm.programBriefTitle}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, programBriefTitle: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF] mb-3"
                  />
                  <label htmlFor="content-program-brief-text" className="block text-xs font-bold text-[#073D55] mb-1">Program Brief Description</label>
                  <textarea
                    id="content-program-brief-text"
                    rows={3}
                    value={aboutUsForm.programBriefText}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, programBriefText: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Systematic Growth */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  3. Systematic Space for Growth
                </h3>
                <div>
                  <label htmlFor="content-growth-title" className="block text-xs font-bold text-[#073D55] mb-1">Section Title</label>
                  <input
                    id="content-growth-title"
                    type="text"
                    value={aboutUsForm.growthTitle}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, growthTitle: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF] mb-3"
                  />
                  <label htmlFor="content-growth-text" className="block text-xs font-bold text-[#073D55] mb-1">Growth Description</label>
                  <textarea
                    id="content-growth-text"
                    rows={3}
                    value={aboutUsForm.growthText}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, growthText: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Core Philosophy Quote */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  4. Core Philosophy Callout Quote
                </h3>
                <div>
                  <textarea
                    aria-label={isAr ? 'اقتباس الفلسفة' : 'Philosophy quote'}
                    rows={3}
                    value={aboutUsForm.philosophyQuote}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, philosophyQuote: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Platform & Objective */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-3">
                  <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                    5. The Platform Section
                  </h3>
                  <input
                    type="text"
                    aria-label={isAr ? 'عنوان قسم المنصة' : 'Platform section title'}
                    value={aboutUsForm.platformTitle}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, platformTitle: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF]"
                  />
                  <textarea
                    aria-label={isAr ? 'نص قسم المنصة' : 'Platform section text'}
                    rows={4}
                    value={aboutUsForm.platformText}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, platformText: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>

                <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-3">
                  <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                    6. Our Objective Section
                  </h3>
                  <input
                    type="text"
                    aria-label={isAr ? 'عنوان قسم الهدف' : 'Objective section title'}
                    value={aboutUsForm.objectiveTitle}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, objectiveTitle: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF]"
                  />
                  <textarea
                    aria-label={isAr ? 'نص قسم الهدف' : 'Objective section text'}
                    rows={4}
                    value={aboutUsForm.objectiveText}
                    onChange={(e) => setAboutUsForm({ ...aboutUsForm, objectiveText: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Key Pillars */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider">
                  7. Key Pillars of LEAP (Sidebar Pillars)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {aboutUsForm.pillars.map((pillar, idx) => (
                    <div key={pillar.id || idx} className="bg-white p-3.5 rounded-lg border border-[#073D55]/15 space-y-2">
                      <div className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={pillar.icon}
                          onChange={(e) => handlePillarChange(idx, 'icon', e.target.value)}
                          placeholder="Icon (e.g. psychology)"
                          className="w-28 p-1.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded text-xs font-mono"
                          title="Google Material Symbol Name"
                        />
                        <input
                          type="text"
                          value={pillar.title}
                          onChange={(e) => handlePillarChange(idx, 'title', e.target.value)}
                          placeholder="Pillar Title"
                          className="flex-1 p-1.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded text-xs font-bold text-[#073D55]"
                        />
                      </div>
                      <input
                        type="text"
                        value={pillar.description}
                        onChange={(e) => handlePillarChange(idx, 'description', e.target.value)}
                        placeholder="Pillar Description"
                        className="w-full p-1.5 bg-[#F4FAFC] border border-[#073D55]/20 rounded text-xs text-[#778C8E]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-sm"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                  <span>Save All About Us Details</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: CONTACT US & EXTERNAL LINKS EDITING */}
      {contentSubTab === 'contact-us' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6 pb-4 border-b border-[#073D55]/10">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">contact_support</span>
                  <span>{isAr ? 'تعديل محتوى "اتصل بنا" والروابط الرسمية' : 'Edit Contact Us & Official Links'}</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  {isAr
                    ? 'تخصيص معلومات التواصل المنبثقة، أرقام الواتساب، البريد، وروابط المواقع الرسمية.'
                    : 'Customize popup modal details, contact channels, email, and portal URLs across the LEAP platform.'}
                </p>
              </div>

              <button
                onClick={handleSaveContactUs}
                className="px-6 py-2.5 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-xs shrink-0 cursor-pointer"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                <span>{isAr ? 'حفظ التعديلات' : 'Save All Changes'}</span>
              </button>
            </div>

            {contactUsSavedNotice && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3.5 rounded-xl mb-6 text-xs font-bold flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">check_circle</span>
                <span>
                  {isAr
                    ? 'تم حفظ معلومات التواصل بنجاح وتحديث النافذة المنبثقة مباشرة!'
                    : 'Contact Us settings saved successfully! Changes are live across the popup modal.'}
                </span>
              </div>
            )}

            <form onSubmit={handleSaveContactUs} className="space-y-6">
              {/* Header Details */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">title</span>
                  <span>1. {isAr ? 'عنوان النافذة والوصف الترحيبي' : 'Modal Title & Brief'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="content-title" className="block text-xs font-bold text-[#073D55] mb-1">
                      {isAr ? 'عنوان النافذة (Modal Title)' : 'Modal Header Title'}
                    </label>
                    <input
                      id="content-title"
                      type="text"
                      value={contactUsForm.title}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, title: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-bold focus:border-[#3AA5AF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="content-subtitle" className="block text-xs font-bold text-[#073D55] mb-1">
                      {isAr ? 'العنوان الفرعي' : 'Subtitle / Tagline'}
                    </label>
                    <input
                      id="content-subtitle"
                      type="text"
                      value={contactUsForm.subtitle}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, subtitle: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:border-[#3AA5AF]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="content-description" className="block text-xs font-bold text-[#073D55] mb-1">
                    {isAr ? 'النص التوضيحي للرسائل' : 'Introductory / Welcome Description'}
                  </label>
                  <textarea
                    id="content-description"
                    rows={2}
                    value={contactUsForm.description}
                    onChange={(e) => setContactUsForm({ ...contactUsForm, description: e.target.value })}
                    className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] leading-relaxed focus:border-[#3AA5AF]"
                  />
                </div>
              </div>

              {/* Direct Communication Channels */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">connect_without_contact</span>
                  <span>2. {isAr ? 'قنوات التواصل المباشرة' : 'Direct Channels'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="content-email" className="block text-xs font-bold text-[#073D55] mb-1 flex items-center gap-1.5">
                      <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">mail</span>
                      <span>{isAr ? 'البريد الإلكتروني' : 'Official Contact Email'}</span>
                    </label>
                    <input
                      id="content-email"
                      type="email"
                      value={contactUsForm.email}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, email: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-mono focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div>
                    <label htmlFor="content-phone-whatsapp" className="block text-xs font-bold text-[#073D55] mb-1 flex items-center gap-1.5">
                      <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">chat</span>
                      <span>{isAr ? 'رقم الواتساب / الهاتف' : 'WhatsApp / Phone Number'}</span>
                    </label>
                    <input
                      id="content-phone-whatsapp"
                      type="text"
                      value={contactUsForm.phoneWhatsapp}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, phoneWhatsapp: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-mono focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div>
                    <label htmlFor="content-address" className="block text-xs font-bold text-[#073D55] mb-1 flex items-center gap-1.5">
                      <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">place</span>
                      <span>{isAr ? 'المقر والموقع' : 'Office Location / Address'}</span>
                    </label>
                    <input
                      id="content-address"
                      type="text"
                      value={contactUsForm.address}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, address: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:border-[#3AA5AF]"
                    />
                  </div>

                  <div>
                    <label htmlFor="content-working-hours" className="block text-xs font-bold text-[#073D55] mb-1 flex items-center gap-1.5">
                      <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">schedule</span>
                      <span>{isAr ? 'ساعات الدوام والعمل' : 'Working Hours / Schedule'}</span>
                    </label>
                    <input
                      id="content-working-hours"
                      type="text"
                      value={contactUsForm.workingHours}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, workingHours: e.target.value })}
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] focus:border-[#3AA5AF]"
                    />
                  </div>
                </div>
              </div>

              {/* External Official Portals */}
              <div className="bg-[#F4FAFC] p-5 rounded-xl border border-[#073D55]/10 space-y-4">
                <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] uppercase tracking-wider flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-base">public</span>
                  <span>3. {isAr ? 'الروابط الخارجية الرسمية (موقع CHC وصفحة LEAP العامة)' : 'Official External Portals & Links'}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">
                      CHC Portal URL (Christian Hope Center)
                    </label>
                    <input
                      type="url"
                      value={contactUsForm.chcWebsiteUrl}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, chcWebsiteUrl: e.target.value })}
                      placeholder="https://www.hcsyria.org"
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-mono focus:border-[#3AA5AF]"
                    />
                    <p className="text-[10px] text-[#778C8E] mt-1">
                      {isAr ? 'يتم فتحه عند الضغط على زر CHC في تذييل الصفحة وفي نافذة التواصل.' : 'Opened when clicking the CHC button in the footer and contact modal.'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#073D55] mb-1">
                      Online LEAP Web Project URL
                    </label>
                    <input
                      type="url"
                      value={contactUsForm.leapPublicUrl}
                      onChange={(e) => setContactUsForm({ ...contactUsForm, leapPublicUrl: e.target.value })}
                      placeholder="https://www.hcsyria.org/projects/leap"
                      className="w-full p-2.5 bg-white border border-[#073D55]/20 rounded-lg text-xs text-[#073D55] font-mono focus:border-[#3AA5AF]"
                    />
                    <p className="text-[10px] text-[#778C8E] mt-1">
                      {isAr ? 'يتم فتحه عند الضغط على "موقع LEAP الإلكتروني" في تذييل الصفحة.' : 'Opened when clicking "Online LEAP Web" in the footer.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3 bg-[#073D55] hover:bg-[#3AA5AF] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-base">save</span>
                  <span>{isAr ? 'حفظ إعدادات التواصل' : 'Save Contact Us Settings'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GROUP 3 - SUB-TAB: AVATAR STYLES & OPTIONS SELECTOR */}
      {contentSubTab === 'avatar-styles' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#073D55]/15 p-6 md:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6 pb-4 border-b border-[#073D55]/10">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-xl text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF]">face</span>
                  <span>{isAr ? 'خيارات وتصميم الرمز الافتراضي (Default Avatar Options)' : 'Default Avatar Design Options'}</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  {isAr
                    ? 'اختر النمط والتصميم الافتراضي المعتمد للذكور والإناث عبر كامل المنصة عندما لا تتوفر صورة شخصية.'
                    : 'Select and preview the default male/female avatar vector style applied across the entire LEAP platform.'}
                </p>
              </div>
            </div>

            {avatarStyleSavedNotice && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3.5 rounded-xl mb-6 text-xs font-bold flex items-center gap-2">
                <span aria-hidden="true" className="material-symbols-outlined text-base">check_circle</span>
                <span>
                  {isAr
                    ? 'تم تطبيق وحفظ نمط الرمز الافتراضي وتحديث كافة الملفات فوراً!'
                    : 'Avatar style selected and applied live across all platform profiles!'}
                </span>
              </div>
            )}

            {/* 2 Simple 2-Color Avatar Style Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
              {AVATAR_STYLE_OPTIONS.map((opt) => {
                const isSelected = selectedAvatarStyle === opt.id;
                return (
                  <div
                    key={opt.id}
                    className={`rounded-2xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#3AA5AF] bg-[#F0F8FA] shadow-md ring-2 ring-[#3AA5AF]/30'
                        : 'border-[#073D55]/15 bg-white hover:border-[#3AA5AF]/50 hover:shadow-xs'
                    }`}
                    onClick={() => handleSaveAvatarStyle(opt.id)}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-xs ${
                              isSelected ? 'bg-[#3AA5AF] text-white' : 'border-2 border-[#778C8E]'
                            }`}
                          >
                            {isSelected && <span aria-hidden="true" className="material-symbols-outlined text-xs font-black">check</span>}
                          </span>
                          <h3 className="font-['Cinzel'] font-bold text-sm text-[#073D55] truncate">
                            {isAr ? opt.nameAr : opt.nameEn}
                          </h3>
                        </div>
                      </div>

                      {/* Color Palette Dots */}
                      <div className="flex items-center gap-1.5 mb-3">
                        <span className="text-[10px] font-bold text-[#778C8E] uppercase tracking-wider mr-1">
                          {opt.colors.length} {isAr ? 'ألوان' : 'Colors'}:
                        </span>
                        {opt.colors.map((c, i) => (
                          <span
                            key={i}
                            className="w-4 h-4 rounded-full border border-black/10 shadow-2xs inline-block"
                            style={{ backgroundColor: c }}
                            title={c}
                          />
                        ))}
                      </div>

                      <p className="text-xs text-[#778C8E] mb-4 leading-relaxed min-h-[36px]">
                        {isAr ? opt.descAr : opt.descEn}
                      </p>

                      {/* Side by side Male & Female preview */}
                      <div className="flex items-center justify-center gap-4 p-3 bg-white/90 rounded-xl border border-[#073D55]/10 mb-4">
                        {/* Male Preview */}
                        <div className="flex flex-col items-center gap-1.5">
                          <div className="w-16 h-16 aspect-square rounded-full overflow-hidden shadow-xs border border-[#3AA5AF]/30">
                            <GhostAvatar gender="Male" styleVariant={opt.id} className="w-full h-full" />
                          </div>
                          <span className="text-[10px] font-bold text-[#073D55]">
                            {isAr ? 'ذكر' : 'Male'}
                          </span>
                        </div>

                        {/* Female Preview */}
                        <div className="flex flex-col items-center gap-1.5">
                          <div className="w-16 h-16 aspect-square rounded-full overflow-hidden shadow-xs border border-[#3AA5AF]/30">
                            <GhostAvatar gender="Female" styleVariant={opt.id} className="w-full h-full" />
                          </div>
                          <span className="text-[10px] font-bold text-[#073D55]">
                            {isAr ? 'أنثى' : 'Female'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSaveAvatarStyle(opt.id);
                      }}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-[#073D55] text-white'
                          : 'bg-[#F4FAFC] text-[#073D55] hover:bg-[#3AA5AF] hover:text-white border border-[#073D55]/15'
                      }`}
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">
                        {isSelected ? 'verified' : 'radio_button_unchecked'}
                      </span>
                      <span>{isSelected ? (isAr ? 'النمط المعتمد' : 'Active') : (isAr ? 'اعتماد هذا النمط' : 'Select')}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

    </>
  );
};
