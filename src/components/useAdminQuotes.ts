import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { SiteSettings } from '../types';
import { LEADERSHIP_QUOTES, type QuoteItem } from './QuotesSlider';

interface UseAdminQuotesOptions {
  siteSettings: SiteSettings;
  onUpdateSiteSettings: (settings: SiteSettings) => void;
}

export function useAdminQuotes({ siteSettings, onUpdateSiteSettings }: UseAdminQuotesOptions) {
  const [quotesList, setQuotesList] = useState<QuoteItem[]>(() => siteSettings.quotes ?? LEADERSHIP_QUOTES);
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuoteAuthor, setNewQuoteAuthor] = useState('');
  const [newQuoteCategory, setNewQuoteCategory] = useState('Servant Leadership');
  const [newQuoteIsBiblical, setNewQuoteIsBiblical] = useState(false);
  const [editingQuote, setEditingQuote] = useState<QuoteItem | null>(null);
  const [quoteToDelete, setQuoteToDelete] = useState<QuoteItem | null>(null);
  const [showResetQuotesConfirm, setShowResetQuotesConfirm] = useState(false);
  const [quotesSavedNotice, setQuotesSavedNotice] = useState(false);
  const [quoteSearch, setQuoteSearch] = useState('');
  const noticeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (siteSettings.quotes !== undefined) setQuotesList(siteSettings.quotes);
  }, [siteSettings.quotes]);

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  const showSavedNotice = useCallback(() => {
    window.clearTimeout(noticeTimer.current);
    setQuotesSavedNotice(true);
    noticeTimer.current = window.setTimeout(() => setQuotesSavedNotice(false), 3000);
  }, []);

  const persist = useCallback((quotes: QuoteItem[]) => {
    setQuotesList(quotes);
    onUpdateSiteSettings({ ...siteSettings, quotes });
    showSavedNotice();
  }, [onUpdateSiteSettings, showSavedNotice, siteSettings]);

  const handleAddQuote = useCallback((event: FormEvent) => {
    event.preventDefault();
    if (!newQuoteText.trim() || !newQuoteAuthor.trim()) return;
    persist([{
      id: `custom-${Date.now()}`,
      quote: newQuoteText.trim(),
      author: newQuoteAuthor.trim(),
      category: newQuoteCategory.trim() || 'General Leadership',
      isBiblical: newQuoteIsBiblical,
    }, ...quotesList]);
    setNewQuoteText('');
    setNewQuoteAuthor('');
    setNewQuoteCategory('Servant Leadership');
    setNewQuoteIsBiblical(false);
  }, [newQuoteAuthor, newQuoteCategory, newQuoteIsBiblical, newQuoteText, persist, quotesList]);

  const handleUpdateQuote = useCallback((event: FormEvent) => {
    event.preventDefault();
    if (!editingQuote?.quote.trim() || !editingQuote.author.trim()) return;
    persist(quotesList.map(quote => quote.id === editingQuote.id ? editingQuote : quote));
    setEditingQuote(null);
  }, [editingQuote, persist, quotesList]);

  const confirmDeleteQuote = useCallback(() => {
    if (!quoteToDelete) return;
    persist(quotesList.filter(quote => quote.id !== quoteToDelete.id));
    if (editingQuote?.id === quoteToDelete.id) setEditingQuote(null);
    setQuoteToDelete(null);
  }, [editingQuote, persist, quoteToDelete, quotesList]);

  const confirmResetQuotesToDefault = useCallback(() => {
    persist(LEADERSHIP_QUOTES);
    setShowResetQuotesConfirm(false);
  }, [persist]);

  return {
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
  };
}
