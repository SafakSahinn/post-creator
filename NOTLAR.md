# NOTLAR — post-creator devir dosyası

Bu dosya, projeyi devralan agent'ın (başka bir hesap/oturum) hiçbir şey sormadan
devam edebilmesi için yazıldı. Çalışırken güncel tut.
Son güncelleme: 2026-12-09 (Antigravity / SAFAK2, backend middleware ve servis katmanı sertleştirmesi).

## 1. Proje nedir
- **post-creator** (kullanıcı "AI creator" da diyor; uygulama içi marka adı "LORE").
- Gemini ile editoryal Instagram içeriği (2–10 slaytlık 4:5, 1080x1350 carousel)
  üreten, WYSIWYG stüdyoda düzenleten, Meta Graph API ile paylaşan/planlayan,
  ayrıca gönderileri 90'lar estetiğinde **dergi** (ekranda okuma + PDF) olarak
  derleyen kişisel bir web uygulaması. Kullanıcı: depo sahibi (tek kullanıcı).
- Çoklu proje: her proje (ör. "Lore Magazine") kendi kategorileri, filtreleri,
  sloganı (tagline) ve AI personasıyla ayrı çalışma alanı.
- Ayrıntılı özellik listesi: `README.md`.

## 2. Teknoloji ve önemli dosyalar
React 19 + Vite 8 + Tailwind 4 (`@tailwindcss/vite`), lucide-react, html-to-image,
jsPDF. Lint: oxlint. Test altyapısı **yok**.

Klasörde tek git reposu var, bize ait: `https://github.com/SafakSahinn/post-creator`.

| Dosya | Görev |
|---|---|
| `src/App.jsx` | Ana durum: arşiv, aktif proje, API anahtarı/model, açılışta `ensureWorkingModel` |
| `src/services/gemini.js` | Gemini çağrıları: `generateEditorialPost`, `generateShortMagazineTitles`, `generateDeepMagazineEssay`; model seçimi: `probeWorkingModels`, `ensureWorkingModel`, `resolveModelChain`, `extractResponseText` |
| `src/services/archiveDb.js` | Arşiv: IndexedDB (localStorage `lore_archives` yedek/eski) |
| `src/services/projects.js`, `curatedTopics.js` | Projeler (`pc_user_projects`) ve yerleşik şablonlar/konular |
| `src/services/magazineIssues.js` | Dergi sayıları, localStorage `pc_magazine_issues` `{id, projectId, number, title, postIds}` |
| `src/services/googleDrive.js` | Google Drive yedekleme (OAuth, `drive.file`, "Post Creator" klasörü) |
| `src/services/instagramMeta.js` | Meta Graph API paylaşım/planlama, token ve IG hesap id'si |
| `src/services/videoExport.js` | Slaytlardan MP4/WebM video |
| `src/services/apiQuota.js` | Yerel Gemini istek sayacı |
| `src/components/MagazineModal.jsx` | Dergi: kapak, içindekiler, makaleler, arka kapak, PDF, `FitTitleProbe`, `PdfDpiPicker`, `MagazinePhotoFrame` |
| `src/components/MagazineIssues.jsx` | Sayı listesi + sayı editörü (arama, sürükle-sırala) |
| `src/components/CarouselStudio.jsx`, `CarouselPreview.jsx`, `ImageEditor.jsx` | Slayt stüdyosu |
| `src/components/SettingsModal.jsx` | API anahtarı + yalnız çalışan Gemini modellerinin listesi |
| `src/components/ProjectModal.jsx` | Proje oluştur/düzenle/sil |
| `vite.config.js` | `base: './'` + yalnız dev sunucuda `/api/upload-slide` (görseli catbox.moe, yedek uguu.se'ye yükler; Instagram'ın istediği genel URL için) |
| `.github/workflows/deploy.yml` | main'e push → GitHub Pages yayını |
| `baslat.bat` | `npm run dev -- --open` |
| `.env.local` | **Gizli** (Gemini anahtarı / Google Client ID). Gitignore'da. İçeriğini gösterme, commitleme. Şablon: `.env.example` |

localStorage anahtarları (hepsi tarayıcıda): `lore_gemini_api_key`, `lore_gemini_model`,
`lore_gemini_model_probe` (24 saatlik model tarama önbelleği), `lore_archives`,
`lore_meta_access_token`, `lore_meta_ig_account_id`, `lore_meta_profile`,
`lore_imgur_client_id`, `pc_user_projects`, `pc_magazine_issues`, `magazine.pdfDpi`, `pc_theme` (`light` | `dark`).

## 3. Kurulum / çalıştırma / build
```powershell
cd "C:\Projeler\Instagram Uygulaması"
npm install        # node_modules zaten var; yetki/sürüm sorunu olursa yeniden kur
npm run dev        # http://localhost:5173  (ya da baslat.bat)
npm run build      # dist/ üretir
npm run lint       # oxlint
npm run preview
```
- **SAFAK2 PowerShell notu (2026-12-08):** ExecutionPolicy nedeniyle doğrudan `npm` (`npm.ps1`) engelleniyor; PowerShell'de `npm.cmd` kullan (`npm.cmd install`, `npm.cmd run dev`, `npm.cmd run build`, `npm.cmd run lint`). `baslat.bat` zaten `npm.cmd` çağırıyor.
- **SAFAK2 doğrulama (2026-12-08):** `npm.cmd install` (`up to date`), `npm.cmd run build` (899 ms, başarılı; >500 kB chunk uyarısı var), `npm.cmd run lint` (0 hata, 65 uyarı — çoğunlukla kullanılmayan import/parametre), `npm.cmd run dev` (Vite v8.3.5 376 ms'de açıldı; 5173 doluysa otomatik 5174'e geçiyor).
- Giriş ekranında "Giriş Yapmadan Devam Et (Yerel Mod)" ile Google girişi olmadan çalışır.
- Gemini anahtarı uygulama içinden (API düğmesi) girilir ya da `.env.local`'daki `VITE_GEMINI_API_KEY`.

## 4. Yayın
- Repo public, dal `main`. Her push'ta Actions → **https://safaksahinn.github.io/post-creator/**
  (son çalıştırmalar başarılı, 2026-10-31). Build'de `VITE_GOOGLE_CLIENT_ID` repo
  değişkeni/secret'ından gelir.
- npm yayını yok.

## 5. Yapılanlar ve kararlar (özet, en yeni en altta)
Proje 2026-10-29'da başladı (önce kullanıcının Antigravity'si, sonra Claude Code). 75 commit.
- **Dergi modülü:** fotoğraf plakası kırpmasız, kadraj ayarı `{v:2,x,y,zoom}` (eski px
  ayarları `normalizePhotoSetting` ile çevrilir); ekran ve PDF aynı 580x820 (A4) kabuk.
- **PDF baskı:** süs etiketleri/rozetler/tıklanabilir görünümlü ögeler PDF'te yok
  (kullanıcı tercihi: baskıda link görünümü ve süs etiketi istemiyor). Ön kapakta
  hiç başlık etiketi yok (eklendi, kullanıcı isteğiyle geri alındı).
- **Arka kapak:** koyu tam sayfa gri foto, "Bu Sayıda" listesi (maks 8), masthead.
- **PDF hız:** Google Fonts CSS bir kez alınıp kullanılan karakterlere süzülüyor
  (`buildPdfFontEmbedCSS`), 23 sayfa 18 sn → 4.5 sn.
- **DPI seçici:** 96/150/200/300/400/600, varsayılan 300 (`PDF_PIXEL_RATIO = dpi*8.27/580`).
  html-to-image tuval sınırı 16384 px → 600 DPI'da çok uzun sayfalar otomatik küçülür.
- **Dergi projeye özel** ve **dergi sayıları**: dergi artık projeye ait kayıtlı
  sayılardan oluşur; bir gönderi birden çok sayıda olabilir; sıra sürükleyerek;
  "tüm gönderiler" görünümü kaldırıldı. Slogan = `activeProject.tagline`.
  Büyük harf için `toLocaleUpperCase('tr-TR')`.
- **Taşan başlıklar:** `FitTitleProbe` İçindekiler + arka kapak satırlarını PDF
  katmanında ölçer; sığmazsa adaylardan (title, shortTitle, fitTitles) sığanı,
  o da yoksa Gemini'den karakter bütçeli kısa başlık (`post.fitTitles[bütçe]`).
- **Gemini modelleri:** sabit modeller (2.5-flash vb.) bu hesapta 404 veriyordu →
  canlı model taraması; ayarlarda yalnız çalışan modeller seçilebilir; seçili model
  ölüyse açılışta en iyi çalışana geçilir. 2026-12-08 güncellemesi: `getAvailableModels`
  sayfalamalı (`pageSize=100` + `nextPageToken`), `PROBE_MAX_MODELS=24`, önbellek `v:2`.
  Sıralama artık **nesil öncelikli** (`gemini-4-neon` > `gemini-4-hydrogen` >
  `gemini-4-carbon` > `3.8-flash` > ... > `-latest`) ve **hız duyarlı** (probe ≥10 sn
  süren yavaşlar hızlıların arkasına gider). Üretim çağrılarında `429 limit: 0` da
  `deadModels`'a eklenir. `App.jsx` varsayılanı `gemini-4-hydrogen`. `generateDeepMagazineEssay`
  aktif `project` tonunu kullanır.
  Not: Mevcut anahtar şu an Free Tier'da (`gemini-4-hydrogen`, `3.5-flash`, `3.5-flash-lite`,
  `3-flash-preview` çalışıyor; `gemini-4-neon`/`carbon` `429 limit: 0`). Kullanıcının
  **Google AI Pro** paketi Google AI Studio'da aylık Cloud/API kredisi ("Claim monthly credits")
  veriyor; bu krediyi anahtarın projesine bağlayıp yeniden taradığında `gemini-4-neon`
  otomatik #1 seçilecek.
- **Pinterest ve Video arama sorguları (2026-12-08):** `visualNote` 3–5 kelimelik
  somut İngilizce Pinterest sorgusu olarak sıkılaştırıldı (`sanitizeVisualQuery`,
  virgül/nokta/`or`/Midjourney dolgu kelimeleri ayıklanır). Ek olarak 3 odaklı
  `pinterestQueries` (Kapak/Detay/Atmosfer) ve Pexels/Pixabay için özel isimsiz
  `videoQuery` eklendi; `OutputView` ve `CarouselStudio` tek tıkla açılan/kopyalanan
  çipler sunar (eski arşiv kayıtlarıyla geriye dönük uyumlu). Canlı API ile doğrulandı.
- **Proje oluştur/düzenle/sil hataları** düzeltildi; silme onayında gönderi ve sayı adedi gösteriliyor.
- **Görsel üretimi kaldırıldı** (kullanıcı isteği). `visualNote` arama linkleri (Pinterest/Google/Pexels/Pixabay) duruyor.
- **Projeye özel dergi manifestosu (2026-12-08):** `project.manifesto = { eyebrow, title, body, quote }` (tümü isteğe bağlı, `pc_user_projects` içinde saklanır; `resolveProjectManifesto` boş alanları mevcut 90'lar varsayılanına düşürür). Lore Magazine görünümü değişmedi; diğer 3 yerleşik şablona (`tech-ai-radar`, `cinema-visual-cult`, `minimal-living`) temalarına uygun hazır manifesto eklendi. `ProjectModal` üzerinden düzenlenebilir. Drop-cap ilk karakter harf değilse (tırnak/rakam) ilk Unicode harfi büyütür (`toLocaleUpperCase('tr-TR')`) ve öneki bozmadan yanında gösterir.

- **Kapsamlı algoritma & frontend düzeltmeleri (2026-12-08, 3 paket):**
  - *Veri güvenliği & UI kilitleri (`069f5e6`):* `App.jsx` açılışta IndexedDB yüklenmeden `lore_archives`'ı `'[]'` ile ezme hatası giderildi ve `localStorage` yedeği Base64 görseller olmadan hafifletildi; `OutputView` kaydı artık canlı stüdyo değişikliklerini ezmiyor, 5–10 slayt ve özel logo/renk korunuyor; arşivden görselsiz gönderi yüklenince eski galeri sızmıyor; aktif projede "Şu An Seçili" tıklamak çalışma alanını silmiyor; `SettingsModal` dikey taşma/mobil kilit (`max-h-[90vh] overflow-y-auto`, `Esc`, arka plan tıklaması) ve yeni anahtar tarama görünürlüğü düzeltildi; `ProjectModal` Kısa Kod/Logo ilk harfte kilitlenmiyor (`toLocaleUpperCase('tr-TR')`); `ArchiveDrawer` 5–10 slaytı koruyor ve kaydırma düzeltildi; `CarouselStudio` gönderi/proje değişiminde state ve geçmişi sıfırlıyor.
  - *Dergi, Video, Stüdyo & Mobil (`6b4a65e`, `2b8375f`):* `videoExport.js` overlay'i şeffaf arka planla yakalayıp arka plan videosunun görünmesini sağlıyor, kullanıcı zoom/pan/filter ayarlarını uyguluyor ve `MediaRecorder`/stream hatalarını güvenle kapatıyor; `CarouselStudio` ilk hamle Undo, immutable görsel silme, tam `1080×1350` PNG/JPEG ihracı, Pointer/Touch sürükleme ve gerçek sürükle-bırak (`onDrop`) eklendi; `MagazineModal` Tailwind v4 `dark:` hatası (`isPaper` ile değiştirildi), `post.decade`, video filtrelemesi, `FitTitleProbe` yeniden ölçüm ve debounced kadraj kaydı düzeltildi; `InputPanel` kenar tooltip'i, `Header` mobil Rehber düğmesi, `LoginScreen` Client ID/token doğrulaması ve `GuideModal` `API Ayarları` butonu düzeltildi.
  - *Entegrasyon & Dayanıklılık (Paket 3):* `gemini.js` `deadModels` anahtar bazlı ayrıldı ve `force` taramada sıfırlanıyor, 400/403 anahtar hatası 24 saat önbelleklenmiyor, `Dr.`/`No. 5`/`3.5` nokta kesilmesi ve Türkçe `İ` büyük harf düzeltildi, dergi AI çağrılarına zaman aşımı eklendi; `instagramMeta.js` sürüm `v21.0`, `POST` gövdesi, konteyner `FINISHED` beklemesi, geçersiz tarih koruması ve Meta API carousel zamanlama sınırlaması uyarısı eklendi; `InstagramPublishModal` yerel saat/gün hesabı ve yayın sonrası `publishedToInstagram` kaydı eklendi; `MetaConnectModal` kaydetmeden önce doğruluyor; `vite.config.js` Catbox→Uguu.se ayrı `try/catch`; `googleDrive.js` popup `error_callback`, tüm slaytlar ve 5 MB altı JSON yedeği; `archiveDb.js` tek bağlantı + `tx.oncomplete`; `imageService.js` gerçek görsel doğrulaması; `projects.js`/`magazineIssues.js`/`apiQuota.js` kota/sıralama/geçmiş korumaları.
- **Açık mavi-beyaz arayüz teması (2026-12-08):** Tüm uygulama arayüzü (`index.html`, `index.css`, `App`, `Header`, `LoginScreen`, `InputPanel`, `OutputView`, `CarouselStudio` dış kontrolleri, `MagazineModal` dış barları/DPI seçici/PDF ilerleme ekranı, `MagazineIssues`, `SettingsModal`, `ProjectModal`, `ArchiveDrawer`, `GuideModal`, `MetaConnectModal`, `InstagramPublishModal`) doğrudan açık buz mavisi (`#f4f7fb`), beyaz (`bg-white`) ve mavi vurgu (`blue-600`/`blue-700`) paletine geçirildi. **Korunan editoryal alanlar:** 4:5 Instagram slayt tuvali/ihracı (`CarouselStudio` `bg-[#0b0c10] text-white`), `ProjectModal` koyu slayt köşe logosu önizleme şeridi, `InstagramPublishModal` tam ekran slayt yakınlaştırma lightbox'ı ve `MagazineModal` iç dergi sayfaları/PDF baskı motoru (`Paper #f6f3eb` / `Noir #121318`) aynen korundu. `vite build`, `oxlint` (0 hata) ve masaüstü (`1280×800`) + mobil (`390×844`) canlı tarayıcı görsel doğrulaması (tüm ekranlar, modallar, `ArchiveDrawer` tam opaklık kontrolü, 0 konsol/ağ hatası) tamamlandı.
- **Karanlık mod & tema geçiş düğmesi (2026-12-08):** Tailwind v4 sınıf tabanlı karanlık mod için `src/index.css` içine `@custom-variant dark (&:where(.dark, .dark *));` ve koyu kaydırma çubuğu kuralları eklendi; `index.html`'de sayfa açılışında flaşı (FOUC) önleyen erken `pc_theme` betiği ve `App.jsx`'te varsayılan `'light'` olan, `localStorage` (`pc_theme`) ile kalıcı tema durumu eklendi. Karanlık palet derin lacivert-slate (`#0b1120` zemin, `slate-900` kart/modal, `slate-800` iç yüzey/input, `blue-500`/`blue-400` mavi vurgular) olarak tüm 16 arayüz dosyasına uygulandı; editoryal slayt tuvali ve 90'lar dergi sayfaları/PDF motoru değişmeden korundu. Güneş/Ay tema geçiş düğmesi kullanıcı isteğiyle üst menünün (`Header.jsx`) **en sağ** ucuna (Oturum/Giriş Yap bloğunun sağına) ve ayrıca `LoginScreen.jsx` sağ üst köşesine eklendi. Doğrulama sırasında yakalanan `390×844` mobil üst menü yatay taşması (`space-x-*` boşlukları → `gap-*` ve `<lg` gizli flex kapsayıcı düzeltmesi) ve `SettingsModal`/`ProjectModal`/`GuideModal` sabit arka plan geçici saydamlığı (`animate-fadeIn` kaldırıldı) giderildi. `vite build`, `oxlint` (0 hata) ve masaüstü (`1280×800`) + mobil (`390×844`, `right=374 <= 384`, 0 taşma, sayfa yenileme kalıcılığı, 0 konsol/ağ hatası) canlı tarayıcı doğrulaması tamamlandı.
- **Backend middleware & servis katmanı sertleştirmesi (2026-12-09):**
  - `vite.config.js` (`/api/upload-slide`): 20 MB gövde limiti (`413`), `req.on('error')`, tüm yanıtlarda `Content-Type: application/json`, gerçek MIME/uzantı koruması (`png`/`webp`/`jpg`) ve Catbox/Uguu.se için 25 sn zaman aşımı eklendi.
  - `instagramMeta.js`: `fetchWithTimeout` + `safeJson`, `encodeURIComponent` (`igAccountId`/`accessToken`/`creationId`), `ensureJpegDataUrl` PNG geçiş engeli, `waitForContainerReady` zaman aşımı hatası + 401/403 anında kesme, alt slayt konteynerlerinin `FINISHED` beklemesi ve ayrıntılı yükleme hata bildirimi eklendi.
  - `googleDrive.js` & `ArchiveDrawer.jsx`: `request`/profil/indirme için zaman aşımı, `findFolder` sorgu kaçışı, **4.5 MB üstü slayt/videolar için `uploadType=resumable`** yükleme, tüm slaytlar başarısızsa hata fırlatma + kısmi hata uyarısı ve `requestGoogleDriveAuth` başarısız/takılı GIS betiği temizleme/15 sn zaman aşımı eklendi.
  - `gemini.js`: tüm REST çağrıları `?key=...` yerine `x-goog-api-key` başlığına taşındı (`https://safaksahinn.github.io` CORS preflight `200 OK` doğrulandı); `getAvailableModels` 15 sn zaman aşımı, `modelChainCache` `keyFingerprint` + 10 dk TTL + `force` temizliği, `generateDeepMagazineEssay`/`generateShortMagazineTitles` kota sayacı `res.ok` sonrasına alındı, `generateEditorialPost` `isAuthFailure` anında kesme ve metinle sarılı `{...}` JSON ayıklama eklendi.
  - `archiveDb.js`, `projects.js`, `magazineIssues.js`, `apiQuota.js`, `imageService.js`, `App.jsx`, `MagazineModal.jsx`: IndexedDB `onblocked` + `req.onerror` `localStorage` fallback + `NaN`-güvenli tarih sıralaması; `saveProject`/`deleteProject`/`saveIssue`/`deleteIssue` kota hatasını yutmak yerine kullanıcıya bildirir; `resetQuotaStats` geçmiş günlerin `history` kaydını korur; `imageService.js` 15 sn zaman aşımı eklendi.
  - Doğrulama: `vite build` (941 ms), `oxlint` (0 hata), Node middleware ve servis birim testleri (tümü PASS) ve canlı `x-goog-api-key` CORS preflight (`200 OK`) doğrulandı. Gerçek Google Drive/Meta canlı hesap uçtan uca akışı (token gerektirdiğinden) hâlâ doğrulanmamıştır.

## 6. Yarım kalan iş
- Açık soru: silinen projenin gönderileri arşivde kalıyor ama hiçbir dergide çıkmıyor.
- Kullanılmayan ölü dosyalar (onay alınırsa temizlenebilir): `src/components/CarouselPreview.jsx`, `src/components/ImageEditor.jsx`, `src/App.css`.
- Kullanıcı işlemi: istenirse Google AI Pro aylık API kredilerinin Google AI Studio'dan etkinleştirilip Ayarlar → "Modelleri Yeniden Tara" yapılması.

## 7. Sıradaki adımlar
1. Google AI Pro aylık API kredisi etkinleştirilirse Ayarlar'dan "Modelleri Yeniden Tara" ile `gemini-4-neon` / `gemini-4-carbon` erişimini canlı doğrula.
2. Silinen proje gönderilerinin durumu (kullanıcı kararı bekleniyor).

## 8. Bilinen hatalar / tuzaklar / doğrulanmamışlar
- **Tarayıcı verisi hesaba ve Windows kullanıcısına özel:** arşiv (IndexedDB),
  projeler, dergi sayıları, API anahtarı, Meta token hepsi tarayıcıda. SAFAK2
  kullanıcısının tarayıcısında localhost:5173 **boş** açılır; kullanıcının gerçek
  arşivi safak kullanıcısının Chrome'unda ve yayındaki sitede (origin ayrı) duruyor.
  Dergi sayıları yalnız localStorage'da, Drive'a senkron edilmiyor.
- Gerçek arşivde localStorage kota uyarısı var (IndexedDB'ye düşüyor).
- Dergi değişikliklerinin çoğu sahte verili test sayfasında doğrulandı; kullanıcının
  gerçek arşiviyle tam denenmedi (doğrulanmadı — SAFAK2'de gerçek arşive erişim yok).
  Projeye özel manifesto için `ProjectModal` kayıt + sayfa yenileme kalıcılığı canlı
  tarayıcıda (`localhost:5179`), `resolveProjectManifesto` ve harf dışı drop-cap
  durumları Node üzerinden doğrulandı; gerçek gönderili Dergi Sayfa 2 görsel çıktısı
  canlı arşivle henüz doğrulanmadı. Kısa başlıklar gerçek Gemini ile yayındaki sitede
  doğrulandı.
- Sahte Gemini yanıtıyla test, modelin erişilebilir olduğunu doğrulamaz; mümkünse
  gerçek anahtarla model listesi + tek deneme isteği yap.
- `imagen-3.0-generate-002` çağrısı koddan tamamen kaldırılmış (`7ec48f5`; doğrulandı,
  2026-12-08 — `src/` içinde yalnız `gemini.js:177` metin modeli filtre regex'inde `imagen` geçiyor).
- Test ederken gerçek arşive yazmamak için ayrı portta (ayrı origin = ayrı IndexedDB) çalıştır.
- Otomasyon tarayıcısı arka plandayken `requestAnimationFrame` 1000 ms'ye kısılır → PDF süresi ölçümleri çarpık.
- `/api/upload-slide` yalnız `npm run dev`'de (`vite.config.js` `configureServer`) var (doğrulandı, 2026-12-08).
  GitHub Pages (üretim) sürümünde bu uç olmadığı için `src/services/instagramMeta.js` (`uploadSlideToPublicUrl`)
  otomatik olarak Imgur API yedeğine (`https://api.imgur.com/3/image`, `lore_imgur_client_id` / varsayılan Client-ID)
  düşüyor; ancak canlı Imgur yüklemesinin, gerçek Meta API paylaşımının ve Google Drive canlı yedeklemesinin uçtan uca çalışması (hesap/token gerektirdiğinden) doğrulanmadı.
- Paket 1–3 build (`vite build`), `oxlint` (0 hata), birim testleri (`Dr.`/`No. 5`/`3.5`, Türkçe `İ`, kota geçmişi, sayı sıralama, geçersiz Meta tarih reddi) ve canlı tarayıcı (`1280×800` + `390×844`: `SettingsModal` scroll/Esc, `InputPanel` tooltip, `ProjectModal` otomatik Kısa Kod, `ArchiveDrawer`, mobil `Header`/Rehber ve `MagazineIssues`) doğrulandı (2026-12-08). Video dışa aktarma (`videoExport.js`) gerçek `<video>` dosyasıyla canlı tarayıcıda henüz denenmedi (doğrulanmadı).
- Açık ve karanlık temada dolu gönderi/slayt varken `CarouselStudio` araç çubuğu, `InstagramPublishModal` (Meta bağlantılı/dolu slaytlı) ve `MagazineModal` okuma görünümü dış barları yalnızca boş stüdyo/sayı listesi + kod/build üzerinden doğrulandı; gerçek gönderiyle stüdyo/paylaşım/dergi okuyucu ekranı henüz canlı tarayıcıda görsel olarak denenmedi.
- Eski `C:\Users\safak\Desktop\...` (ve `Users/safak/Desktop`) yolu kodda yok (`node_modules`, `dist`, `.git` hariç tarandı, 2026-12-08).
- Mobilde (<580 px) İçindekiler satırlarında hafif "…" kalabilir (bilinçli: referans PDF).

## 9. Çalışma tercihleri ve kurallar
- Kullanıcıyla **Türkçe** konuş. Kod tanımlayıcıları İngilizce, arayüz metni Türkçe.
- Commit mesajları İngilizce, conventional commits (`feat(magazine): ...`, `fix(gemini): ...`).
  Özellik başına küçük commitler; her commit push'lanır (Pages'e otomatik yayın).
- **Her işin sonunda:**
  1. Değişiklikleri anlamlı küçük commitlerle commitle ve push et.
  2. `NOTLAR.md`'yi güncelle (yapılanlar, kararlar, doğrulanmayanlar).
  3. Başlattığın dev sunucusunu (localhost) kapat; port boş kalsın.
- **Commit'e asla `Co-Authored-By` satırı ekleme.**
- Git kimliği: global SafakSahinn / noreply (repoda local user.email yok).
- Büyük değişiklikten önce kullanıcıya planı anlat, onay al. Seçenekli kararları kullanıcıya bırak.
- Aynı projede iki agent (Antigravity + Claude Code) aynı anda çalışmasın.
- `.env.local`'ı okuma/gösterme/commitleme.
