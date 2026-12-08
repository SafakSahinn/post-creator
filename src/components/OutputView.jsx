import React, { useState } from 'react';
import { Copy, Check, Bookmark, BookmarkCheck, ExternalLink, Image as ImageIcon, Sliders, Video, Film } from 'lucide-react';
import { formatInstagramCaption } from '../services/gemini';

export function OutputView({
  post,
  onSaveToArchive,
  isSaved,
  onOpenEditor,
  hasImages,
  model
}) {
  const [copied, setCopied] = useState(false);
  const [copiedQuery, setCopiedQuery] = useState(null);

  if (!post) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[480px] shadow-sm transition-colors">
        <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/70 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4">
          <ImageIcon className="w-7 h-7" />
        </div>
        <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-slate-50 mb-2 tracking-wide">
          İçerik Üretim Motoru Beklemede
        </h3>
        <p className="text-slate-500 dark:text-slate-400 text-xs max-w-md font-sans leading-relaxed">
          Sol panelden kategori ve dönemi belirleyin, isterseniz spesifik bir detay girin veya küratörün rastgele kült bir konu seçmesine izin verin.
        </p>
      </div>
    );
  }

  const handleCopyCaption = async () => {
    try {
      const captionText = formatInstagramCaption(post);
      await navigator.clipboard.writeText(captionText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Kopyalama başarısız:', err);
    }
  };

  const pinterestQueries = Array.isArray(post.pinterestQueries) && post.pinterestQueries.length > 0
    ? post.pinterestQueries.filter(Boolean)
    : (post.visualNote ? [post.visualNote] : []);
  const primaryQuery = pinterestQueries[0] || post.visualNote || post.title || '';
  const videoQuery = post.videoQuery || primaryQuery;
  const queryLabels = ['Kapak', 'Detay', 'Atmosfer'];

  const handleCopyQuery = async (text = primaryQuery, tag = 'primary') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuery(tag);
      setTimeout(() => setCopiedQuery(null), 2000);
    } catch (err) {
      console.error('Kopyalama başarısız:', err);
    }
  };

  const pinterestUrl = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(primaryQuery)}`;
  const googleImagesUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(primaryQuery)}`;
  const pexelsVideosUrl = `https://www.pexels.com/search/videos/${encodeURIComponent(videoQuery)}/`;
  const googleVideosUrl = `https://www.google.com/search?tbm=vid&q=${encodeURIComponent(primaryQuery)}`;
  const pixabayVideosUrl = `https://pixabay.com/videos/search/${encodeURIComponent(videoQuery)}/`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-8 animate-fadeIn transition-colors">
      
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 uppercase tracking-wider font-semibold">
            {post.category}
          </span>
          <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
            {post.decade}
          </span>
          {(post.activeModelUsed || model) && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center space-x-1.5" title="Bu içeriği üreten yapay zeka modeli">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Model: {post.activeModelUsed || model}</span>
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {/* Save to archive */}
          <button
            type="button"
            onClick={() => onSaveToArchive(post)}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono flex items-center space-x-1.5 transition-all cursor-pointer ${
              isSaved
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/80'
                : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 hover:border-blue-300 dark:hover:border-blue-500/70'
            }`}
            title={isSaved ? "Arşiv kaydını son haliyle güncelle" : "Arşive kaydet"}
          >
            {isSaved ? <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span>{isSaved ? 'Arşivi Güncelle' : 'Arşive Kaydet'}</span>
          </button>

          {/* Copy Caption */}
          <button
            type="button"
            onClick={handleCopyCaption}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold text-xs font-mono uppercase tracking-wider transition-all flex items-center space-x-2 shadow-sm shadow-blue-600/20 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Kopyalandı!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Instagram Metnini Kopyala</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 1. MANŞET BAŞLIK */}
      <div>
        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-blue-600 dark:text-blue-400 font-semibold mb-2">
          MANŞET BAŞLIK
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
          {post.title}
        </h1>
      </div>

      {/* 2. GİRİŞ & KANCA */}
      <div className="relative pl-5 border-l-3 border-blue-600 dark:border-blue-500 py-2 bg-blue-50/60 dark:bg-blue-950/35 rounded-r-xl pr-4">
        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-blue-700 dark:text-blue-400 mb-1">
          GİRİŞ & KANCA
        </div>
        <p className="font-serif italic text-lg sm:text-xl text-slate-800 dark:text-slate-100 leading-snug">
          "{post.hook}"
        </p>
      </div>

      {/* 3. HİKAYE & ANALİZ - 3 PARAGRAF */}
      <div className="space-y-4">
        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400 font-semibold">
          HİKAYE & ANALİZ
        </div>
        <div className="space-y-4 text-sm sm:text-base text-slate-700 dark:text-slate-300 font-sans leading-relaxed">
          {Array.isArray(post.lore) ? (
            post.lore.map((paragraph, idx) => (
              <p key={idx} className="tracking-wide">
                {paragraph}
              </p>
            ))
          ) : (
            <p className="tracking-wide">{post.lore}</p>
          )}
        </div>
      </div>

      {/* 4. GÖRSEL & VİDEO ARAMA TAVSİYESİ + STÜDYO KÖPRÜSÜ */}
      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-blue-700 dark:text-blue-400 font-semibold flex items-center space-x-1.5">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>GÖRSEL & VİDEO ARAMA TAVSİYESİ (İNGİLİZCE)</span>
          </div>
          <button
            type="button"
            onClick={() => handleCopyQuery(primaryQuery, 'primary')}
            className="text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center space-x-1 cursor-pointer"
          >
            {copiedQuery === 'primary' ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copiedQuery === 'primary' ? 'Kopyalandı' : 'Kopyala'}</span>
          </button>
        </div>

        <div className="space-y-2">
          {pinterestQueries.length > 1 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {pinterestQueries.map((q, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between gap-2 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-mono uppercase tracking-wider text-blue-700 dark:text-blue-400 font-semibold">
                      {queryLabels[idx] || `Sorgu ${idx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyQuery(q, `q-${idx}`)}
                      className="text-[10px] font-mono text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center space-x-1 cursor-pointer"
                      title="Bu sorguyu kopyala"
                    >
                      {copiedQuery === `q-${idx}` ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                  <div className="font-mono text-xs text-slate-800 dark:text-slate-200 leading-snug selection:bg-blue-600 selection:text-white">
                    {q}
                  </div>
                  <a
                    href={`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center space-x-1 px-2 py-1 rounded text-[11px] font-mono bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 hover:bg-rose-100 dark:hover:bg-rose-950/80 transition-colors"
                    title={`Pinterest'te ara: ${q}`}
                  >
                    <span>Pinterest'te Ara</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="font-mono text-sm text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 selection:bg-blue-600 selection:text-white">
              {primaryQuery}
            </div>
          )}

          {post.videoQuery && post.videoQuery !== primaryQuery && (
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <span>
                <span className="text-blue-600 dark:text-blue-400 font-semibold uppercase mr-1.5">B-Roll Video:</span>
                <span className="text-slate-800 dark:text-slate-200">{videoQuery}</span>
              </span>
              <button
                type="button"
                onClick={() => handleCopyQuery(videoQuery, 'video')}
                className="text-[10px] text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center space-x-1 cursor-pointer"
              >
                {copiedQuery === 'video' ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-3 pt-1">
          {/* Görsel ve Video Platform Butonları */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1 flex items-center space-x-1">
              <ImageIcon className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              <span>Görsel:</span>
            </span>

            <a
              href={pinterestUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 hover:bg-rose-100 dark:hover:bg-rose-950/80 transition-colors"
              title="Pinterest'te fotoğraf ara"
            >
              <span>Pinterest</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <a
              href={googleImagesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/80 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              title="Google Görsellerde fotoğraf ara"
            >
              <span>Google Görseller</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block" />

            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1 flex items-center space-x-1">
              <Video className="w-3 h-3 text-sky-600 dark:text-sky-400" />
              <span>Video:</span>
            </span>

            <a
              href={pexelsVideosUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 transition-colors"
              title={`Pexels'te ücretsiz HD B-roll ara: ${videoQuery}`}
            >
              <Film className="w-3 h-3" />
              <span>Pexels Video</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <a
              href={googleVideosUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/80 hover:bg-indigo-100 dark:hover:bg-indigo-950/80 transition-colors"
              title={`Google Videolarda ara: ${primaryQuery}`}
            >
              <span>Google Video</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <a
              href={pixabayVideosUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 hover:bg-amber-100 dark:hover:bg-amber-950/80 transition-colors"
              title={`Pixabay'de ücretsiz stok video ara: ${videoQuery}`}
            >
              <span>Pixabay Video</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Stüdyoya Geçiş Köprüsü */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onOpenEditor}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold text-xs font-mono uppercase tracking-wider transition-all flex items-center space-x-2 shadow-sm shadow-blue-600/20 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{hasImages ? 'Carousel Slaytlarını Düzenle' : 'Görselleri Yükle & Carousel Düzenle'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 5. ETİKETLER */}
      <div>
        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400 font-semibold mb-2">
          #Etiketler
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.isArray(post.hashtags) &&
            post.hashtags
              .map((t) => String(t || '').trim())
              .filter(Boolean)
              .map((tag, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-full text-xs font-mono text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/80 hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
                >
                  {tag.startsWith('#') ? tag : `#${tag}`}
                </span>
              ))}
        </div>
      </div>

    </div>
  );
}
