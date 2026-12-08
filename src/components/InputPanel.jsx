import React, { useState } from 'react';
import {
  Sparkles,
  Shirt,
  Film,
  Utensils,
  Box,
  Dice5,
  Flame,
  RefreshCw,
  Code,
  Cpu,
  HardDrive,
  Zap,
  Camera,
  Clapperboard,
  UserCheck,
  Palette,
  Home,
  Feather,
  Compass,
  Layers,
  ChevronRight
} from 'lucide-react';
import { BUILTIN_PROJECTS } from '../services/projects';

const ICON_MAP = {
  Shirt,
  Film,
  Utensils,
  Box,
  Code,
  Cpu,
  HardDrive,
  Zap,
  Camera,
  Clapperboard,
  UserCheck,
  Palette,
  Home,
  Feather,
  Compass,
  Sparkles,
  Layers
};

export function InputPanel({
  selectedCategory,
  onSelectCategory,
  selectedDecade,
  onSelectDecade,
  customTopic,
  onChangeCustomTopic,
  onGenerate,
  isLoading,
  progressText,
  model,
  onOpenSettings,
  project = BUILTIN_PROJECTS[0],
  onOpenProjects
}) {
  const [showInspirations, setShowInspirations] = useState(false);

  const categories = project?.categories || BUILTIN_PROJECTS[0].categories;
  const filterOptions = project?.filterOptions || BUILTIN_PROJECTS[0].filterOptions;
  const filterTypeLabel = project?.filterTypeLabel || '02 / DÖNEM RUHUNU BELİRLE';
  const filterCategoryTitle = project?.filterCategoryTitle || 'Kronoloji';
  const buttonText = project?.buttonText || 'İçeriği Üret';

  // Get current curated inspirations based on selected category & filter
  const activeInspirations = project?.curatedTopics?.[selectedCategory]?.[selectedDecade] || [];

  const handleRandomPick = () => {
    if (activeInspirations.length > 0) {
      const random = activeInspirations[Math.floor(Math.random() * activeInspirations.length)];
      onChangeCustomTopic(random);
    } else {
      onChangeCustomTopic(`${selectedCategory} alanında ${selectedDecade} için en çarpıcı kült detayı analiz et`);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-sm space-y-7 transition-colors">
      
      {/* 00. AKTİF PROJE BİLGİ BANDI */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold bg-blue-600 text-white shadow-xs">
            {project?.shortCode?.slice(0, 2) || 'PC'}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-serif font-bold text-sm text-slate-900 dark:text-slate-50 tracking-wide">
                {project?.name || 'Lore Magazine'}
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 uppercase font-semibold">
                {project?.badge || 'Proje'}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-sans truncate max-w-[260px] sm:max-w-xs">
              {project?.tagline || 'Kapsamlı İçerik & Mizanpaj Stüdyosu'}
            </p>
          </div>
        </div>

        {onOpenProjects && (
          <button
            type="button"
            onClick={onOpenProjects}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:border-blue-300 dark:hover:border-blue-600 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 text-[11px] font-mono flex items-center space-x-1 transition-all cursor-pointer"
            title="Farklı bir projeye geçin veya yeni proje ekleyin"
          >
            <Layers className="w-3 h-3 text-blue-600 dark:text-blue-400" />
            <span className="hidden sm:inline">Projeyi Değiştir</span>
            <ChevronRight className="w-3 h-3 opacity-60" />
          </button>
        )}
      </div>

      {/* 1. KATEGORİ SEÇİMİ */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-mono uppercase tracking-[0.2em] text-blue-700 dark:text-blue-400 font-semibold flex items-center space-x-2">
            <span>01 / Kategori</span>
          </label>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate max-w-[200px]">
            {categories.map((c) => c.name || c.id).join(' · ')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {categories.map((cat, idx) => {
            const catId = cat.id || cat.name;
            const Icon = (cat.iconName && ICON_MAP[cat.iconName]) ? ICON_MAP[cat.iconName] : Box;
            const isSelected = selectedCategory === catId;
            const isFirst = idx === 0;
            const isLast = idx === categories.length - 1;
            const tooltipPos = isFirst
              ? 'left-0'
              : isLast
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2';

            return (
              <button
                key={catId}
                type="button"
                onClick={() => onSelectCategory(catId)}
                className={`relative p-3.5 rounded-xl border text-left transition-all duration-200 group cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 dark:border-blue-500 bg-blue-50/80 dark:bg-blue-950/50 shadow-sm shadow-blue-600/10 ring-1 ring-blue-600/25 dark:ring-blue-500/35'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 hover:border-blue-300 dark:hover:border-blue-600/70 hover:bg-blue-50/40 dark:hover:bg-blue-950/30'
                }`}
              >
                {/* Hover Bilgi Kutusu (Tooltip) */}
                {cat.tooltip && (
                  <div className={`pointer-events-none absolute ${tooltipPos} bottom-full mb-2.5 w-60 sm:w-72 p-3 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-xl shadow-xl shadow-slate-900/10 dark:shadow-black/50 hidden group-hover:block z-50 text-left`}>
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1.5">
                      <span className="font-serif font-bold text-xs text-blue-700 dark:text-blue-400 tracking-wide">
                        {cat.tooltip.title || cat.name}
                      </span>
                      {cat.badge && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {cat.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-sans mb-1.5">
                      {cat.tooltip.description}
                    </p>
                    {cat.tooltip.examples && (
                      <div className="text-[10px] font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 p-2 rounded border border-slate-200 dark:border-slate-700">
                        <span className="text-blue-700 dark:text-blue-400 font-semibold">Örnekler: </span>
                        <span>{cat.tooltip.examples}</span>
                      </div>
                    )}
                    {/* Arrow */}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-4 border-transparent border-t-blue-200 dark:border-t-blue-800" />
                  </div>
                )}

                <div className="flex items-center justify-between gap-1.5 mb-2 min-w-0">
                  <div
                    className={`p-2 shrink-0 rounded-lg ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:border-blue-200 dark:group-hover:border-blue-700'
                    } transition-colors`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  {cat.badge && (
                    <span
                      className={`text-[9px] font-mono tracking-wider px-1.5 py-0.5 rounded truncate min-w-0 ${
                        isSelected
                          ? 'text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/70 font-semibold'
                          : 'text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {cat.badge}
                    </span>
                  )}
                </div>
                <div className="font-serif font-bold text-sm text-slate-900 dark:text-slate-50 tracking-wide truncate">
                  {cat.name || catId}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-sans">
                  {cat.sublabel || cat.shortSubtitle || ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. DÖNEM VEYA ODAK SEÇİMİ */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-mono uppercase tracking-[0.2em] text-blue-700 dark:text-blue-400 font-semibold flex items-center space-x-2">
            <span>{filterTypeLabel}</span>
          </label>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">{filterCategoryTitle}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2">
          {filterOptions.map((opt, idx) => {
            const optId = opt.id || opt.label;
            const isSelected = selectedDecade === optId;
            const tooltipPos = idx === 0
              ? 'left-0'
              : idx === filterOptions.length - 1
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2';

            return (
              <button
                key={optId}
                type="button"
                onClick={() => onSelectDecade(optId)}
                className={`relative py-3 px-3 rounded-xl border text-center transition-all group cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 dark:border-blue-500 bg-blue-50/80 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100 shadow-sm shadow-blue-600/10 ring-1 ring-blue-600/25 dark:ring-blue-500/35'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-600/70 hover:bg-blue-50/40 dark:hover:bg-blue-950/30'
                }`}
              >
                {/* Hover Bilgi Kutusu (Tooltip) */}
                {opt.tooltip && (
                  <div className={`pointer-events-none absolute ${tooltipPos} bottom-full mb-2.5 w-60 sm:w-72 p-3 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-xl shadow-xl shadow-slate-900/10 dark:shadow-black/50 hidden group-hover:block z-50 text-left`}>
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1.5">
                      <span className="font-serif font-bold text-xs text-blue-700 dark:text-blue-400 tracking-wide">
                        {opt.tooltip.title || opt.label}
                      </span>
                    </div>
                    {opt.tooltip.spirit && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-sans mb-1.5">
                        {opt.tooltip.spirit}
                      </p>
                    )}
                    {opt.tooltip.highlights && (
                      <div className="text-[10px] font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 p-2 rounded border border-slate-200 dark:border-slate-700">
                        <span className="text-blue-700 dark:text-blue-400 font-semibold">Öne Çıkanlar: </span>
                        <span>{opt.tooltip.highlights}</span>
                      </div>
                    )}
                    {/* Arrow */}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-4 border-transparent border-t-blue-200 dark:border-t-blue-800" />
                  </div>
                )}

                <div className="font-serif font-bold text-sm tracking-wide truncate">
                  {opt.label || optId}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate font-mono">
                  {opt.sublabel || opt.shortSubtitle || ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. ÖZEL KONU (OPSİYONEL) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-mono uppercase tracking-[0.2em] text-blue-700 dark:text-blue-400 font-semibold">
            03 / Özel Konu <span className="text-slate-400 dark:text-slate-500 text-[10px] font-normal">(Opsiyonel)</span>
          </label>
          
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleRandomPick}
              className="text-[11px] font-mono text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-white flex items-center space-x-1 py-0.5 px-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-all cursor-pointer"
              title="Küratörün seçtiği konulardan birini ata"
            >
              <Dice5 className="w-3.5 h-3.5" />
              <span>Rastgele Konu</span>
            </button>

            {activeInspirations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowInspirations(!showInspirations)}
                className="text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 py-0.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-all cursor-pointer"
              >
                {showInspirations ? 'Listeyi Gizle' : 'Örnek Konular'}
              </button>
            )}
          </div>
        </div>

        {/* Curated list dropdown/drawer */}
        {showInspirations && activeInspirations.length > 0 && (
          <div className="mb-3 p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/35 border border-blue-100 dark:border-blue-900/70 space-y-1.5 animate-fadeIn">
            <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400 tracking-wider mb-1 flex items-center space-x-1.5">
              <Flame className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              <span>{selectedCategory} · {selectedDecade} Arşivinden Çarpıcı Fikirler:</span>
            </div>
            {activeInspirations.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onChangeCustomTopic(item);
                  setShowInspirations(false);
                }}
                className="w-full text-left text-xs text-slate-700 dark:text-slate-200 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-white dark:hover:bg-slate-800 p-2 rounded-lg transition-colors flex items-center justify-between group cursor-pointer"
              >
                <span className="truncate pr-2">"{item}"</span>
                <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 font-semibold opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  Seç &rarr;
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="relative">
          <input
            type="text"
            value={customTopic}
            onChange={(e) => onChangeCustomTopic(e.target.value)}
            placeholder="Boş bırakırsanız küratör projeye uygun en çarpıcı konuyu kendisi seçer..."
            className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl pl-4 pr-20 py-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 font-sans transition-all"
          />
          {customTopic && (
            <button
              type="button"
              onClick={() => onChangeCustomTopic('')}
              className="absolute right-3.5 top-3.5 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-mono cursor-pointer"
            >
              Temizle
            </button>
          )}
        </div>
      </div>

      {/* Aktif Model & Üretim Bilgisi */}
      <div className="flex items-center justify-between px-1 text-[11px] font-mono">
        <div className="flex items-center space-x-1.5 text-slate-500 dark:text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Kullanılan Model:</span>
          <span className="text-blue-700 dark:text-blue-400 font-semibold">{model || 'gemini-4-hydrogen'}</span>
        </div>
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-[10px] text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 underline transition-colors cursor-pointer"
          >
            Modeli Değiştir
          </button>
        )}
      </div>

      {/* ÜRET BUTONU */}
      <div className="pt-1">
        <button
          type="button"
          disabled={isLoading}
          onClick={onGenerate}
          className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 dark:from-blue-600 dark:to-blue-500 dark:hover:from-blue-500 dark:hover:to-blue-400 active:scale-[0.99] text-white font-serif font-black tracking-[0.15em] text-sm uppercase transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-600/25 flex items-center justify-center space-x-3 cursor-pointer"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-white" />
              <span>{progressText || `${model || 'Gemini'} ile Kürate Ediliyor...`}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-white" />
              <span>{buttonText}</span>
            </>
          )}
        </button>
      </div>

    </div>
  );
}
