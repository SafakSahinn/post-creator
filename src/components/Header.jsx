import React, { useState, useEffect } from 'react';
import { Key, Bookmark, Sparkles, HelpCircle, Activity, LogOut, Cloud, Layers, PlusCircle, BookOpen } from 'lucide-react';
import { InstagramIcon } from './Icons';
import { getQuotaStats } from '../services/apiQuota';
import { getStoredMetaProfile } from '../services/instagramMeta';

function PostCreatorLogo() {
  return (
    <div className="relative w-11 h-11 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
      {/* Glow Halo */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-blue-500/25 to-sky-400/25 blur-md opacity-75 group-hover:opacity-100 transition-opacity" />
      
      {/* Crisp Blue & White Isometric Carousel Slides Logo */}
      <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-11 h-11 relative z-10 drop-shadow-[0_2px_8px_rgba(37,99,235,0.28)]">
        {/* Back Card (Rotated Slide) */}
        <rect x="13.5" y="5.5" width="25" height="30" rx="5" fill="#dbeafe" stroke="#93c5fd" strokeWidth="1.4" transform="rotate(7 26 20.5)" />
        {/* Front Primary Card */}
        <rect x="5.5" y="8" width="25" height="30" rx="5" fill="url(#pcCardGrad)" stroke="url(#pcBlueBorder)" strokeWidth="1.5" />
        {/* Header Accent Line */}
        <line x1="9" y1="13.5" x2="27" y2="13.5" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.9" />
        {/* Center Star / Aperture Spark */}
        <path d="M18 18.5L19.2 22.2L23 23.5L19.2 24.8L18 28.5L16.8 24.8L13 23.5L16.8 22.2L18 18.5Z" fill="#ffffff" />
        {/* Carousel 4 Indicator Dots */}
        <circle cx="11.5" cy="33" r="1.2" fill="#ffffff" />
        <circle cx="15.5" cy="33" r="1.2" fill="#ffffff" fillOpacity="0.45" />
        <circle cx="19.5" cy="33" r="1.2" fill="#ffffff" fillOpacity="0.45" />
        <circle cx="23.5" cy="33" r="1.2" fill="#ffffff" fillOpacity="0.45" />
        
        {/* Gradients */}
        <defs>
          <linearGradient id="pcCardGrad" x1="5.5" y1="8" x2="30.5" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3b82f6" />
            <stop offset="1" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="pcBlueBorder" x1="5.5" y1="8" x2="30.5" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="#bfdbfe" />
            <stop offset="0.5" stopColor="#60a5fa" />
            <stop offset="1" stopColor="#1e40af" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function Header({
  hasApiKey,
  onOpenSettings,
  archiveCount,
  onOpenArchive,
  onOpenGuide,
  user,
  onLogout,
  model,
  activeProject,
  onOpenProjects,
  onResetWorkspace,
  onOpenMetaModal,
  onOpenMagazine
}) {
  const [quota, setQuota] = useState(() => getQuotaStats());
  const [metaProfile, setMetaProfile] = useState(() => getStoredMetaProfile());

  useEffect(() => {
    const handleUpdate = () => {
      setQuota(getQuotaStats());
      setMetaProfile(getStoredMetaProfile());
    };
    window.addEventListener('lore_quota_updated', handleUpdate);
    window.addEventListener('lore_meta_profile_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('lore_quota_updated', handleUpdate);
      window.removeEventListener('lore_meta_profile_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
        
        {/* Brand / Logo (Tıklandığında Boş Çalışma Alanı / Stüdyo Sıfırlama) */}
        <div className="flex items-center gap-3 xl:gap-4 shrink-0">
          <button
            type="button"
            onClick={onResetWorkspace}
            className="flex items-center gap-3.5 shrink-0 whitespace-nowrap text-left group cursor-pointer focus:outline-none transition-all select-none"
            title="Yeni Boş Çalışma Alanı Aç (Stüdyoyu Sıfırla)"
          >
            <PostCreatorLogo />
            <div className="hidden md:block">
              <div className="flex items-center space-x-2">
                <span className="font-serif tracking-[0.2em] text-lg font-black text-slate-900 uppercase group-hover:text-blue-600 transition-colors">
                  POST CREATOR
                </span>
                <span className="text-[9px] tracking-widest uppercase font-mono px-2 py-0.5 rounded border border-blue-200 text-blue-700 bg-blue-50 font-semibold">
                  Studio
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-mono tracking-wider group-hover:text-slate-700 transition-colors flex items-center space-x-1.5 whitespace-nowrap">
                <span>INSTAGRAM CAROUSEL STÜDYOSU</span>
              </p>
            </div>
          </button>

          {/* Active Project Pill / Switcher */}
          {activeProject && (
            <button
              type="button"
              onClick={onOpenProjects}
              className="hidden xl:flex shrink-0 whitespace-nowrap items-center space-x-2.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/70 hover:border-blue-300 transition-all text-left group ml-2 cursor-pointer"
              title="Aktif projeyi değiştirin veya yeni proje oluşturun"
            >
              <div className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-mono font-bold bg-blue-100 text-blue-700 border border-blue-200">
                {activeProject.shortCode?.slice(0, 2) || 'PC'}
              </div>
              <div className="leading-tight">
                <div className="text-[9px] font-mono uppercase text-slate-500 group-hover:text-blue-600">
                  Proje
                </div>
                <div className="text-xs font-serif font-bold text-slate-900 group-hover:text-blue-700 transition-colors truncate max-w-[110px]">
                  {activeProject.name || 'Lore Magazine'}
                </div>
              </div>
              <Layers className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors ml-0.5" />
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
          {/* Guide / How to use */}
          <button
            type="button"
            onClick={onOpenGuide}
            className="flex shrink-0 whitespace-nowrap items-center space-x-1.5 px-2 sm:px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/50 transition-all text-xs font-mono cursor-pointer"
            title="Kullanım Rehberi"
            aria-label="Kullanım Rehberi"
          >
            <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
            <span className="sr-only">Rehber</span>
          </button>

          {/* Archive / History */}
          <button
            onClick={onOpenArchive}
            title="Arşiv"
            className="flex shrink-0 whitespace-nowrap items-center space-x-2 px-2.5 py-2 rounded-lg border border-slate-200 text-slate-700 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/50 transition-all text-xs font-mono bg-white cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden lg:inline">Arşiv</span>
            {archiveCount > 0 && (
              <span className="bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {archiveCount}
              </span>
            )}
          </button>

          {/* 90's Editorial Magazine Mode */}
          <button
            onClick={onOpenMagazine}
            title="Gönderileri 90'lar Editoryal Dergisi ve Temiz Fotoğraf Formatında Oku"
            className="flex shrink-0 whitespace-nowrap items-center space-x-1.5 px-2.5 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:text-white hover:border-blue-600 hover:bg-blue-600 transition-all text-xs font-mono shadow-xs cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="font-semibold hidden lg:inline">90'lar Dergisi</span>
          </button>

          {/* Meta / Instagram Connect */}
          <button
            onClick={onOpenMetaModal}
            title={metaProfile ? `@${metaProfile.username} (Instagram Bağlı) - Ayarlar için tıklayın` : 'Meta / Instagram Otomatik Paylaşım & Zamanlama Bağla'}
            className={`flex shrink-0 whitespace-nowrap items-center space-x-1.5 px-2.5 py-2 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
              metaProfile
                ? 'border-pink-200 bg-pink-50 text-pink-700 hover:border-pink-300 hover:bg-pink-100'
                : 'border-slate-200 bg-white text-slate-600 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/50'
            }`}
          >
            <InstagramIcon className={`w-3.5 h-3.5 ${metaProfile ? 'text-pink-600' : 'text-slate-500'}`} />
            <span className="sr-only">
              {metaProfile ? `@${metaProfile.username}` : 'Instagram'}
            </span>
            {metaProfile && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
          </button>

          {/* API Key Status & Quota Display */}
          <button
            onClick={onOpenSettings}
            title={hasApiKey ? `Model: ${model || 'gemini-4-hydrogen'} | Bugün Kalan: ${quota.remaining} / ${quota.dailyLimit} istek` : 'API Anahtarı Tanımlayın'}
            className={`flex shrink-0 whitespace-nowrap items-center space-x-2 px-2.5 py-2 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
              hasApiKey
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-300 hover:bg-emerald-100/70"
                : "border-amber-300 bg-amber-50 text-amber-800 animate-pulse hover:border-amber-400"
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <div className="flex items-center space-x-1.5">
              <span className={hasApiKey ? 'hidden xl:inline' : 'hidden lg:inline'}>{hasApiKey ? "API Aktif" : "API Anahtarı Girin"}</span>
              {hasApiKey && (
                <>
                  <span className="hidden lg:inline text-[10px] text-emerald-700 bg-white px-1.5 py-0.2 rounded border border-emerald-200">
                    {quota.remaining.toLocaleString('tr-TR')} Hak
                  </span>
                </>
              )}
            </div>
            <span
              className={`w-2 h-2 shrink-0 rounded-full ${
                hasApiKey ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
          </button>

          {/* User Account / Logout */}
          <div className="flex shrink-0 items-center space-x-2 pl-2 border-l border-slate-200">
            {user ? (
              <div className="flex items-center space-x-2">
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt=""
                    className="w-7 h-7 rounded-full border border-blue-200 object-cover"
                    title={user.email}
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-mono font-bold text-xs flex items-center justify-center border border-blue-200">
                    {user.name?.charAt(0) || 'G'}
                  </div>
                )}
                <button
                  type="button"
                  onClick={onLogout}
                  title="Oturumu Kapat"
                  className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onLogout}
                title="Giriş Ekranına Dön"
                className="flex whitespace-nowrap items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono text-slate-600 hover:text-blue-700 bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-blue-50 transition-all cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden xl:inline">Giriş Yap</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </header>
  );
}
