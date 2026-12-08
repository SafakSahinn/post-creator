import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Check,
  AlertCircle,
  ExternalLink,
  Loader2,
  ShieldCheck,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Sparkles,
  Zap,
  Info,
  ShieldAlert
} from 'lucide-react';
import { InstagramIcon } from './Icons';
import {
  getStoredMetaAccessToken,
  setStoredMetaAccessToken,
  getStoredInstagramAccountId,
  setStoredInstagramAccountId,
  getStoredMetaProfile,
  setStoredMetaProfile,
  fetchInstagramProfile,
  getStoredImgurClientId,
  setStoredImgurClientId
} from '../services/instagramMeta';

export function MetaConnectModal({ isOpen, onClose }) {
  const [tokenInput, setTokenInput] = useState(() => getStoredMetaAccessToken());
  const [accountIdInput, setAccountIdInput] = useState(() => getStoredInstagramAccountId());
  const [imgurInput, setImgurInput] = useState(() => getStoredImgurClientId());
  const [profile, setProfile] = useState(() => getStoredMetaProfile());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [showGuide, setShowGuide] = useState(false);
  const [guideTab, setGuideTab] = useState('permanent'); // 'permanent' | 'fast' | 'findId' | 'troubleshoot'

  useEffect(() => {
    if (isOpen) {
      setTokenInput(getStoredMetaAccessToken());
      setAccountIdInput(getStoredInstagramAccountId());
      setImgurInput(getStoredImgurClientId());
      setProfile(getStoredMetaProfile());
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestAndSave = async () => {
    if (!tokenInput.trim() || !accountIdInput.trim()) {
      setErrorMsg('Lütfen hem Meta Access Token hem de Instagram Hesap ID giriniz.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      // Önce Meta API üzerinden doğrula; başarısız olursa mevcut çalışan bilgileri bozma
      const verifiedProfile = await fetchInstagramProfile(tokenInput, accountIdInput);
      setStoredMetaAccessToken(tokenInput);
      setStoredInstagramAccountId(accountIdInput);
      setStoredImgurClientId(imgurInput);
      setProfile(verifiedProfile);
      setSuccessMsg(`Bağlantı başarılı! @${verifiedProfile.username} hesabı bağlandı.`);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Meta API bağlantısı kurulamadı.');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = () => {
    if (window.confirm('Instagram / Meta bağlantısını kaldırmak istediğinize emin misiniz?')) {
      setStoredMetaAccessToken('');
      setStoredInstagramAccountId('');
      setStoredMetaProfile(null);
      setTokenInput('');
      setAccountIdInput('');
      setProfile(null);
      setSuccessMsg('Hesap bağlantısı kaldırıldı.');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] bg-slate-900/45 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 pt-4 sm:pt-8 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl shadow-slate-900/15 animate-fadeIn text-slate-800 my-2 sm:my-0">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center text-white shadow-sm">
              <InstagramIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-slate-900 tracking-wide">
                Meta / Instagram Otomatik Paylaşım
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                Resmi Content Publishing API & Zamanlama (Scheduling)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="text-slate-400 hover:text-slate-900 hover:bg-slate-100 p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          
          {/* Active Connected Profile Card */}
          {profile ? (
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-white to-blue-50/70 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center space-x-3.5">
                {profile.picture ? (
                  <img
                    src={profile.picture}
                    alt=""
                    className="w-12 h-12 rounded-full border-2 border-emerald-500 shadow-xs object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-pink-500 to-amber-500 flex items-center justify-center text-white font-bold text-lg">
                    {profile.username?.[0]?.toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center space-x-1.5">
                    <span className="font-bold text-slate-900 text-sm">@{profile.username}</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-xs text-slate-500 font-mono">
                    {profile.name || 'Instagram İçerik Üretici'}
                    {profile.followers !== undefined && ` · ${profile.followers.toLocaleString('tr-TR')} takipçi`}
                  </div>
                  <span className="inline-block mt-1 text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Otomatik Paylaşım & Zamanlama Aktif
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDisconnect}
                className="text-xs font-mono text-slate-500 hover:text-red-600 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 transition-all cursor-pointer"
              >
                Bağlantıyı Kes
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs font-sans text-slate-700 flex items-start space-x-2.5">
              <InstagramIcon className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                Instagram <strong>İşletme (Business)</strong> veya <strong>İçerik Üretici (Creator)</strong> hesabınızı bağlayarak hazırladığınız 4 slaytlık carousel gönderilerini doğrudan bu ekrandan yayınlayabilir veya istediğiniz tarihe zamanlayabilirsiniz.
              </div>
            </div>
          )}

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-700 font-semibold mb-1.5 flex items-center justify-between">
                <span>Instagram Business / Creator Hesap ID (IG User ID)</span>
                <span className="text-[10px] text-slate-400 font-normal">Sayısal ID</span>
              </label>
              <input
                type="text"
                value={accountIdInput}
                onChange={(e) => setAccountIdInput(e.target.value.trim())}
                placeholder="17841400000000000"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-700 font-semibold mb-1.5 flex items-center justify-between">
                <span>Meta / Facebook Graph API Access Token</span>
                <span className="text-[10px] text-emerald-700 font-normal">60 Günlük veya Kalıcı Token</span>
              </label>
              <textarea
                rows={3}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value.trim())}
                placeholder="EAA..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 font-mono"
              />
            </div>

            {/* Imgur Client ID (Public Hosting Köprüsü) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-mono text-slate-600 flex items-center space-x-1">
                  <ImageIcon className="w-3 h-3 text-blue-600" />
                  <span>Imgur Client-ID (Görsel URL Köprüsü - Ücretsiz):</span>
                </label>
                <span className="text-[9px] font-mono text-slate-400">Varsayılan Hazır</span>
              </div>
              <input
                type="text"
                value={imgurInput}
                onChange={(e) => setImgurInput(e.target.value.trim())}
                placeholder="546c25a59c58ad7"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 font-mono"
              />
              <p className="text-[9px] text-slate-500 font-sans mt-0.5">
                Meta, slayt görsellerini cihazdan değil açık bir web URL'inden indirdiği için görseller bu köprü ile Meta'ya aktarılır.
              </p>
            </div>
          </div>

          {/* Guide Accordion with Interactive Tabs */}
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
            <button
              type="button"
              onClick={() => setShowGuide(!showGuide)}
              className="w-full p-3.5 bg-slate-50 hover:bg-blue-50/70 flex items-center justify-between text-xs font-mono text-blue-700 transition-colors cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <HelpCircle className="w-4 h-4 text-blue-600" />
                <span className="font-semibold">Meta Kurulum & Sınırsız Token Rehberi (Tüm Adımlar)</span>
              </span>
              {showGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showGuide && (
              <div className="border-t border-slate-200 text-xs font-sans text-slate-700">
                {/* Sub Tab Navigation */}
                <div className="flex border-b border-slate-200 bg-slate-100/70 overflow-x-auto text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setGuideTab('permanent')}
                    className={`py-2 px-3 border-b-2 whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1.5 ${
                      guideTab === 'permanent'
                        ? 'border-blue-600 text-blue-700 bg-white font-bold'
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Sınırsız Token (Önerilen)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideTab('fast')}
                    className={`py-2 px-3 border-b-2 whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1.5 ${
                      guideTab === 'fast'
                        ? 'border-blue-600 text-blue-700 bg-white font-bold'
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Zap className="w-3 h-3" />
                    <span>Hızlı 60 Günlük</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideTab('findId')}
                    className={`py-2 px-3 border-b-2 whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1.5 ${
                      guideTab === 'findId'
                        ? 'border-blue-600 text-blue-700 bg-white font-bold'
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Info className="w-3 h-3" />
                    <span>Hesap ID Bulma</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideTab('troubleshoot')}
                    className={`py-2 px-3 border-b-2 whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1.5 ${
                      guideTab === 'troubleshoot'
                        ? 'border-red-600 text-red-700 bg-white font-bold'
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <ShieldAlert className="w-3 h-3" />
                    <span>Hata Çözümleri</span>
                  </button>
                </div>

                <div className="p-4 space-y-3.5 leading-relaxed bg-white">
                  {/* TAB 1: Sınırsız / Asla Bitmeyen Token */}
                  {guideTab === 'permanent' && (
                    <div className="space-y-3">
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] leading-relaxed">
                        Bu yöntemle aldığınız token'ın süresi <strong>ASLA BİTMEZ (Never Expires)</strong>. Her defasında token yenilemek zorunda kalmazsınız.
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-start space-x-2">
                          <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                          <div>
                            <strong className="text-slate-900">Sistem Kullanıcısı Ekleyin:</strong>{' '}
                            <a
                              href="https://business.facebook.com/settings/system-users"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline inline-flex items-center space-x-0.5"
                            >
                              <span>business.facebook.com/settings/system-users</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>{' '}
                            sayfasında <strong>"Ekle"</strong> butonuna basın, isim olarak <code>PostCreator</code> yazıp rolü <strong>Yönetici (Admin)</strong> seçin.
                          </div>
                        </div>

                        <div className="flex items-start space-x-2">
                          <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                          <div>
                            <strong className="text-slate-900">Uygulamaya Yetki Verin:</strong> Sol menüden <code>Hesaplar ➔ Uygulamalar</code>'a gidip uygulamanızı seçin. <strong>"Kişiler atayın"</strong> butonuna basarak <code>PostCreator</code> kullanıcısına <strong>"Tam erişim / Yönet"</strong> yetkisi verin.
                          </div>
                        </div>

                        <div className="flex items-start space-x-2">
                          <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                          <div>
                            <strong className="text-slate-900">Instagram Hesabını Bağlayın:</strong> Sol menüden <code>Hesaplar ➔ Instagram Hesapları</code>'na gidip sayfanıza sistem kullanıcısını <strong>"Tam erişim"</strong> ile atayın.
                          </div>
                        </div>

                        <div className="flex items-start space-x-2">
                          <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">4</span>
                          <div>
                            <strong className="text-slate-900">Sınırsız Jetonu Üretin:</strong> Tekrar <code>Sistem kullanıcıları</code> sayfasına dönüp <strong>"Jeton oluştur"</strong> butonuna basın. Süreyi <strong>"Asla Dolmaz" (Never)</strong> seçin. İzinlerden şu 3 izni işaretleyin:
                            <div className="flex flex-wrap gap-1 mt-1.5 font-mono text-[10px]">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">instagram_basic</span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">instagram_content_publish</span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">pages_show_list</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Hızlı 60 Günlük Token */}
                  {guideTab === 'fast' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-700">
                        Sistem kullanıcısıyla uğraşmak istemiyorsanız, 30 saniyede tam <strong>60 gün (2 ay)</strong> geçerli token alabilirsiniz:
                      </p>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-start space-x-2">
                          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                          <div>
                            <a
                              href="https://developers.facebook.com/tools/explorer"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline inline-flex items-center space-x-0.5"
                            >
                              <span>Graph API Explorer</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>{' '}
                            sayfasında <strong>"Generate Access Token"</strong> butonuna basıp geçici token'ınızı kopyalayın.
                          </div>
                        </div>

                        <div className="flex items-start space-x-2">
                          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                          <div>
                            <a
                              href="https://developers.facebook.com/tools/debug/accesstoken"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline inline-flex items-center space-x-0.5"
                            >
                              <span>Access Token Debugger</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>{' '}
                            sayfasına gidin, token'ı kutuya yapıştırıp <strong>"Debug"</strong> deyin.
                          </div>
                        </div>

                        <div className="flex items-start space-x-2">
                          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                          <div>
                            Sayfanın en altındaki mavi <strong>"Extend Access Token" (Erişim Jetonunu Uzat)</strong> butonuna basın. Meta size 60 günlük token'ınızı verir.
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: Instagram Hesap ID Bulma */}
                  {guideTab === 'findId' && (
                    <div className="space-y-3 text-xs">
                      <p className="text-slate-700">
                        Instagram Business/Creator hesabınızın sayısal ID'sini (17 haneli) bulmanın en garantili 2 yolu:
                      </p>

                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                        <strong className="text-slate-900 block">1. Yol (Meta Panelinden Tek Tıkla):</strong>
                        <p className="text-slate-600 text-[11px]">
                          <a
                            href="https://business.facebook.com/settings/instagram-account-v2"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline inline-flex items-center space-x-0.5"
                          >
                            <span>business.facebook.com/settings/instagram-account-v2</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>{' '}
                          sayfasını açın. Instagram hesabınıza tıkladığınızda kullanıcı adınızın altında <strong>"Hesap Kimliği (ID)"</strong> doğrudan yazar (örn: <code>178414...</code>).
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                        <strong className="text-slate-900 block">2. Yol (Graph API Sorgusu):</strong>
                        <p className="text-slate-600 text-[11px]">
                          Graph API Explorer'da arama kutusuna <code className="text-blue-700 bg-white px-1 rounded border border-slate-200">me/accounts?fields=instagram_business_account&#123;id,username&#125;</code> yazıp <strong>Submit</strong> dediğinizde ID listelenir.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: Sık Karşılaşılan Hatalar & Çözümleri */}
                  {guideTab === 'troubleshoot' && (
                    <div className="space-y-2.5 text-xs">
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 space-y-1">
                        <strong className="text-red-700 font-mono text-[11px] block">
                          "Session has expired" (Oturum süresi doldu)
                        </strong>
                        <p className="text-slate-700 text-[11px]">
                          Kullandığınız token geçici 1 saatlik token'dır. <em>"Sınırsız Token"</em> sekmesindeki adımlarla kalıcı token veya <em>"Hızlı 60 Günlük"</em> token alıp yapıştırın.
                        </p>
                      </div>

                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-1">
                        <strong className="text-amber-800 font-mono text-[11px] block">
                          "Object does not exist or missing permissions"
                        </strong>
                        <p className="text-slate-700 text-[11px]">
                          Sistem kullanıcısına Instagram hesabı varlığı atanmamıştır. Meta Business Suite'ten <code>Sistem Kullanıcıları ➔ Varlıklar Ata ➔ Instagram Hesapları</code> kısmından hesabınızı işaretleyip izin verin.
                        </p>
                      </div>

                      <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 space-y-1">
                        <strong className="text-blue-700 font-mono text-[11px] block">
                          "The image format is not supported"
                        </strong>
                        <p className="text-slate-700 text-[11px]">
                          Meta Instagram Publishing yalnızca JPEG kabul eder. Sistemimiz tüm slaytları artık otomatik olarak %100 stüdyo kalitesinde 1080x1350 JPEG formatına dönüştürerek yüklemektedir.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Feedback Messages */}
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start space-x-2 animate-fadeIn">
              <Check className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-mono text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Kapat
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleTestAndSave}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs font-mono uppercase tracking-wider transition-all flex items-center space-x-2 shadow-sm shadow-blue-600/20 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Doğrulanıyor...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Doğrula ve Bağla</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>
    </div>,
    document.body
  );
}
