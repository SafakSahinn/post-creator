import React, { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  ArrowUpRight,
  Search,
  Copy,
  Check,
  Bookmark,
  Cloud,
  CloudUpload,
  HardDrive,
  Key,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ExternalLink,
  BookOpen
} from 'lucide-react';
import {
  getStoredDriveToken,
  setStoredDriveToken,
  getStoredClientId,
  setStoredClientId,
  getStoredGoogleUser,
  setStoredGoogleUser,
  logoutGoogleDrive,
  fetchAndStoreUserProfile,
  backupPostToDrive,
  getDriveStorageQuota,
  requestGoogleDriveAuth
} from '../services/googleDrive';
import { getAllProjects } from '../services/projects';
import { getPunchyExcerpt, formatInstagramCaption } from '../services/gemini';

export function ArchiveDrawer({
  isOpen,
  onClose,
  archives,
  onLoadPost,
  onDeletePost,
  onClearAll,
  onUpdateArchiveItem,
  activeProject,
  onBatchUpdateArchives,
  onOpenMagazine
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  // Google Drive State
  const [driveToken, setDriveToken] = useState(() => getStoredDriveToken());
  const [googleUser, setGoogleUser] = useState(() => getStoredGoogleUser());
  const [clientId, setClientId] = useState(() => getStoredClientId());
  const [showDriveConfig, setShowDriveConfig] = useState(false);
  const [tempTokenInput, setTempTokenInput] = useState('');
  const [tempClientIdInput, setTempClientIdInput] = useState(() => getStoredClientId());
  const [driveQuota, setDriveQuota] = useState(null);
  const [syncingId, setSyncingId] = useState(null);
  const [syncAllLoading, setSyncAllLoading] = useState(false);
  const [driveStatusMsg, setDriveStatusMsg] = useState(null);
  const [isUpdatingArchives, setIsUpdatingArchives] = useState(false);
  const [updateStatusMsg, setUpdateStatusMsg] = useState(null);

  const migrateItem = (item) => {
    const allProjects = getAllProjects();
    const matchProj = (item.projectId && allProjects.find((p) => p.id === item.projectId))
      || (item.projectShortCode && allProjects.find((p) => p.shortCode === item.projectShortCode))
      || activeProject
      || allProjects[0];

    const watermark = matchProj?.watermark || matchProj?.shortCode || 'LORE';
    const accentColor = matchProj?.accentColor || '#e6c280';
    const projectName = matchProj?.name || 'Lore Magazine';

    // Lore paragraflarından tam, bağımsız, anlamı bütün cümleleri çıkar
    let loreList = [];
    if (Array.isArray(item.lore)) {
      loreList = item.lore;
    } else if (typeof item.lore === 'string') {
      loreList = item.lore.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
    }
    const p1 = loreList[0] || item.hook || item.title || '';
    const p2 = loreList[1] || loreList[0] || item.hook || '';
    const p3 = loreList[2] || loreList[0] || item.hook || '';

    const freshQuotes = [
      getPunchyExcerpt(p1, 1),
      getPunchyExcerpt(p2, 1),
      getPunchyExcerpt(p3, 1)
    ];

    // Slayt ayarlarını (5-10. slaytlar dahil) koruyarak güncelle
    const existingSettings = item.savedSlideSettings || {};
    const existingKeys = Object.keys(existingSettings).map(Number).filter((n) => !Number.isNaN(n));
    const totalSlides = Math.max(
      Number(item.slideCount) || 0,
      existingKeys.length ? Math.max(...existingKeys) + 1 : 0,
      4
    );
    const updatedSlideSettings = {
      ...existingSettings,
      0: existingSettings[0] || { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0, customQuote: null },
      1: { ...(existingSettings[1] || {}), customQuote: freshQuotes[0] },
      2: { ...(existingSettings[2] || {}), customQuote: freshQuotes[1] },
      3: { ...(existingSettings[3] || {}), customQuote: freshQuotes[2] },
    };
    const mergedQuotes = Array.from({ length: Math.max(3, totalSlides - 1) }, (_, idx) => {
      if (idx < 3) return freshQuotes[idx];
      return existingSettings[idx + 1]?.customQuote || item.slideQuotes?.[idx] || getPunchyExcerpt(loreList[idx] || p3, 1);
    });

    return {
      ...item,
      projectId: matchProj?.id || item.projectId || 'lore-magazine',
      projectShortCode: matchProj?.shortCode || item.projectShortCode || 'LORE',
      projectName,
      watermark,
      accentColor,
      slideCount: totalSlides,
      formattedCaption: formatInstagramCaption(item),
      slideQuotes: mergedQuotes,
      savedSlideSettings: updatedSlideSettings,
      updatedAt: new Date().toISOString()
    };
  };

  const handleMigrateSinglePost = async (item, e) => {
    e.stopPropagation();
    try {
      const updated = migrateItem(item);
      if (onUpdateArchiveItem) {
        await onUpdateArchiveItem(updated);
      }
      const label = (item?.title || 'İsimsiz gönderi').slice(0, 22);
      setUpdateStatusMsg(`"${label}..." güncellendi.`);
      setTimeout(() => setUpdateStatusMsg(null), 2500);
    } catch (err) {
      console.error('Gönderi güncellenemedi:', err);
    }
  };

  const handleMigrateAllArchives = async () => {
    if (!archives || archives.length === 0) return;
    setIsUpdatingArchives(true);
    try {
      const updatedList = archives.map((item) => migrateItem(item));
      if (onBatchUpdateArchives) {
        await onBatchUpdateArchives(updatedList);
      } else {
        for (const item of updatedList) {
          if (onUpdateArchiveItem) await onUpdateArchiveItem(item);
        }
      }
      setUpdateStatusMsg(`${updatedList.length} adet gönderi yeni mizanpaja ve logolara güncellendi!`);
      setTimeout(() => setUpdateStatusMsg(null), 3000);
    } catch (err) {
      console.error('Arşiv güncellenemedi:', err);
    } finally {
      setIsUpdatingArchives(false);
    }
  };

  useEffect(() => {
    if (driveToken && isOpen) {
      getDriveStorageQuota(driveToken)
        .then((quota) => setDriveQuota(quota))
        .catch(() => setDriveQuota(null));

      if (!googleUser) {
        fetchAndStoreUserProfile(driveToken)
          .then((u) => u && setGoogleUser(u))
          .catch(() => {});
      }
    }
  }, [driveToken, isOpen, googleUser]);

  useEffect(() => {
    const handleAuthChange = () => {
      setDriveToken(getStoredDriveToken());
      setGoogleUser(getStoredGoogleUser());
    };
    window.addEventListener('lore_drive_auth_change', handleAuthChange);
    return () => window.removeEventListener('lore_drive_auth_change', handleAuthChange);
  }, []);

  if (!isOpen) return null;

  const filtered = archives.filter(
    (item) =>
      item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.decade?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.hook?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyCaption = async (item, e) => {
    e.stopPropagation();
    try {
      const textToCopy = formatInstagramCaption(item);
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveTokenDirectly = async () => {
    if (!tempTokenInput.trim()) return;
    const token = tempTokenInput.trim();
    setDriveStatusMsg('Token doğrulanıyor...');
    const user = await fetchAndStoreUserProfile(token);
    if (!user) {
      setDriveStatusMsg('Geçersiz veya süresi dolmuş Drive erişim tokenı.');
      setTimeout(() => setDriveStatusMsg(null), 3500);
      return;
    }
    setStoredDriveToken(token);
    setDriveToken(token);
    setGoogleUser(user);
    setShowDriveConfig(false);
    setDriveStatusMsg('Google Drive Token doğrulandı ve kaydedildi!');
    setTimeout(() => setDriveStatusMsg(null), 2500);
  };

  const handleConnectWithGis = async () => {
    const activeClientId = tempClientIdInput.trim() || clientId;
    if (!activeClientId) {
      setDriveStatusMsg('Lütfen Google OAuth Client ID girin.');
      return;
    }
    setStoredClientId(activeClientId);
    setClientId(activeClientId);

    try {
      setDriveStatusMsg('Google Giriş penceresi açılıyor...');
      const result = await requestGoogleDriveAuth(activeClientId);
      setDriveToken(result.token);
      if (result.user) setGoogleUser(result.user);
      setShowDriveConfig(false);
      setDriveStatusMsg('Google Drive başarıyla bağlandı!');
      setTimeout(() => setDriveStatusMsg(null), 3000);
    } catch (err) {
      setDriveStatusMsg(`Hata: ${err.message}`);
    }
  };

  const handleBackupSingleToDrive = async (item, e) => {
    e.stopPropagation();
    if (!driveToken) {
      setShowDriveConfig(true);
      setDriveStatusMsg('Lütfen önce Google ile Oturum Açın.');
      return;
    }

    try {
      setSyncingId(item.id);
      setDriveStatusMsg(`"${item.title?.slice(0, 25)}..." Drive'a yükleniyor...`);
      const gallery = item.savedGallery || [];
      const slideSettings = item.savedSlideSettings || {};

      const result = await backupPostToDrive(item, gallery, slideSettings, driveToken);
      if (onUpdateArchiveItem) {
        onUpdateArchiveItem({
          ...item,
          savedToDrive: true,
          driveBackupDate: new Date().toISOString(),
          driveFileId: result.fileId,
          driveWebViewLink: result.webViewLink
        });
      }
      const partialWarn = result.failedSlidesCount > 0 ? `, ${result.failedSlidesCount} slayt yüklenemedi` : '';
      setDriveStatusMsg(`"${item.title?.slice(0, 25)}" (${result.uploadedImagesCount} görsel${partialWarn}) Drive'a yüklendi!`);
      setTimeout(() => setDriveStatusMsg(null), result.failedSlidesCount > 0 ? 5500 : 3500);
    } catch (err) {
      console.error(err);
      setDriveStatusMsg(`Hata: ${err.message}`);
      alert(`Drive yükleme hatası: ${err.message}`);
    } finally {
      setSyncingId(null);
    }
  };

  const handleBackupAllToDrive = async () => {
    if (!driveToken) {
      setShowDriveConfig(true);
      setDriveStatusMsg('Lütfen önce Google ile Oturum Açın.');
      return;
    }

    try {
      setSyncAllLoading(true);
      setDriveStatusMsg('Tüm arşiv Google Drive\'a yükleniyor...');
      let count = 0;
      for (const item of archives) {
        const gallery = item.savedGallery || [];
        const slideSettings = item.savedSlideSettings || {};
        const result = await backupPostToDrive(item, gallery, slideSettings, driveToken);
        if (onUpdateArchiveItem) {
          onUpdateArchiveItem({
            ...item,
            savedToDrive: true,
            driveBackupDate: new Date().toISOString(),
            driveFileId: result.fileId,
            driveWebViewLink: result.webViewLink
          });
        }
        count++;
        setDriveStatusMsg(`Yedekleniyor: ${count} / ${archives.length}...`);
      }
      setDriveStatusMsg(`Tüm arşiv (${archives.length} gönderi) Post Creator klasörüne başarıyla yedeklendi!`);
      setTimeout(() => setDriveStatusMsg(null), 4000);
    } catch (err) {
      console.error(err);
      setDriveStatusMsg(`Hata: ${err.message}`);
      alert(`Toplu yedekleme hatası: ${err.message}`);
    } finally {
      setSyncAllLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 dark:bg-slate-950/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full p-5 sm:p-6 flex flex-col shadow-2xl shadow-slate-900/20 dark:shadow-black/60 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center space-x-2">
            <Bookmark className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white tracking-wide">
              Kayıtlı İçerik Arşivi
            </h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800 font-semibold">
              {archives.length}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Arşivi kapat"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Wrapper (Drive paneli + Arama + Liste) */}
        <div className="flex-1 overflow-y-auto pr-1 flex flex-col">

        {/* Google Drive Status Bar & Quick Sync */}
        <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-emerald-50/80 via-white to-blue-50/70 dark:from-emerald-950/35 dark:via-slate-900 dark:to-blue-950/35 border border-emerald-200 dark:border-emerald-800/70 text-xs font-mono space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Cloud className={`w-4 h-4 ${driveToken ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`} />
              <span className="text-slate-800 dark:text-slate-100 font-semibold">Google Drive Depolama</span>
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded border ${
                  driveToken
                    ? 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60'
                    : 'text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                }`}
              >
                {driveToken ? 'Google Drive Bağlı' : 'Bağlı Değil'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowDriveConfig(!showDriveConfig)}
              className="text-[10px] text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline font-medium cursor-pointer"
            >
              {showDriveConfig ? 'Kapat' : driveToken ? 'Hesap Ayarları' : 'Giriş Yap'}
            </button>
          </div>

          {/* Logged in User Card */}
          {googleUser && (
            <div className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center space-x-2.5">
                {googleUser.picture ? (
                  <img src={googleUser.picture} alt="" className="w-6 h-6 rounded-full border border-emerald-300 dark:border-emerald-700" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">
                    G
                  </div>
                )}
                <div className="leading-tight">
                  <div className="text-[11px] font-sans font-semibold text-slate-900 dark:text-white">
                    {googleUser.name || 'Google Hesabı'}
                  </div>
                  <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400">
                    {googleUser.email || 'Drive Bağlantısı Aktif'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  logoutGoogleDrive();
                  setDriveToken('');
                  setGoogleUser(null);
                  setDriveQuota(null);
                  setDriveStatusMsg('Google oturumu kapatıldı.');
                  setTimeout(() => setDriveStatusMsg(null), 2000);
                }}
                className="text-[9px] font-mono text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors px-1 py-0.5 cursor-pointer"
              >
                Çıkış
              </button>
            </div>
          )}

          {/* Drive Quota Preview */}
          {driveQuota && (
            <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
              <span>Drive Kotası: {driveQuota.usageGb} GB / {driveQuota.limitGb} GB</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">%{driveQuota.percentUsed} Dolu</span>
            </div>
          )}

          {/* Drive Action Buttons */}
          <div className="flex items-center justify-between pt-1 gap-2">
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Görseller <code className="text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-1 rounded border border-slate-200 dark:border-slate-700">Post Creator/images</code> klasöründe tutulur
            </span>
            <button
              type="button"
              disabled={syncAllLoading || archives.length === 0}
              onClick={handleBackupAllToDrive}
              className="px-2.5 py-1 rounded bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] flex items-center space-x-1.5 transition-all disabled:opacity-40 shrink-0 cursor-pointer"
              title="Tüm arşivi görselleriyle Google Drive'a aktar"
            >
              {syncAllLoading ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Yedekleniyor...</span>
                </>
              ) : (
                <>
                  <CloudUpload className="w-3 h-3" />
                  <span>Tümünü Drive'a Aktar</span>
                </>
              )}
            </button>
          </div>

          {/* Drive Config / Login Dropdown */}
          {showDriveConfig && (
            <div className="pt-2.5 border-t border-emerald-200/70 dark:border-emerald-800/60 space-y-2.5 animate-fadeIn text-[11px]">
              <div className="p-2.5 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-[10px] font-mono text-blue-700 dark:text-blue-400 font-semibold block">
                  1. Google ile Giriş Yap (OAuth 2.0)
                </span>
                <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                  Google Drive'ınıza içerik ve görsel yazabilmek için Google hesabınızla oturum açılması gerekir.
                </p>
                <div>
                  <label className="text-[9px] text-slate-500 dark:text-slate-400 block mb-0.5">Google OAuth Client ID:</label>
                  <input
                    type="text"
                    value={tempClientIdInput}
                    onChange={(e) => setTempClientIdInput(e.target.value)}
                    placeholder="...apps.googleusercontent.com"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-slate-900 dark:text-slate-100 text-[10px] font-mono focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleConnectWithGis}
                  className="w-full py-1.5 px-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-500 font-sans font-semibold text-[11px] flex items-center justify-center space-x-2 transition-all shadow-sm cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>Google ile Oturum Aç</span>
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300 font-semibold block">
                  2. Veya Doğrudan Google OAuth Access Token Gir:
                </span>
                <div className="flex space-x-1.5">
                  <input
                    type="password"
                    value={tempTokenInput}
                    onChange={(e) => setTempTokenInput(e.target.value)}
                    placeholder="ya29.a0A..."
                    className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1 text-slate-900 dark:text-slate-100 text-[10px] font-mono focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleSaveTokenDirectly}
                    className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 text-[10px] cursor-pointer"
                  >
                    Kaydet
                  </button>
                </div>
              </div>
            </div>
          )}

          {driveStatusMsg && (
            <div className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 p-1.5 rounded border border-emerald-200 dark:border-emerald-800">
              {driveStatusMsg}
            </div>
          )}
        </div>

        {/* 90's Magazine Mode Trigger */}
        <div className="pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onOpenMagazine) onOpenMagazine();
            }}
            className="w-full py-2 px-3 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-600 dark:hover:bg-blue-600 hover:text-white transition-all text-xs font-mono font-bold flex items-center justify-center space-x-2 shadow-xs cursor-pointer group"
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 group-hover:text-white" />
            <span>90'lar Dergisi Formatında Oku</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-600 group-hover:bg-white group-hover:text-blue-700 text-white font-black uppercase tracking-wider">
              Mag
            </span>
          </button>
        </div>

        {/* Search */}
        <div className="py-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Başlık, kategori veya dönem ara..."
              className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Update Status Message */}
        {updateStatusMsg && (
          <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-[11px] font-mono flex items-center space-x-2 animate-fadeIn my-1">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>{updateStatusMsg}</span>
          </div>
        )}

        {/* Action Bar Above List */}
        {filtered.length > 0 && (
          <div className="flex items-center justify-between pb-2 pt-1 border-b border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400 font-semibold">
              Kayıtlı Gönderiler ({filtered.length})
            </span>
            <button
              type="button"
              disabled={isUpdatingArchives}
              onClick={handleMigrateAllArchives}
              className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-[10px] font-mono flex items-center space-x-1.5 transition-all cursor-pointer"
              title="Eski gönderilerin logolarını ve slayt metinlerini yeni 3 satırlık tam formata otomatik güncelle"
            >
              <RefreshCw className={`w-3 h-3 ${isUpdatingArchives ? 'animate-spin' : ''}`} />
              <span>{isUpdatingArchives ? 'Güncelleniyor...' : 'Tüm Arşivi Güncelle'}</span>
            </button>
          </div>
        )}

        {/* List */}
        <div className="space-y-3 pb-3 pt-2">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-xs font-mono">
              {searchTerm ? 'Aramanıza uygun içerik bulunamadı.' : 'Henüz kaydedilmiş içerik yok.'}
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  onLoadPost(item);
                  onClose();
                }}
                className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/40 transition-all cursor-pointer group relative"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                    {item.projectName && (
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 font-semibold">
                        {item.projectName}
                      </span>
                    )}
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      {item.category}
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {item.decade}
                    </span>
                    {item.savedToDrive && (
                      <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center space-x-1">
                        <Check className="w-2.5 h-2.5" />
                        <span>Drive'da</span>
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-1">
                    {/* Backup single to Drive */}
                    <button
                      type="button"
                      disabled={syncingId === item.id}
                      onClick={(e) => handleBackupSingleToDrive(item, e)}
                      title={
                        item.savedToDrive
                          ? `Google Drive'a Yedeklendi (${new Date(item.driveBackupDate || Date.now()).toLocaleDateString('tr-TR')}) - Yeniden Yedeklemek İçin Tıklayın`
                          : "Google Drive'a Görsellerle Yedekle"
                      }
                      className={`relative p-1.5 rounded transition-all cursor-pointer ${
                        item.savedToDrive
                          ? "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/80"
                          : "text-slate-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-600 dark:hover:text-blue-400"
                      }`}
                    >
                      {syncingId === item.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400" />
                      ) : item.savedToDrive ? (
                        <div className="relative flex items-center justify-center">
                          <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-[1px] shadow-xs flex items-center justify-center">
                            <Check className="w-2 h-2 stroke-[3]" />
                          </span>
                        </div>
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleMigrateSinglePost(item, e)}
                      title="Bu gönderiyi yeni proje logosu ve mizanpaj formatına güncelle"
                      className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleCopyCaption(item, e)}
                      title="Metni Kopyala"
                      className="p-1.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePost(item.id);
                      }}
                      title="Arşivden Sil"
                      className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="font-serif font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors leading-snug">
                  {item.title}
                </h4>
                
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 font-sans">
                  "{item.hook}"
                </p>

                {/* Slayt Görselleri Önizleme Şeridi */}
                {item.thumbnails && item.thumbnails.some(Boolean) && (
                  <div className="flex items-center space-x-2 my-2.5 pt-1">
                    {item.thumbnails.map((thumb, idx) => (
                      <div
                        key={idx}
                        className="relative w-12 h-14 rounded-md overflow-hidden bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 shadow-xs"
                      >
                        {thumb ? (
                          <img src={thumb} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[9px] font-mono text-slate-400 dark:text-slate-500">
                            Boş
                          </div>
                        )}
                        <span className="absolute bottom-0 right-0 bg-slate-900/75 px-1 text-[7px] font-mono text-white">
                          0{idx + 1}
                        </span>
                      </div>
                    ))}
                    <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 pl-1">
                      {item.thumbnails.filter(Boolean).length}/{item.thumbnails.length} Slayt
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 text-[9px] font-mono text-slate-500 dark:text-slate-400">
                  <span>{new Date(item.createdAt).toLocaleDateString('tr-TR')}</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span>Görüntüle & Stüdyoya Yükle</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
        </div>

        {/* Footer */}
        {archives.length > 0 && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs shrink-0">
            <button
              type="button"
              onClick={onClearAll}
              className="text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 font-mono text-[11px] transition-colors cursor-pointer"
            >
              Tüm Arşivi Temizle
            </button>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {archives.length} kayıt
            </span>
          </div>
        )}

      </div>
    </div>
  );
}
