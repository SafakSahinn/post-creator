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
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm space-y-7">
      
      {/* 00. AKTİF PROJE BİLGİ BANDI */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold bg-blue-600 text-white shadow-xs">
            {project?.shortCode?.slice(0, 2) || 'PC'}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-serif font-bold text-sm text-slate-900 tracking-wide">
                {project?.name || 'Lore Magazine'}
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded border border-blue-200 bg-blue-50 text-blue-700 uppercase font-semibold">
                {project?.badge || 'Proje'}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-sans truncate max-w-[260px] sm:max-w-xs">
              {project?.tagline || 'Kapsamlı İçerik & Mizanpaj Stüdyosu'}
            </p>
          </div>
        </div>

        {onOpenProjects && (
          <button
            type="button"
            onClick={onOpenProjects}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-slate-700 hover:text-blue-700 text-[11px] font-mono flex items-center space-x-1 transition-all cursor-pointer"
            title="Farklı bir projeye geçin veya yeni proje ekleyin"
          >
            <Layers className="w-3 h-3 text-blue-600" />
            <span className="hidden sm:inline">Projeyi Değiştir</span>
            <ChevronRight className="w-3 h-3 opacity-60" />
          </button>
        )}
      </div>

      {/* 1. KATEGORİ SEÇİMİ */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-mono uppercase tracking-[0.2em] text-blue-700 font-semibold flex items-center space-x-2">
            <span>01 / Kategori</span>
          </label>
          <span className="text-[11px] text-slate-400 font-mono truncate max-w-[200px]">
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
                    ? 'border-blue-600 bg-blue-50/80 shadow-sm shadow-blue-600/10 ring-1 ring-blue-600/25'
                    : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                {/* Hover Bilgi Kutusu (Tooltip) */}
                {cat.tooltip && (
                  <div className={`pointer-events-none absolute ${tooltipPos} bottom-full mb-2.5 w-60 sm:w-72 p-3 bg-white border border-blue-200 rounded-xl shadow-xl shadow-slate-900/10 hidden group-hover:block z-50 text-left`}>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-1.5">
                      <span className="font-serif font-bold text-xs text-blue-700 tracking-wide">
                        {cat.tooltip.title || cat.name}
                      </span>
                      {cat.badge && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 border border-blue-200">
                          {cat.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed font-sans mb-1.5">
                      {cat.tooltip.description}
                    </p>
                    {cat.tooltip.examples && (
                      <div className="text-[10px] font-mono text-slate-600 bg-slate-50 p-2 rounded border border-slate-200">
                        <span className="text-blue-700 font-semibold">Örnekler: </span>
                        <span>{cat.tooltip.examples}</span>
                      </div>
                    )}
                    {/* Arrow */}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-4 border-transparent border-t-blue-200" />
                  </div>
                )}

                <div className="flex items-center justify-between gap-1.5 mb-2 min-w-0">
                  <div
                    className={`p-2 shrink-0 rounded-lg ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-500 group-hover:text-blue-600 group-hover:border-blue-200'
                    } transition-colors`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  {cat.badge && (
                    <span
                      className={`text-[9px] font-mono tracking-wider px-1.5 py-0.5 rounded truncate min-w-0 ${
                        isSelected
                          ? 'text-blue-700 bg-blue-100 font-semibold'
                          : 'text-slate-500 bg-white border border-slate-200'
                      }`}
                    >
                      {cat.badge}
                    </span>
                  )}
                </div>
                <div className="font-serif font-bold text-sm text-slate-900 tracking-wide truncate">
                  {cat.name || catId}
                </div>
                <div className="text-[11px] text-slate-500 truncate mt-0.5 font-sans">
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
          <label className="text-xs font-mono uppercase tracking-[0.2em] text-blue-700 font-semibold flex items-center space-x-2">
            <span>{filterTypeLabel}</span>
          </label>
          <span className="text-[11px] text-slate-400 font-mono">{filterCategoryTitle}</span>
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
                    ? 'border-blue-600 bg-blue-50/80 text-blue-900 shadow-sm shadow-blue-600/10 ring-1 ring-blue-600/25'
                    : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                {/* Hover Bilgi Kutusu (Tooltip) */}
                {opt.tooltip && (
                  <div className={`pointer-events-none absolute ${tooltipPos} bottom-full mb-2.5 w-60 sm:w-72 p-3 bg-white border border-blue-200 rounded-xl shadow-xl shadow-slate-900/10 hidden group-hover:block z-50 text-left`}>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-1.5">
                      <span className="font-serif font-bold text-xs text-blue-700 tracking-wide">
                        {opt.tooltip.title || opt.label}
                      </span>
                    </div>
                    {opt.tooltip.spirit && (
                      <p className="text-[11px] text-slate-600 leading-relaxed font-sans mb-1.5">
                        {opt.tooltip.spirit}
                      </p>
                    )}
                    {opt.tooltip.highlights && (
                      <div className="text-[10px] font-mono text-slate-600 bg-slate-50 p-2 rounded border border-slate-200">
                        <span className="text-blue-700 font-semibold">Öne Çıkanlar: </span>
                        <span>{opt.tooltip.highlights}</span>
                      </div>
                    )}
                    {/* Arrow */}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-4 border-transparent border-t-blue-200" />
                  </div>
                )}

                <div className="font-serif font-bold text-sm tracking-wide truncate">
                  {opt.label || optId}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 truncate font-mono">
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
          <label className="text-xs font-mono uppercase tracking-[0.2em] text-blue-700 font-semibold">
            03 / Özel Konu <span className="text-slate-400 text-[10px] font-normal">(Opsiyonel)</span>
          </label>
          
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleRandomPick}
              className="text-[11px] font-mono text-blue-700 hover:text-blue-900 flex items-center space-x-1 py-0.5 px-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 transition-all cursor-pointer"
              title="Küratörün seçtiği konulardan birini ata"
            >
              <Dice5 className="w-3.5 h-3.5" />
              <span>Rastgele Konu</span>
            </button>

            {activeInspirations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowInspirations(!showInspirations)}
                className="text-[11px] font-mono text-slate-600 hover:text-blue-700 py-0.5 px-2 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 transition-all cursor-pointer"
              >
                {showInspirations ? 'Listeyi Gizle' : 'Örnek Konular'}
              </button>
            )}
          </div>
        </div>

        {/* Curated list dropdown/drawer */}
        {showInspirations && activeInspirations.length > 0 && (
          <div className="mb-3 p-3 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5 animate-fadeIn">
            <div className="text-[10px] font-mono uppercase text-slate-500 tracking-wider mb-1 flex items-center space-x-1.5">
              <Flame className="w-3 h-3 text-blue-600" />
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
                className="w-full text-left text-xs text-slate-700 hover:text-blue-800 hover:bg-white p-2 rounded-lg transition-colors flex items-center justify-between group cursor-pointer"
              >
                <span className="truncate pr-2">"{item}"</span>
                <span className="text-[10px] font-mono text-blue-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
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
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-20 py-3.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 font-sans transition-all"
          />
          {customTopic && (
            <button
              type="button"
              onClick={() => onChangeCustomTopic('')}
              className="absolute right-3.5 top-3.5 text-xs text-slate-400 hover:text-slate-700 font-mono cursor-pointer"
            >
              Temizle
            </button>
          )}
        </div>
      </div>

      {/* Aktif Model & Üretim Bilgisi */}
      <div className="flex items-center justify-between px-1 text-[11px] font-mono">
        <div className="flex items-center space-x-1.5 text-slate-500">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Kullanılan Model:</span>
          <span className="text-blue-700 font-semibold">{model || 'gemini-4-hydrogen'}</span>
        </div>
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-[10px] text-slate-500 hover:text-blue-700 underline transition-colors cursor-pointer"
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
          className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 active:scale-[0.99] text-white font-serif font-black tracking-[0.15em] text-sm uppercase transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-600/25 flex items-center justify-center space-x-3 cursor-pointer"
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
