import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  HardDrive,
  Sparkles,
  Layers,
  ArrowRight,
  ExternalLink,
  Key,
  Check,
  AlertCircle,
  Loader2,
  Sun,
  Moon
} from 'lucide-react';
import {
  getStoredClientId,
  setStoredClientId,
  setStoredDriveToken,
  fetchAndStoreUserProfile,
  requestGoogleDriveAuth
} from '../services/googleDrive';

const GoogleLogo = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
    <path
      fill="#FFC107"
      d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
    />
    <path
      fill="#FF3D00"
      d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
    />
  </svg>
);

export function LoginScreen({ onLoginSuccess, onGuestContinue, theme = 'light', onToggleTheme }) {
  const [clientId, setClientId] = useState(() => getStoredClientId());
  const [showConfig, setShowConfig] = useState(false);
  const [tempClientId, setTempClientId] = useState(() => getStoredClientId());
  const [directToken, setDirectToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Preload Google Identity script (tekil ekleme — StrictMode/re-mount çiftlemesini önler)
  useEffect(() => {
    const src = 'https://accounts.google.com/gsi/client';
    if (!window.google?.accounts?.oauth2 && !document.querySelector(`script[src="${src}"]`)) {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }
  }, []);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    const activeClientId = tempClientId.trim() || clientId;

    if (!activeClientId) {
      setShowConfig(true);
      setErrorMsg('Lütfen Google OAuth Client ID bilginizi girin.');
      return;
    }

    setBusy(true);
    try {
      setStoredClientId(activeClientId);
      setClientId(activeClientId);

      const result = await requestGoogleDriveAuth(activeClientId);
      onLoginSuccess(result.user, result.token);
    } catch (err) {
      setErrorMsg(err.message || 'Google oturum açma işlemi tamamlanamadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleDirectTokenLogin = async () => {
    if (!directToken.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const token = directToken.trim();
      const user = await fetchAndStoreUserProfile(token);
      if (!user) {
        setErrorMsg('Geçersiz veya süresi dolmuş Google Drive erişim tokenı.');
        return;
      }
      setStoredDriveToken(token);
      onLoginSuccess(user, token);
    } catch (err) {
      setErrorMsg('Token doğrulanamadı: ' + err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eff6ff] via-[#f8fafc] to-[#e0f2fe] dark:from-[#0b1120] dark:via-[#0f172a] dark:to-[#0c1a30] flex flex-col items-center justify-center p-4 selection:bg-blue-600 selection:text-white relative overflow-hidden transition-colors duration-200">
      
      {/* Top-Right Theme Toggle */}
      {onToggleTheme && (
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Açık Temaya Geç' : 'Karanlık Moda Geç'}
          aria-label={theme === 'dark' ? 'Açık Temaya Geç' : 'Karanlık Moda Geç'}
          className="fixed top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-amber-300 hover:text-blue-700 dark:hover:text-amber-200 hover:border-blue-300 dark:hover:border-blue-500/70 shadow-sm backdrop-blur-md transition-all text-xs font-mono cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span className="hidden sm:inline">{theme === 'dark' ? 'Açık Tema' : 'Karanlık Mod'}</span>
        </button>
      )}

      {/* Background Ambience */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-400/15 dark:bg-blue-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-20 -right-20 w-[400px] h-[400px] bg-sky-400/15 dark:bg-sky-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Login Card */}
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-800 rounded-2xl p-7 sm:p-9 shadow-xl shadow-blue-950/10 dark:shadow-black/40 animate-fadeIn space-y-7">
        
        {/* Brand Icon & Heading */}
        <div className="text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-xl bg-gradient-to-br from-blue-500 via-blue-600 to-blue-800 flex items-center justify-center text-white font-serif font-black text-2xl tracking-tighter shadow-lg shadow-blue-600/25">
            PC
          </div>
          <div>
            <h1 className="font-serif tracking-[0.2em] text-2xl font-bold text-slate-900 dark:text-white uppercase">
              POST CREATOR
            </h1>
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tracking-widest uppercase mt-1">
              Instagram Carousel & İçerik Stüdyosu
            </p>
          </div>
        </div>

        {/* Bulut & Drive Depolama */}
        <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-100 dark:border-blue-900/70 space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-start space-x-2.5">
            <span className="text-blue-600 dark:text-blue-400 font-bold mt-0.5">•</span>
            <p>
              İçerikler ve carousel fotoğrafları <b className="text-slate-900 dark:text-white">kendi Google Drive’ınızda</b> (<code className="text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-800 px-1 rounded border border-blue-200 dark:border-blue-800 font-mono text-[11px]">Post Creator</code>) saklanır.
            </p>
          </div>
          <div className="flex items-start space-x-2.5">
            <span className="text-blue-600 dark:text-blue-400 font-bold mt-0.5">•</span>
            <p>
              Sunucuda <b className="text-slate-900 dark:text-white">hiçbir görsel veya veri tutulmaz</b>; tam gizlilik ve kullanıcı mülkiyeti esastır.
            </p>
          </div>
          <div className="flex items-start space-x-2.5">
            <span className="text-blue-600 dark:text-blue-400 font-bold mt-0.5">•</span>
            <p>
              4:5 Instagram mizanpajı, editoryal arşiv ve tek tıkla yüksek çözünürlüklü dışa aktarım.
            </p>
          </div>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-xs text-red-700 dark:text-red-300 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          {/* Primary: Google ile Giriş Yap */}
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-sans font-semibold text-sm flex items-center justify-center space-x-3 transition-all duration-200 shadow-md shadow-blue-600/20 disabled:opacity-50 active:scale-[0.99] cursor-pointer"
          >
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Google'a Bağlanılıyor...</span>
              </>
            ) : (
              <>
                <span className="bg-white rounded-full p-0.5 flex items-center justify-center">
                  <GoogleLogo />
                </span>
                <span>Google ile Giriş Yap</span>
              </>
            )}
          </button>

          {/* Secondary: Yerel Modda Devam Et */}
          <button
            type="button"
            onClick={onGuestContinue}
            className="w-full py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 font-mono text-xs transition-colors border border-slate-200 dark:border-slate-700/80 hover:border-blue-200 dark:hover:border-blue-600/70 flex items-center justify-center space-x-2 cursor-pointer"
          >
            <span>Giriş Yapmadan Devam Et (Yerel Mod)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Google OAuth Ayarları (Genişletilebilir) */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
          <button
            type="button"
            onClick={() => setShowConfig(!showConfig)}
            className="text-[11px] font-mono text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {showConfig ? 'Yapılandırmayı Gizle' : 'Google Client ID veya Token Tanımla'}
          </button>

          {showConfig && (
            <div className="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-left space-y-3 animate-fadeIn">
              <div>
                <label className="text-[10px] font-mono text-slate-600 dark:text-slate-400 block mb-1">
                  Google Cloud OAuth Client ID:
                </label>
                <input
                  type="text"
                  value={tempClientId}
                  onChange={(e) => setTempClientId(e.target.value)}
                  placeholder="...apps.googleusercontent.com"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-mono focus:outline-none focus:border-blue-500"
                />
                <p className="text-[9px] text-slate-500 dark:text-slate-400 mt-1">
                  Google Cloud Console &rarr; API & Services &rarr; Credentials &rarr; OAuth 2.0 Client ID (Web Application: <code className="text-slate-700 dark:text-slate-300">http://localhost:5173</code>)
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                <label className="text-[10px] font-mono text-slate-600 dark:text-slate-400 block mb-1">
                  Veya Doğrudan OAuth Access Token (Test İçin):
                </label>
                <div className="flex space-x-1.5">
                  <input
                    type="password"
                    value={directToken}
                    onChange={(e) => setDirectToken(e.target.value)}
                    placeholder="ya29.a0A..."
                    className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-mono focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleDirectTokenLogin}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold text-xs font-mono cursor-pointer"
                  >
                    Bağlan
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="text-center pt-1">
          <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
            Güvenli Google Drive REST API &bull; drive.file kapsamı
          </p>
        </div>

      </div>

    </div>
  );
}
