import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Calendar,
  Clock,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Layers,
  Edit3,
  Maximize2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { InstagramIcon } from './Icons';
import {
  getStoredMetaProfile,
  publishOrScheduleInstagramCarousel,
  getStoredMetaAccessToken,
  getStoredInstagramAccountId
} from '../services/instagramMeta';
import { formatInstagramCaption } from '../services/gemini';

function toLocalDateTimeInputValue(date) {
  const d = date instanceof Date ? date : new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function InstagramPublishModal({
  isOpen,
  onClose,
  post,
  slideDataUrls = [],
  caption,
  onOpenMetaConnect,
  onPublishSuccess
}) {
  const [profile, setProfile] = useState(() => getStoredMetaProfile());
  const [publishMode, setPublishMode] = useState('immediate'); // 'immediate' | 'schedule'
  const [scheduledDateTime, setScheduledDateTime] = useState(() => {
    // Varsayılan: Yarın akşam 19:30 (yerel saat)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(19, 30, 0, 0);
    return toLocalDateTimeInputValue(tomorrow);
  });
  const [customCaption, setCustomCaption] = useState(() => {
    return formatInstagramCaption(caption || post || '');
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);
  const [resultData, setResultData] = useState(null);
  const [zoomedSlideIndex, setZoomedSlideIndex] = useState(null);

  useEffect(() => {
    if (zoomedSlideIndex === null) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setZoomedSlideIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setZoomedSlideIndex((prev) => (prev > 0 ? prev - 1 : slideDataUrls.length - 1));
      } else if (e.key === 'ArrowRight') {
        setZoomedSlideIndex((prev) => (prev < slideDataUrls.length - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomedSlideIndex, slideDataUrls.length]);

  useEffect(() => {
    if (isOpen) {
      setProfile(getStoredMetaProfile());
      setCustomCaption(formatInstagramCaption(caption || post || ''));
      setErrorMsg(null);
      setResultData(null);
      setIsSubmitting(false);
      setProgressMsg('');
      setZoomedSlideIndex(null);
      document.body.style.overflow = 'hidden';
    } else {
      setZoomedSlideIndex(null);
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, caption, post]);

  if (!isOpen) return null;

  const isConnected = !!getStoredMetaAccessToken() && !!getStoredInstagramAccountId();

  // Hızlı Planlama Zaman Kısayolları (yerel saat dilimiyle doğru gün hesabı)
  const setQuickTime = (hoursFromNow, targetHour = null, targetMinute = 0) => {
    const d = new Date();
    if (targetHour !== null) {
      const daysOffset = Math.max(0, Math.round(hoursFromNow / 24));
      d.setDate(d.getDate() + daysOffset);
      d.setHours(targetHour, targetMinute, 0, 0);
      // "Bu Akşam" seçildiğinde saat çoktan geçtiyse yarına kaydır
      if (daysOffset === 0 && d.getTime() <= Date.now() + 15 * 60 * 1000) {
        d.setDate(d.getDate() + 1);
      }
    } else {
      d.setHours(d.getHours() + hoursFromNow);
    }
    setScheduledDateTime(toLocalDateTimeInputValue(d));
  };

  const handleStartPublish = async () => {
    if (!isConnected) {
      if (onOpenMetaConnect) onOpenMetaConnect();
      return;
    }

    if (!slideDataUrls || slideDataUrls.length < 2) {
      setErrorMsg('Yayınlamak için en az 2 adet slayt görseli gereklidir.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setResultData(null);

    try {
      const scheduledTarget = publishMode === 'schedule' ? new Date(scheduledDateTime) : null;

      const result = await publishOrScheduleInstagramCarousel({
        slideDataUrls,
        caption: customCaption,
        scheduledTime: scheduledTarget,
        onProgress: (msg) => setProgressMsg(msg)
      });

      setResultData(result);
      if (result?.success && onPublishSuccess) {
        onPublishSuccess(result);
      }
    } catch (err) {
      console.error('Yayınlama hatası:', err);
      setErrorMsg(err.message || 'Instagram gönderisi yayınlanamadı.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-900/45 dark:bg-slate-950/75 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 pt-4 sm:pt-8 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl shadow-slate-900/15 dark:shadow-black/60 animate-fadeIn text-slate-800 dark:text-slate-200 my-2 sm:my-0">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center text-white shadow-sm">
              <InstagramIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white tracking-wide">
                Instagram'da Yayınla veya Planla
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Resmi Meta Graph API · {slideDataUrls.length} Slaytlık Carousel Yayını
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Kapat"
            className="text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 p-1 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">

          {/* Account Status Card */}
          {isConnected && profile ? (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {profile.picture ? (
                  <img src={profile.picture} alt="" className="w-9 h-9 rounded-full border border-emerald-500 object-cover" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-pink-500 to-amber-500 flex items-center justify-center text-white font-bold text-sm">
                    {profile.username?.[0]?.toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">@{profile.username}</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">Meta Bağlantısı Hazır</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenMetaConnect}
                className="text-[11px] font-mono text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline cursor-pointer"
              >
                Hesap Değiştir
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-gradient-to-r from-pink-50 via-white to-blue-50/70 dark:from-pink-950/40 dark:via-slate-900 dark:to-blue-950/35 border border-pink-200 dark:border-pink-800/70 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <InstagramIcon className="w-6 h-6 text-pink-600 dark:text-pink-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">Meta / Instagram Hesabı Bağlı Değil</div>
                  <div className="text-[10px] text-slate-600 dark:text-slate-400">Otomatik paylaşım yapabilmek için önce hesabınızı bağlayın.</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenMetaConnect}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold text-xs font-mono transition-all hover:bg-blue-700 dark:hover:bg-blue-500 shrink-0 cursor-pointer"
              >
                Hesabı Bağla
              </button>
            </div>
          )}

          {/* Success Screen */}
          {resultData ? (
            <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-4 animate-fadeIn">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-300 dark:border-emerald-700 shadow-xs">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white">
                  {resultData.scheduled ? 'Gönderi Başarıyla Planlandı!' : 'Instagram Profilinizde Yayınlandı!'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-sans mt-1 max-w-md mx-auto leading-relaxed">
                  {resultData.scheduled
                    ? `Gönderiniz Meta sunucularına aktarıldı. Belirlediğiniz ${resultData.scheduledTime} zamanında Instagram hesabınızda otomatik olarak paylaşılacaktır.`
                    : `4 slaytlık carousel ve açıklama metniniz @${profile?.username || 'hesabınızda'} başarıyla akışa verildi.`}
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold text-xs font-mono uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                >
                  Tamamla ve Kapat
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Mode Selector: Anında Paylaş / Zamanla */}
              <div className="space-y-3">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-200 font-semibold block">
                  Yayınlama Tercihi
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPublishMode('immediate')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center space-x-3 cursor-pointer ${
                      publishMode === 'immediate'
                        ? 'border-blue-600 dark:border-blue-500 bg-blue-50/80 dark:bg-blue-950/60 text-slate-900 dark:text-white shadow-xs ring-1 ring-blue-600/25 dark:ring-blue-500/35'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-500'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Send className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">Hemen Şimdi Yayınla</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Gönderi anında profilinizde paylaşılır</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPublishMode('schedule')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center space-x-3 cursor-pointer ${
                      publishMode === 'schedule'
                        ? 'border-blue-600 dark:border-blue-500 bg-blue-50/80 dark:bg-blue-950/60 text-slate-900 dark:text-white shadow-xs ring-1 ring-blue-600/25 dark:ring-blue-500/35'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-500'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-pink-100 dark:bg-pink-950/80 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">İleri Bir Tarihe Planla</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Meta otomatik olarak zamanında paylaşır</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Schedule Date & Time Picker */}
              {publishMode === 'schedule' && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-700 dark:text-slate-200">
                    <span className="flex items-center space-x-1.5 text-blue-700 dark:text-blue-400 font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Yayınlanma Tarihi ve Saati:</span>
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">En az 10 dakika sonrası</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] text-amber-900 dark:text-amber-200 font-sans leading-relaxed">
                    <strong>Meta API Sınırlaması:</strong> Instagram Graph API, Carousel gönderileri için doğrudan ileri tarihli zamanlamayı desteklemez. Anında paylaşım için <em>Hemen Şimdi Yayınla</em> modunu, ileri tarihli planlama için slaytları indirip <strong>Meta Business Suite</strong>'i kullanın.
                  </div>

                  <input
                    type="datetime-local"
                    value={scheduledDateTime}
                    min={toLocalDateTimeInputValue(new Date(Date.now() + 15 * 60 * 1000))}
                    max={toLocalDateTimeInputValue(new Date(Date.now() + 74 * 24 * 60 * 60 * 1000))}
                    onChange={(e) => setScheduledDateTime(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 font-mono cursor-pointer"
                  />

                  {/* Quick Shortcut Buttons */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 self-center mr-1">Hızlı Seç:</span>
                    <button
                      type="button"
                      onClick={() => setQuickTime(0, 20, 0)}
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Bu Akşam (20:00)
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime(24, 12, 30)}
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Yarın Öğlen (12:30)
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime(24, 19, 30)}
                      className="px-2 py-1 rounded bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 text-[10px] font-mono text-blue-700 dark:text-blue-300 font-semibold cursor-pointer"
                    >
                      Yarın Akşam (19:30)
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime(48, 20, 0)}
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      2 Gün Sonra (20:00)
                    </button>
                  </div>
                </div>
              )}

              {/* Slayt Önizlemeleri */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-slate-700 dark:text-slate-200">
                  <span className="flex items-center space-x-1.5 font-semibold">
                    <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Carousel Slaytları ({slideDataUrls.length} Slayt)</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-medium">1080x1350 Portre</span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {slideDataUrls.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setZoomedSlideIndex(idx)}
                      className="relative aspect-[4/5] rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-800 shadow-xs group cursor-pointer hover:border-blue-500 hover:scale-[1.03] transition-all text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
                      title={`Slayt ${idx + 1} - Büyütmek için tıklayın`}
                    >
                      <img
                        src={url}
                        alt={`Slayt ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:opacity-90 transition-opacity"
                      />
                      <div className="absolute top-1 left-1 bg-slate-900/80 text-[9px] font-mono px-1.5 py-0.5 rounded text-white font-bold border border-white/10">
                        {idx + 1}
                      </div>
                      <div className="absolute inset-0 bg-slate-900/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="p-1.5 rounded-full bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow border border-blue-200 dark:border-blue-700">
                          <Maximize2 className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Caption (Açıklama) Düzenleme */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-slate-700 dark:text-slate-200">
                  <span className="flex items-center space-x-1.5 font-semibold">
                    <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Instagram Açıklama Metni (Caption)</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    {customCaption.length} karakter
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={customCaption}
                  onChange={(e) => setCustomCaption(e.target.value)}
                  placeholder="Instagram gönderi açıklaması..."
                  className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 font-sans leading-relaxed"
                />
              </div>

              {/* Feedback & Loading State */}
              {isSubmitting && (
                <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 space-y-2 animate-fadeIn">
                  <div className="flex items-center space-x-2 text-xs font-mono text-blue-700 dark:text-blue-300 font-medium">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>{progressMsg || 'Meta API ile iletişim kuruluyor...'}</span>
                  </div>
                  <div className="w-full h-1.5 bg-blue-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-600 to-pink-500 animate-pulse w-3/4 rounded-full" />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start space-x-2 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg text-xs font-mono text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Vazgeç
                </button>

                <button
                  type="button"
                  disabled={isSubmitting || !isConnected}
                  onClick={handleStartPublish}
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-pink-600 hover:opacity-95 text-white font-semibold text-xs font-mono uppercase tracking-wider transition-all flex items-center space-x-2 shadow-sm shadow-indigo-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>İşleniyor...</span>
                    </>
                  ) : publishMode === 'schedule' ? (
                    <>
                      <Calendar className="w-3.5 h-3.5" />
                      <span>📅 Belirlenen Tarihe Planla</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>🚀 Instagram'da Şimdi Yayınla</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

        </div>

      </div>

      {/* Full-Screen Zoom Lightbox Overlay */}
      {zoomedSlideIndex !== null && slideDataUrls[zoomedSlideIndex] && (
        <div
          className="fixed inset-0 z-[200] bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-between p-4 sm:p-6 animate-fadeIn"
          onClick={() => setZoomedSlideIndex(null)}
        >
          {/* Top Bar */}
          <div
            className="w-full max-w-4xl flex items-center justify-between text-slate-200 font-mono text-xs z-10 py-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-2">
              <span className="text-white font-bold bg-white/10 px-2.5 py-1 rounded-md border border-white/15">
                Slayt {zoomedSlideIndex + 1} / {slideDataUrls.length}
              </span>
              <span className="text-sky-300 hidden sm:inline text-[11px]">
                1080x1350 Portre · En Üst Çözünürlük
              </span>
            </div>
            <button
              type="button"
              onClick={() => setZoomedSlideIndex(null)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-all cursor-pointer flex items-center space-x-1"
            >
              <X className="w-5 h-5" />
              <span className="text-[11px] pr-1 hidden sm:inline">Kapat (Esc)</span>
            </button>
          </div>

          {/* Main Enlarged Image */}
          <div
            className="relative flex-1 flex items-center justify-center max-w-full my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Prev Button */}
            {slideDataUrls.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setZoomedSlideIndex((prev) =>
                    prev > 0 ? prev - 1 : slideDataUrls.length - 1
                  )
                }
                className="absolute left-2 sm:-left-16 p-2 sm:p-3 rounded-full bg-slate-900/80 hover:bg-blue-600 text-white border border-white/20 hover:border-blue-500 transition-all cursor-pointer shadow-xl z-10"
                title="Önceki Slayt (Sol Ok)"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            )}

            <img
              src={slideDataUrls[zoomedSlideIndex]}
              alt={`Slayt ${zoomedSlideIndex + 1}`}
              className="max-h-[80vh] max-w-[85vw] w-auto aspect-[4/5] object-contain rounded-xl border border-white/20 shadow-[0_0_35px_rgba(0,0,0,0.95)]"
            />

            {/* Next Button */}
            {slideDataUrls.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setZoomedSlideIndex((prev) =>
                    prev < slideDataUrls.length - 1 ? prev + 1 : 0
                  )
                }
                className="absolute right-2 sm:-right-16 p-2 sm:p-3 rounded-full bg-slate-900/80 hover:bg-blue-600 text-white border border-white/20 hover:border-blue-500 transition-all cursor-pointer shadow-xl z-10"
                title="Sonraki Slayt (Sağ Ok)"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            )}
          </div>

          {/* Bottom Thumbnail Strip */}
          <div
            className="flex items-center space-x-2 pt-2 z-10 overflow-x-auto max-w-full py-1"
            onClick={(e) => e.stopPropagation()}
          >
            {slideDataUrls.map((thumbUrl, tIdx) => (
              <button
                key={tIdx}
                type="button"
                onClick={() => setZoomedSlideIndex(tIdx)}
                className={`relative w-10 sm:w-11 h-12 sm:h-14 rounded-md overflow-hidden border transition-all cursor-pointer ${
                  tIdx === zoomedSlideIndex
                    ? 'border-blue-400 ring-2 ring-blue-500/60 scale-105'
                    : 'border-white/20 opacity-50 hover:opacity-100 hover:border-white/50'
                }`}
              >
                <img
                  src={thumbUrl}
                  alt=""
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] font-mono text-center text-white font-bold">
                  {tIdx + 1}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
