import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { OutputView } from './components/OutputView';
import { CarouselStudio } from './components/CarouselStudio';
import { SettingsModal } from './components/SettingsModal';
import { ArchiveDrawer } from './components/ArchiveDrawer';
import { GuideModal } from './components/GuideModal';
import { ProjectModal } from './components/ProjectModal';
import { LoginScreen } from './components/LoginScreen';
import { MetaConnectModal } from './components/MetaConnectModal';
import { MagazineModal } from './components/MagazineModal';
import { generateEditorialPost, ensureWorkingModel } from './services/gemini';
import {
  getAllProjects,
  getActiveProject,
  setActiveProjectId,
  saveProject,
  deleteProject
} from './services/projects';
import {
  getStoredGoogleUser,
  getStoredDriveToken,
  logoutGoogleDrive
} from './services/googleDrive';
import {
  getAllArchivesFromDb,
  saveArchiveToDb,
  batchSaveArchivesToDb,
  deleteArchiveFromDb,
  clearAllArchivesFromDb
} from './services/archiveDb';
import { AlertCircle, FileText, Layers, Sparkles, Key } from 'lucide-react';

export function App() {
  // Theme State ('light' | 'dark', varsayılan açık tema, tarayıcıda hatırlanır)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('pc_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('pc_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Authentication State
  const [currentUser, setCurrentUser] = useState(() => getStoredGoogleUser());
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!getStoredGoogleUser() || !!getStoredDriveToken() || sessionStorage.getItem('lore_guest_mode') === 'true';
  });

  const handleLoginSuccess = (googleUser, token) => {
    setCurrentUser(googleUser);
    setIsAuthenticated(true);
    sessionStorage.removeItem('lore_guest_mode');
  };

  const handleGuestContinue = () => {
    sessionStorage.setItem('lore_guest_mode', 'true');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    logoutGoogleDrive();
    setCurrentUser(null);
    sessionStorage.removeItem('lore_guest_mode');
    setIsAuthenticated(false);
  };
  // Persistence & Settings
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('lore_gemini_api_key') || import.meta.env.VITE_GEMINI_API_KEY || '';
  });
  const [model, setModel] = useState(() => {
    return localStorage.getItem('lore_gemini_model') || 'gemini-4-hydrogen';
  });

  // Multi-Project State
  const [projects, setProjects] = useState(() => getAllProjects());
  const [activeProject, setActiveProject] = useState(() => getActiveProject());
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  // Editor Inputs (Aktif projeye göre başlatılır)
  const [category, setCategory] = useState(() => {
    const p = getActiveProject();
    return p?.categories?.[0]?.id || p?.categories?.[0]?.name || 'Dolap';
  });
  const [decade, setDecade] = useState(() => {
    const p = getActiveProject();
    return p?.filterOptions?.[0]?.id || p?.filterOptions?.[0]?.label || "80'ler";
  });
  const [customTopic, setCustomTopic] = useState('');

  // Generation State
  const [currentPost, setCurrentPost] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [errorMessage, setErrorMessage] = useState(null);

  // Gallery of user uploaded images
  const [gallery, setGallery] = useState([]);

  // Per-slide visual settings
  const [slideSettings, setSlideSettings] = useState({
    0: { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0 },
    1: { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0 },
    2: { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0 },
    3: { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0 },
  });

  // Tab State: 'editorial' | 'studio'
  const [activeTab, setActiveTab] = useState('editorial');

  // Archives (IndexedDB ve localStorage senkronize)
  const [archives, setArchives] = useState([]);
  const [archivesLoaded, setArchivesLoaded] = useState(false);

  const createDefaultSlideSettings = () => ({
    0: { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0, customQuote: null },
    1: { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0, customQuote: null },
    2: { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0, customQuote: null },
    3: { imageId: null, filter: 'none', vignette: 75, zoom: 105, brightness: 100, showText: true, textOffsetY: 0, offsetX: 0, offsetY: 0, customQuote: null },
  });

  useEffect(() => {
    let alive = true;
    getAllArchivesFromDb()
      .then((items) => {
        if (!alive) return;
        if (items && items.length > 0) {
          setArchives(items);
        } else {
          try {
            const saved = localStorage.getItem('lore_archives');
            if (saved) {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed) && parsed.length > 0) setArchives(parsed);
            }
          } catch {
            // ignore
          }
        }
      })
      .finally(() => {
        if (alive) setArchivesLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  // ArchiveDrawer / LoginScreen Google Drive oturum değişikliklerini Header ile senkron tut
  useEffect(() => {
    const syncDriveAuth = () => {
      setCurrentUser(getStoredGoogleUser());
    };
    window.addEventListener('lore_drive_auth_change', syncDriveAuth);
    return () => window.removeEventListener('lore_drive_auth_change', syncDriveAuth);
  }, []);

  // Modals
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
  const [isMagazineOpen, setIsMagazineOpen] = useState(false);

  // Sync lightweight archive metadata to localStorage only AFTER initial load completes
  useEffect(() => {
    if (!archivesLoaded) return;
    try {
      const lightweight = archives.slice(0, 30).map((item) => {
        const { savedGallery: _g, thumbnails: _t, ...meta } = item || {};
        return meta;
      });
      localStorage.setItem('lore_archives', JSON.stringify(lightweight));
    } catch (e) {
      console.warn('localStorage dolu, IndexedDB kullanılıyor:', e);
    }
  }, [archives, archivesLoaded]);

  // Save API key
  const handleSaveApiKey = (key) => {
    setApiKey(key);
    localStorage.setItem('lore_gemini_api_key', key);
  };

  const handleSaveModel = (newModel) => {
    setModel(newModel);
    localStorage.setItem('lore_gemini_model', newModel);
  };

  // Seçili model bu hesapta artık çalışmıyorsa (Google emekliye ayırdıysa, ör. gemini-2.5-flash)
  // açılışta çalışan en iyi modele kendiliğinden geç. Önbellek varsa istek atmaz; yoksa yalnızca
  // seçili modeli dener, ölüyse modelleri tarar.
  useEffect(() => {
    if (!apiKey?.trim()) return;
    let alive = true;
    ensureWorkingModel(apiKey, model)
      .then((working) => {
        if (alive && working && working !== model) {
          console.info(`[Model] ${model} bu hesapta kullanılamıyor → ${working} seçildi`);
          handleSaveModel(working);
        }
      })
      .catch((err) => console.warn("Model kontrolü yapılamadı:", err?.message || err));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, model]);

  // Proje Değiştirme ve Stüdyo Çalışma Alanını Sıfırlama
  const handleSwitchProject = (targetProject) => {
    if (!targetProject || targetProject.id === activeProject?.id) return;
    setActiveProjectId(targetProject.id);
    setActiveProject(targetProject);
    if (targetProject.categories?.[0]) {
      setCategory(targetProject.categories[0].id || targetProject.categories[0].name);
    }
    if (targetProject.filterOptions?.[0]) {
      setDecade(targetProject.filterOptions[0].id || targetProject.filterOptions[0].label);
    }
    // Önceki projeye ait içerik ve görselleri temizle, stüdyoyu temiz bekleme moduna al
    setCustomTopic('');
    setCurrentPost(null);
    setGallery([]);
    setSlideSettings(createDefaultSlideSettings());
    setActiveTab('editorial');
    setErrorMessage(null);
  };

  // Post Creator Logosuna Tıklandığında Seçili Projede Temiz Boş Çalışma Alanı Açma
  const handleResetWorkspace = () => {
    setCurrentPost(null);
    setGallery([]);
    setCustomTopic('');
    setSlideSettings(createDefaultSlideSettings());
    setActiveTab('editorial');
    setErrorMessage(null);
  };

  // Generate Post
  const handleGenerate = async () => {
    if (!apiKey) {
      setIsSettingsOpen(true);
      return;
    }

    setIsLoading(true);
    setProgressText('Küratör motoru başlatılıyor...');
    setErrorMessage(null);

    try {
      const result = await generateEditorialPost({
        apiKey,
        category,
        decade,
        customTopic,
        model,
        onProgress: (msg) => setProgressText(msg),
        project: activeProject
      });

      setCurrentPost(result);
    } catch (err) {
      console.error(err);
      const msg = err?.message || 'İçerik üretilirken bir hata oluştu.';
      setErrorMessage(msg);
      if (msg.includes('API')) {
        setIsSettingsOpen(true);
      }
    } finally {
      setIsLoading(false);
      setProgressText('');
    }
  };

  // Archive Handlers - Görseller, Slayt Ayarları ve Özel Metinlerle Birlikte Kayıt & Güncelleme
  const handleSaveToArchive = async (postToSave = currentPost) => {
    if (!postToSave) return;
    const postId = postToSave.id || `post_${Date.now()}`;
    const isSameAsLive = currentPost && postId === currentPost.id;

    // Canlı stüdyo değişiklikleri (OutputView'dan kaydedilse bile) korunur
    const activeSettings = isSameAsLive ? slideSettings : (postToSave.savedSlideSettings || slideSettings);
    const activeGallery = isSameAsLive ? gallery : (postToSave.savedGallery || gallery);

    const settingKeys = Object.keys(activeSettings || {}).map(Number).filter((n) => !Number.isNaN(n));
    const totalSlides = Math.max(
      Number(postToSave.slideCount) || 0,
      settingKeys.length ? Math.max(...settingKeys) + 1 : 0,
      4
    );

    const thumbs = Array.from({ length: totalSlides }, (_, idx) => {
      const imgId = activeSettings?.[idx]?.imageId;
      return activeGallery.find((g) => g.id === imgId)?.dataUrl || null;
    });

    const activeWatermark = (postToSave.watermark || activeProject?.watermark || activeProject?.shortCode || postToSave.projectShortCode || 'L O R E').trim();
    const activeAccent = postToSave.accentColor || activeProject?.accentColor || '#e6c280';
    const activeProjectIdVal = postToSave.projectId || activeProject?.id || 'lore-magazine';
    const activeProjectNameVal = postToSave.projectName || activeProject?.name || 'Lore Magazine';
    const activeShortCode = postToSave.projectShortCode || activeProject?.shortCode || 'LORE';

    const updatedSlideQuotes = Array.from({ length: Math.max(1, totalSlides - 1) }, (_, idx) => {
      const customQ = activeSettings?.[idx + 1]?.customQuote;
      return customQ !== null && customQ !== undefined ? customQ : postToSave.slideQuotes?.[idx];
    });

    const enriched = {
      ...postToSave,
      id: postId,
      projectId: activeProjectIdVal,
      projectName: activeProjectNameVal,
      projectShortCode: activeShortCode,
      watermark: activeWatermark,
      accentColor: activeAccent,
      slideCount: totalSlides,
      slideQuotes: updatedSlideQuotes.some(Boolean) ? updatedSlideQuotes : postToSave.slideQuotes,
      savedGallery: activeGallery,
      savedSlideSettings: activeSettings,
      thumbnails: thumbs,
      updatedAt: new Date().toISOString()
    };

    try {
      await saveArchiveToDb(enriched);
    } catch (err) {
      console.error('Arşive kaydedilemedi:', err);
      setErrorMessage('Arşiv veritabanına kaydedilemedi. Depolama alanını kontrol edin.');
      return;
    }

    setCurrentPost(enriched);
    setSlideSettings(activeSettings);
    setArchives((prev) => {
      const existsIndex = prev.findIndex((a) => a.id === enriched.id);
      if (existsIndex >= 0) {
        const copy = [...prev];
        copy[existsIndex] = enriched;
        return copy;
      }
      return [enriched, ...prev];
    });
  };

  const handleDeletePost = async (id) => {
    await deleteArchiveFromDb(id);
    setArchives((prev) => prev.filter((a) => a.id !== id));
  };

  const handleClearAllArchives = async () => {
    if (window.confirm('Tüm kayıtlı arşivi ve görselleri silmek istediğinize emin misiniz?')) {
      await clearAllArchivesFromDb();
      setArchives([]);
    }
  };

  const handleLoadPostFromArchive = (item) => {
    const matchProj = item.projectId ? projects.find((p) => p.id === item.projectId) : activeProject;
    const enrichedItem = {
      ...item,
      watermark: item.watermark || matchProj?.watermark || item.projectShortCode || matchProj?.shortCode || 'L O R E',
      accentColor: item.accentColor || matchProj?.accentColor || '#e6c280'
    };

    setCurrentPost(enrichedItem);
    if (matchProj) {
      setActiveProject(matchProj);
      setActiveProjectId(matchProj.id);
    }
    if (item.category) setCategory(item.category);
    if (item.decade) setDecade(item.decade);
    // Önceki gönderinin görselleri/ayarları görselsiz gönderiye sızmasın
    setGallery(Array.isArray(item.savedGallery) ? item.savedGallery : []);
    setSlideSettings(item.savedSlideSettings ? item.savedSlideSettings : createDefaultSlideSettings());
    setActiveTab('studio');
  };

  const handleUpdateArchiveItem = async (updatedItem) => {
    await saveArchiveToDb(updatedItem);
    setArchives((prev) => prev.map((a) => (a.id === updatedItem.id ? updatedItem : a)));
    if (currentPost && currentPost.id === updatedItem.id) {
      setCurrentPost((curr) => (curr && curr.id === updatedItem.id ? { ...curr, ...updatedItem } : curr));
      if (updatedItem.savedSlideSettings) {
        setSlideSettings(updatedItem.savedSlideSettings);
      }
      if (updatedItem.savedGallery) {
        setGallery(updatedItem.savedGallery);
      }
    }
  };

  const handleBatchUpdateArchives = async (updatedList) => {
    await batchSaveArchivesToDb(updatedList);
    setArchives(updatedList);
    if (currentPost) {
      const match = updatedList.find((u) => u.id === currentPost.id);
      if (match) {
        setCurrentPost((curr) => (curr && curr.id === match.id ? { ...curr, ...match } : curr));
        if (match.savedSlideSettings) {
          setSlideSettings(match.savedSlideSettings);
        }
        if (match.savedGallery) {
          setGallery(match.savedGallery);
        }
      }
    }
  };

  const isCurrentPostSaved = currentPost
    ? archives.some((a) => a.id === currentPost.id)
    : false;

  // Giriş Kapısı (Login Gate)
  if (!isAuthenticated) {
    return (
      <LoginScreen
        onLoginSuccess={handleLoginSuccess}
        onGuestContinue={handleGuestContinue}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-[#0b1120] text-slate-800 dark:text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white transition-colors duration-200">
      
      {/* Top Header */}
      <Header
        hasApiKey={!!apiKey}
        onOpenSettings={() => setIsSettingsOpen(true)}
        archiveCount={archives.length}
        onOpenArchive={() => setIsArchiveOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        user={currentUser}
        onLogout={handleLogout}
        model={model}
        activeProject={activeProject}
        onOpenProjects={() => setIsProjectModalOpen(true)}
        onResetWorkspace={handleResetWorkspace}
        onOpenMetaModal={() => setIsMetaModalOpen(true)}
        onOpenMagazine={() => setIsMagazineOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Banner if API Key is Missing */}
        {!apiKey && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 flex items-center justify-between text-xs animate-fadeIn shadow-xs">
            <div className="flex items-center space-x-3 text-amber-900 dark:text-amber-200">
              <Key className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                İçerik motorunun çalışması için ücretsiz Gemini API anahtarınızı tanımlayın. (1 dakikada alınabilir)
              </span>
            </div>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold font-mono text-[11px] tracking-wider uppercase transition-colors shrink-0 ml-4 cursor-pointer"
            >
              Anahtar Tanımla
            </button>
          </div>
        )}

        {/* Error message banner */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-red-800 dark:text-red-200 text-xs flex items-center justify-between animate-fadeIn shadow-xs">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-600 dark:text-red-300 hover:text-red-900 dark:hover:text-white font-mono font-semibold text-xs ml-4 cursor-pointer"
            >
              Kapat
            </button>
          </div>
        )}

        {/* Two-Column Studio Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Input & Control Room (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="flex items-center space-x-2 pb-1 border-b border-slate-200 dark:border-slate-800">
              <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />
              <h2 className="text-xs font-mono uppercase tracking-[0.25em] text-slate-600 dark:text-slate-400 font-semibold">
                Parametre & Küratör Odası
              </h2>
            </div>

            <InputPanel
              selectedCategory={category}
              onSelectCategory={setCategory}
              selectedDecade={decade}
              onSelectDecade={setDecade}
              customTopic={customTopic}
              onChangeCustomTopic={setCustomTopic}
              onGenerate={handleGenerate}
              isLoading={isLoading}
              progressText={progressText}
              model={model}
              onOpenSettings={() => setIsSettingsOpen(true)}
              project={activeProject}
              onOpenProjects={() => setIsProjectModalOpen(true)}
            />

            {/* Quick Tips */}
            <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-100 dark:border-blue-900/70 text-[11px] text-slate-600 dark:text-slate-300 font-mono space-y-2">
              <div className="text-blue-800 dark:text-blue-300 font-semibold flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Küratör Püf Noktası:</span>
              </div>
              <p>
                Birden fazla görsel yükleyip <strong className="text-slate-900 dark:text-white">istediğiniz slaytın arkasına istediğiniz görseli</strong> atayabilirsiniz. Yapılan değişiklikleri geri almak için <kbd className="text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800 font-bold">Ctrl + Z</kbd> tuşlarını kullanabilirsiniz.
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: Output Studio & Visual Mockup (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* View Switcher Tabs (2 Clean Tabs) */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                
                {/* 1. Metin & Caption */}
                <button
                  type="button"
                  onClick={() => setActiveTab('editorial')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono flex items-center space-x-2 transition-all cursor-pointer ${
                    activeTab === 'editorial'
                      ? 'bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/20'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-500/60'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Editoryal Metin & Caption</span>
                </button>

                {/* 2. Carousel & Görsel Stüdyosu */}
                <button
                  type="button"
                  onClick={() => setActiveTab('studio')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono flex items-center space-x-2 transition-all cursor-pointer ${
                    activeTab === 'studio'
                      ? 'bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/20'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-500/60'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Carousel & Görsel Stüdyosu</span>
                  {gallery.length > 0 && (
                    <span className={`font-bold text-[9px] px-1.5 py-0.2 rounded-full ${
                      activeTab === 'studio' ? 'bg-white text-blue-700' : 'bg-blue-600 text-white'
                    }`}>
                      {gallery.length}
                    </span>
                  )}
                </button>

              </div>

              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase tracking-widest hidden sm:inline">
                Dergi Mizanpajı
              </span>
            </div>

            {/* Tab Contents */}
            {activeTab === 'editorial' ? (
              <OutputView
                post={currentPost}
                onSaveToArchive={handleSaveToArchive}
                isSaved={isCurrentPostSaved}
                onOpenEditor={() => setActiveTab('studio')}
                hasImages={gallery.length > 0}
                model={model}
              />
            ) : (
              <CarouselStudio
                post={currentPost}
                project={activeProject}
                gallery={gallery}
                onUpdateGallery={setGallery}
                slideSettings={slideSettings}
                onUpdateSlideSettings={setSlideSettings}
                onSaveToArchive={handleSaveToArchive}
                isSaved={isCurrentPostSaved}
                onOpenMetaConnect={() => setIsMetaModalOpen(true)}
                onOpenMagazine={() => setIsMagazineOpen(true)}
              />
            )}

          </div>

        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 mt-12 bg-white dark:bg-slate-900/90 transition-colors">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tracking-wider">
            POST CREATOR · EDİTORYAL İÇERİK MOTORU & BİRLEŞİK INSTAGRAM STÜDYOSU
          </p>
        </div>
      </footer>

      {/* Modals */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
        model={model}
        onSaveModel={handleSaveModel}
      />

      <ArchiveDrawer
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
        archives={archives}
        onLoadPost={handleLoadPostFromArchive}
        onDeletePost={handleDeletePost}
        onClearAll={handleClearAllArchives}
        onUpdateArchiveItem={handleUpdateArchiveItem}
        activeProject={activeProject}
        onBatchUpdateArchives={handleBatchUpdateArchives}
        onOpenMagazine={() => setIsMagazineOpen(true)}
      />

      <GuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onOpenSettings={() => {
          setIsGuideOpen(false);
          setIsSettingsOpen(true);
        }}
        onOpenProjects={() => {
          setIsGuideOpen(false);
          setIsProjectModalOpen(true);
        }}
        onOpenMeta={() => {
          setIsGuideOpen(false);
          setIsMetaModalOpen(true);
        }}
      />

      {/* Multi-Project Manager Modal */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        projects={projects}
        archives={archives}
        activeProject={activeProject}
        onSelectProject={(id) => {
          const p = projects.find((x) => x.id === id);
          if (p) handleSwitchProject(p);
        }}
        onSaveProject={(proj) => {
          try {
            saveProject(proj);
          } catch (err) {
            alert(err?.message || 'Proje kaydedilemedi.');
            return;
          }
          const updated = getAllProjects();
          setProjects(updated);
          const fresh = updated.find((p) => p.id === proj.id) || proj;
          if (fresh.id === activeProject?.id) {
            // Aktif proje düzenlendi: çalışma alanını (gönderi, görseller) silme,
            // sadece artık var olmayan kategori/filtre seçimini düzelt
            setActiveProject(fresh);
            const catIds = (fresh.categories || []).map((c) => c.id || c.name);
            if (catIds.length && !catIds.includes(category)) setCategory(catIds[0]);
            const optIds = (fresh.filterOptions || []).map((o) => o.id || o.label);
            if (optIds.length && !optIds.includes(decade)) setDecade(optIds[0]);
          } else {
            handleSwitchProject(fresh);
          }
        }}
        onDeleteProject={(id) => {
          try {
            deleteProject(id);
          } catch (err) {
            alert(err?.message || 'Proje silinemedi.');
            return;
          }
          const updated = getAllProjects();
          setProjects(updated);
          // Sadece aktif proje silindiyse geçiş yap; başka bir proje silinince
          // çalışma alanı (gönderi, görseller) korunur
          if (id === activeProject?.id) {
            handleSwitchProject(getActiveProject());
          }
        }}
      />

      {/* Meta / Instagram Connect Modal */}
      <MetaConnectModal
        isOpen={isMetaModalOpen}
        onClose={() => setIsMetaModalOpen(false)}
      />

      {/* 90's Editorial Magazine Reader Modal */}
      <MagazineModal
        isOpen={isMagazineOpen}
        onClose={() => setIsMagazineOpen(false)}
        archives={archives}
        activeProject={activeProject}
        onLoadPostToStudio={(p) => {
          handleLoadPostFromArchive(p);
          setIsMagazineOpen(false);
        }}
        onUpdateArchiveItem={handleUpdateArchiveItem}
      />

    </div>
  );
}

export default App;
