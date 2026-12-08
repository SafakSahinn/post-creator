import React, { useState, useEffect } from 'react';
import { X, Key, ExternalLink, Check, AlertCircle, ShieldCheck, Gauge, RotateCcw, RefreshCw } from 'lucide-react';
import { probeWorkingModels, getCachedModelProbe, pickBestModel } from '../services/gemini';
import { getQuotaStats, resetQuotaStats } from '../services/apiQuota';

export function SettingsModal({ isOpen, onClose, apiKey, onSaveApiKey, model, onSaveModel }) {
  const [tempKey, setTempKey] = useState(apiKey || '');
  const [showKey, setShowKey] = useState(false);
  const [tempModel, setTempModel] = useState(model || '');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { success: bool, message: string }
  const [quotaStats, setQuotaStats] = useState(() => getQuotaStats());
  // Model taraması: her model gerçekten denenir, yalnız cevap verenler (ok/yoğun) seçilebilir
  const [probe, setProbe] = useState({ results: null, at: null, key: '', loading: false, done: 0, total: 0, error: null });

  const runProbe = async (key, force) => {
    const trimmed = (key || '').trim();
    if (!trimmed) return null;
    setProbe((p) => ({ ...p, loading: true, done: 0, total: 0, error: null }));
    try {
      const results = await probeWorkingModels(trimmed, {
        force,
        onProgress: (done, total) => setProbe((p) => ({ ...p, done, total }))
      });
      setProbe({ results, at: Date.now(), key: trimmed, loading: false, done: 0, total: 0, error: null });
      setQuotaStats(getQuotaStats());
      return results;
    } catch (err) {
      setProbe((p) => ({ ...p, loading: false, error: err.message }));
      return null;
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setQuotaStats(getQuotaStats());
    setTempKey(apiKey || '');
    setTempModel(model || '');
    setTestResult(null);
    if (!apiKey?.trim()) {
      setProbe({ results: null, at: null, key: '', loading: false, done: 0, total: 0, error: null });
      return;
    }
    const trimmed = apiKey.trim();
    const cached = getCachedModelProbe(trimmed);
    if (cached) setProbe({ results: cached.results, at: cached.at, key: trimmed, loading: false, done: 0, total: 0, error: null });
    else runProbe(trimmed, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectable = (probe.results || []).filter((r) => r.status !== 'dead');
  const deadCount = (probe.results || []).filter((r) => r.status === 'dead').length;
  const recommendedId = pickBestModel(probe.results);
  const isSelectable = (id) => selectable.some((r) => r.id === id);
  const trimmedTempKey = tempKey.trim();
  const keyChanged = Boolean(trimmedTempKey) && trimmedTempKey !== (probe.key || (apiKey || '').trim());

  const handleDirectSave = () => {
    if (!tempKey.trim()) {
      setTestResult({ success: false, message: 'Lütfen bir API anahtarı girin.' });
      return;
    }
    onSaveApiKey(tempKey.trim());
    // Çalışmayan model kaydedilmez
    if (isSelectable(tempModel)) onSaveModel(tempModel);
    setTestResult({ success: true, message: 'Kaydedildi!' });
    setTimeout(() => {
      onClose();
    }, 600);
  };

  const handleTestAndSave = async () => {
    if (!tempKey.trim()) {
      setTestResult({ success: false, message: 'Lütfen bir API anahtarı girin.' });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      // Anahtar değiştiyse ya da hiç taranmadıysa modelleri baştan dene
      const results = await runProbe(tempKey, keyChanged || !probe.results);
      if (!results) throw new Error('Modeller denenemedi. API anahtarınızı kontrol edin.');
      const working = results.filter((r) => r.status !== 'dead');
      if (!working.length) throw new Error('Bu anahtarla çalışan model bulunamadı.');

      const chosen = working.some((r) => r.id === tempModel) ? tempModel : pickBestModel(results);

      onSaveApiKey(tempKey.trim());
      onSaveModel(chosen);
      setTempModel(chosen);

      setTestResult({
        success: true,
        message: `Bağlantı başarılı! ${working.length} model çalışıyor. (${chosen} aktif edildi)`
      });

      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      setTestResult({
        success: false,
        message: `Hata: ${err.message}`
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 dark:bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 shadow-2xl shadow-slate-900/15 dark:shadow-black/60 my-auto">
        
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Ayarları kapat"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white tracking-wide">
              Gemini API Ayarları
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Kişisel ve Ücretsiz Yapay Zeka Motoru
            </p>
          </div>
        </div>

        {/* Explanation */}
        <div className="mb-5 p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-100 dark:border-blue-900/70 text-xs text-slate-700 dark:text-slate-300 space-y-2">
          <div className="flex items-center space-x-2 text-blue-700 dark:text-blue-400 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>%100 Ücretsiz ve Güvenli</span>
          </div>
          <p>
            Google AI Studio bireysel kullanım için ücretsizdir. API anahtarınız sunuculara gönderilmez, sadece tarayıcınızın yerel hafızasında saklanır.
          </p>
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1.5 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline pt-1 font-mono font-medium"
          >
            <span>Google AI Studio'dan Ücretsiz Anahtar Al</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Kalan İstek Hakkı & Kota Kartı */}
        <div className="mb-5 p-4 rounded-xl bg-gradient-to-br from-emerald-50/80 via-white to-blue-50/70 dark:from-emerald-950/35 dark:via-slate-900 dark:to-blue-950/35 border border-emerald-200 dark:border-emerald-800/70 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-emerald-700 dark:text-emerald-400 font-mono text-xs font-semibold">
              <Gauge className="w-4 h-4" />
              <span>Google AI Studio Kota & İstek Durumu</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Ücretsiz Tier
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 py-1">
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-center shadow-xs">
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 block">Kalan İstek</span>
              <span className="text-base font-mono font-bold text-emerald-600 dark:text-emerald-400 block">
                {quotaStats.remaining.toLocaleString('tr-TR')}
              </span>
              <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 block">/ {quotaStats.dailyLimit} Günlük</span>
            </div>

            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-center shadow-xs">
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 block">Bugün Kullanılan</span>
              <span className="text-base font-mono font-bold text-slate-900 dark:text-white block">
                {quotaStats.used.toLocaleString('tr-TR')}
              </span>
              <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 block">istek üretildi</span>
            </div>

            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-center shadow-xs">
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 block">Hız Limiti</span>
              <span className="text-base font-mono font-bold text-blue-600 dark:text-blue-400 block">
                {quotaStats.rpmLimit} RPM
              </span>
              <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 block">istek / dakika</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
              <span>Günlük Kullanım: %{quotaStats.percentUsed}</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">%{quotaStats.percentRemaining} Kullanılabilir</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.max(3, quotaStats.percentRemaining)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 dark:text-slate-400 pt-0.5">
            <span>Kota her gün 00:00'da sıfırlanır (ücretsiz).</span>
            <button
              type="button"
              onClick={() => {
                resetQuotaStats();
                setQuotaStats(getQuotaStats());
              }}
              className="text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 flex items-center space-x-1 transition-colors cursor-pointer"
              title="Günlük sayacı sıfırla"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Sayacı Sıfırla</span>
            </button>
          </div>
        </div>

        {/* API Key Input */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-200 font-semibold mb-1.5">
              Google Gemini API Anahtarı
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={tempKey}
                onChange={(e) => setTempKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 pr-20 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 font-mono transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-2.5 text-xs text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 font-mono cursor-pointer"
              >
                {showKey ? 'Gizle' : 'Göster'}
              </button>
            </div>
          </div>

          {/* Model selection */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-200 font-semibold mb-1.5 flex items-center justify-between">
              <span>Yapay Zeka Modeli</span>
              <button
                type="button"
                disabled={probe.loading || !tempKey.trim()}
                onClick={() => runProbe(tempKey, true)}
                className="text-[10px] font-normal normal-case tracking-normal text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 disabled:opacity-40 flex items-center space-x-1 transition-colors cursor-pointer"
                title="Hesabındaki modelleri yeniden dene"
              >
                <RefreshCw className={`w-3 h-3 ${probe.loading ? 'animate-spin' : ''}`} />
                <span>{probe.loading ? 'Deneniyor…' : 'Modelleri Yeniden Tara'}</span>
              </button>
            </label>

            {!tempKey.trim() ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono py-2">Modelleri görmek için önce API anahtarını girin.</p>
            ) : probe.loading && !probe.results ? (
              <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono py-2">
                Hesabındaki modeller tek tek deneniyor{probe.total ? ` (${probe.done}/${probe.total})` : ''}… yalnızca cevap verenler listelenecek.
              </p>
            ) : probe.error && !probe.results ? (
              <p className="text-[11px] text-red-600 dark:text-red-400 font-mono py-2">{probe.error}</p>
            ) : keyChanged ? (
              <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono py-2">Yeni anahtarın modellerini görmek için "Modelleri Yeniden Tara" ya da "Doğrula ve Kaydet".</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 mb-2 max-h-52 overflow-y-auto pr-1">
                  {selectable.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTempModel(m.id)}
                      title={m.status === 'busy' ? (m.code === 'timeout' ? 'Denemede 20 sn içinde cevap vermedi; seçilebilir ama yavaş olabilir' : `Şu an yoğun (${m.code}); seçilebilir ama başarısız olabilir`) : `${m.id} — ${(m.ms / 1000).toFixed(1)} sn'de cevap verdi`}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                        tempModel === m.id
                          ? 'border-blue-600 dark:border-blue-500 bg-blue-50/80 dark:bg-blue-950/60 text-slate-900 dark:text-white shadow-xs ring-1 ring-blue-600/25 dark:ring-blue-500/35'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-500 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{m.displayName}</div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate">{m.id}</span>
                        {m.id === recommendedId ? (
                          <span className="text-[9px] font-mono text-blue-700 dark:text-blue-300 bg-blue-100/80 dark:bg-blue-900/70 border border-blue-200 dark:border-blue-700 px-1 rounded shrink-0">Önerilen</span>
                        ) : m.status === 'busy' ? (
                          <span className="text-[9px] font-mono text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-1 rounded shrink-0">
                            {m.code === 'timeout' ? 'Yavaş' : 'Yoğun'}
                          </span>
                        ) : (
                          <span className={`text-[9px] font-mono shrink-0 font-medium ${(m.ms || 0) >= 10000 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                            {(m.ms / 1000).toFixed(1)} sn
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  {selectable.length} model çalışıyor
                  {deadCount > 0 && ` · ${deadCount} model bu hesapta kapalı, listede gösterilmiyor`}
                  {probe.at && ` · son tarama ${new Date(probe.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`}
                  {probe.loading && probe.total ? ` · yenileniyor ${probe.done}/${probe.total}` : ''}
                </p>
                {tempModel && !isSelectable(tempModel) && (
                  <p className="text-[10px] font-mono text-amber-700 dark:text-amber-400 mt-1">
                    Kayıtlı model ({tempModel}) bu hesapta çalışmıyor; listeden bir model seç.
                  </p>
                )}
              </>
            )}
          </div>

          {/* Status Message */}
          {testResult && (
            <div
              className={`p-3 rounded-lg text-xs flex items-start space-x-2 ${
                testResult.success
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              }`}
            >
              {testResult.success ? (
                <Check className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-mono text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={handleDirectSave}
              className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white font-mono text-xs transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
              title="Test yapmadan doğrudan kaydet"
            >
              Doğrudan Kaydet
            </button>
            <button
              type="button"
              disabled={testing}
              onClick={handleTestAndSave}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold text-xs font-mono uppercase tracking-wider transition-all disabled:opacity-50 flex items-center space-x-2 shadow-sm shadow-blue-600/20 cursor-pointer"
            >
              {testing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Hızlı Doğrulanıyor...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Doğrula ve Kaydet</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
