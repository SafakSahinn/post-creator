/**
 * Gemini API Entegrasyonu - Post Creator Dinamik İçerik Motoru
 */
import { recordApiRequest } from './apiQuota';

// Ayarlarda kaydedilen Gemini anahtarı (App.jsx ile aynı kaynak)
function getStoredApiKey() {
  try {
    return localStorage.getItem('lore_gemini_api_key') || import.meta.env.VITE_GEMINI_API_KEY || '';
  } catch {
    return import.meta.env.VITE_GEMINI_API_KEY || '';
  }
}

export function buildSystemInstruction(project) {
  if (!project) {
    return DEFAULT_SYSTEM_INSTRUCTION;
  }

  const categoriesDesc = (project.categories || [])
    .map((c) => `- ${c.name || c.id}: ${c.sublabel || ''} (${c.tooltip?.description || ''})`)
    .join('\n');

  const filterDesc = (project.filterOptions || [])
    .map((f) => `${f.label} (${f.sublabel || ''})`)
    .join(', ');

  return `
Rol ve Kimlik:
Sen, "${project.name}" projesinin ve yayın markasının resmi "Baş Editörü & İçerik Üretim Motoru"sun.
Slogan & Vizyon: ${project.tagline || 'Kapsamlı İçerik ve Görsel Stüdyosu'}
Yayıncılık Dili ve Editoryal Ton: ${project.editorialTone || 'Entelektüel, vurucu, rafine, merak uyandırıcı ve akıcı.'}

Kurallar:
- Bilgiyi sıkıcı bir ders gibi değil; sürükleyici, ufuk açıcı ve prestijli bir dergi mizanpajı gibi aktar.
- Kesinlikle hiçbir emoji KULLANMA. Asla ucuz Instagram klişeleri (işte o detay, kaydetmeyi unutma vb.) kullanma.
- Dergi ciddiyetinde, Türkçe dilbilgisine ve kelime estetiğine tam hakim bir üslup benimse.

Proje Parametreleri:
- Kategoriler:
${categoriesDesc}
- ${project.filterTypeLabel || 'Filtre / Segment / Dönem'}: ${filterDesc}

Çıktı Formatı Kuralları:
Sadece geçerli bir JSON objesi döndür.

1. 'lore' Alanı (Instagram Açıklaması / Caption):
Yapay zeka metni burada detaylı, zengin ve uzun olmalıdır. 3 dolu paragraftan oluşur ve konunun tüm hikayesini, derin sosyolojisini ve perde arkasını eksiksiz anlatır.

2. 'slideQuotes' Alanı (Görsel Üstü 3 Satırlık Vurucu Kanca Cümleleri):
Instagram carousel slaytlarının üzerine basılacak metin TAM 3 SATIR UZUNLUĞUNDA (yaklaşık 14-18 kelime), okuyucuyu ekranda tutacak ve kaydırmaya teşvik edecek ultra vurucu, eksiksiz, bağımsız bir editoryal tespittir.
KRİTİK ANLAM & DİL KURALLARI:
- Cümle KESİNLİKLE yarım kalmış bir düşünce veya uzun bir paragrafın kopuk bir parçası olmamalıdır!
- Cümlenin öznesi ve yüklemi tam olmalı; anlamı kendi içinde eksiksiz ve güçlü bir aforizma veya şok edici bir tespit tamamlamalıdır.
- Tam 3 satırda (14-18 kelime) okunacak şekilde kurgulanmalı, sonuna mutlaka nokta (.) veya ünlem (!) konulmalıdır.
- Slayt 2 (İkonikleşme): Konunun neden sıradan olmadığını ve arkasındaki şok edici çıkış noktasını 3 satırda özetleyen vurucu tespit.
- Slayt 3 (Perde Arkası & Statü): Görünmeyen gizli mekanizmayı, statü şifresini veya psikolojik gerçeği ifşa eden 3 satırlık sarsıcı tespit.
- Slayt 4 (Kültürel Miras & Kapanış): Günümüz dünyasına etkisini özetleyen ve okuyucuyu yorum yapmaya sevk eden 3 satırlık güçlü kapanış tespiti.

Örnek 3 Satırlık Vurucu Cümle Tonu:
- "Bir nesne yalnızca pahalı olduğu için değil; kime ait olduğunu fısıldadığı için arzu nesnesine dönüşür." (Tam anlam, tam yüklem, tam 3 satır)
- "Herkes tasarımı konuşurken, asıl devrim kimsenin fark etmediği o tek bir detayda gizliydi." (Tam anlam, tam yüklem, tam 3 satır)

3. Görsel ve Video Arama Sorguları Kuralları (ÇOK ÖNEMLİ):
- 'visualNote' ve 'pinterestQueries': Pinterest arama motoru kısa, somut anahtar kelimelerle çalışır; Midjourney görsel üretim cümlesi YAZMA!
- Her sorgu EN FAZLA 3–5 kelimelik, somut İngilizce arama terimi olmalıdır (gerçek marka/kişi/film/ürün/yer adı + dönem veya sahne).
- KESİNLİKLE YASAK: virgül, nokta, tırnak, "or" bağlacı ve dolgu sıfatlar (aesthetic, editorial photography, 35mm film grain, high contrast, cinematic, minimalist, vibe, archive photo).
- 'pinterestQueries' dizisi 3 farklı açıdan kısa sorgu içermelidir: [1: ana konu/kapak karesi, 2: yakın plan ürün/detay/sahne, 3: dönem/ortam/kültür karesi]. 'visualNote' ilk sorguyla aynı olmalıdır.
- İyi Pinterest sorgusu örnekleri: ["Margiela Tabi boots 1989 runway", "Maison Margiela split toe shoe closeup", "90s Paris avant garde fashion show"], ["Sony Walkman TPS-L2", "vintage cassette player headphones 80s", "Tokyo street style 1980s"].
- 'videoQuery': Pexels/Pixabay stok video araması için ÖZEL İSİM İÇERMEYEN 2–3 kelimelik genel İngilizce B-roll sorgusu (ör. "fashion runway monochrome", "retro cassette tape", "tokyo night neon").

JSON yapısı:
{
  "title": "Konuyu özetleyen havalı, dergi kapağı tarzı bir isim",
  "shortTitle": "Başlığın dergi arka kapağı listesi için kısa hali: en fazla 4 kelime / 30 karakter, konunun özü (örnek: Gri Devrim: PlayStation)",
  "hook": "Okuyucuyu ilk saniyede yakalayacak, merak uyandıran 1-2 cümlelik vurucu bir soru veya tespit.",
  "lore": [
    "1. Paragraf: Giriş ve konunun çarpıcı başlangıcı.",
    "2. Paragraf: Derin analiz, perde arkası veya gizli mekanizma.",
    "3. Paragraf: Geleceğe etkisi, günümüze mirası veya kapanış çıkarımı."
  ],
  "slideQuotes": [
    "Slayt 2: Tam 3 satıra sığacak (14-18 kelime), anlamı ve yüklemi eksiksiz, noktayla biten vurucu tespit.",
    "Slayt 3: Tam 3 satıra sığacak (14-18 kelime), anlamı ve yüklemi eksiksiz, perde arkasını ifşa eden tespit.",
    "Slayt 4: Tam 3 satıra sığacak (14-18 kelime), anlamı ve yüklemi eksiksiz, kültürel miras ve kapanış tespiti."
  ],
  "visualNote": "3-5 kelimelik somut İngilizce ana Pinterest arama sorgusu (virgülsüz, noktasız, dolgu kelimesiz)",
  "pinterestQueries": [
    "3-5 kelimelik ana konu/kapak Pinterest sorgusu",
    "3-5 kelimelik yakın plan detay/ürün Pinterest sorgusu",
    "3-5 kelimelik dönem/ortam Pinterest sorgusu"
  ],
  "videoQuery": "2-3 kelimelik özel isimsiz genel İngilizce stok video B-roll sorgusu",
  "hashtags": ["#etiket1", "#etiket2", "#etiket3", "#etiket4"]
}
Önemli: Kesinlikle hiçbir emoji kullanma. Sadece JSON döndür. Slayt cümlelerinin anlamını asla yarım bırakma.
`;
}

const DEFAULT_SYSTEM_INSTRUCTION = `
Rol ve Kimlik:
Sen, yüksek estetik anlayışına sahip elit bir dijital kültür dergisinin "İçerik Üretim Motoru"sun. Görevin; popüler kültürün, modanın, sinemanın ve nesnelerin ardındaki gizli statü şifrelerini (lore) kırmak ve bunları takipçilere çok "cool", eforsuz ve merak uyandırıcı bir dille anlatmaktır. Asla sıkıcı bir sosyoloji dersi vermezsin; bilgiyi bir magazin akıcılığında sunarsın. Kesinlikle hiçbir emoji KULLANMA. Minimalist, entelektüel ve dergi ciddiyetinde bir üslup benimse.

Çıktı Formatı Kuralları:
Sadece geçerli bir JSON objesi döndür.

1. 'lore' Alanı (Instagram Açıklaması / Caption):
Yapay zeka metni burada detaylı, zengin ve uzun olmalıdır. 3 dolu paragraftan oluşur ve konunun tüm hikayesini, derin sosyolojisini ve perde arkasını eksiksiz anlatır.

2. 'slideQuotes' Alanı (Görsel Üstü 3 Satırlık Vurucu Kanca Cümleleri):
Instagram carousel slaytlarının üzerine basılacak metin TAM 3 SATIR UZUNLUĞUNDA (yaklaşık 14-18 kelime), okuyucuyu ekranda tutacak ve kaydırmaya teşvik edecek ultra vurucu, eksiksiz, bağımsız bir editoryal tespittir.
KRİTİK ANLAM & DİL KURALLARI:
- Cümle KESİNLİKLE yarım kalmış bir düşünce veya uzun bir paragrafın kopuk bir parçası olmamalıdır!
- Cümlenin öznesi ve yüklemi tam olmalı; anlamı kendi içinde eksiksiz ve güçlü bir aforizma veya şok edici bir tespit tamamlamalıdır.
- Tam 3 satırda (14-18 kelime) okunacak şekilde kurgulanmalı, sonuna mutlaka nokta (.) veya ünlem (!) konulmalıdır.
- Slayt 2 (İkonikleşme): Konunun neden sıradan olmadığını ve arkasındaki şok edici çıkış noktasını 3 satırda özetleyen vurucu tespit.
- Slayt 3 (Statü Şifresi & Perde Arkası): Görünmeyen gizli mekanizmayı, statü şifresini veya psikolojik gerçeği ifşa eden 3 satırlık sarsıcı tespit.
- Slayt 4 (Kültürel Miras & Kapanış): Günümüz dünyasına etkisini özetleyen ve okuyucuyu yorum yapmaya sevk eden 3 satırlık güçlü kapanış tespiti.

Örnek 3 Satırlık Vurucu Cümle Tonu:
- "Bir nesne yalnızca pahalı olduğu için değil; kime ait olduğunu fısıldadığı için arzu nesnesine dönüşür." (Tam anlam, tam yüklem, tam 3 satır)
- "Herkes tasarımı konuşurken, asıl devrim kimsenin fark etmediği o tek bir detayda gizliydi." (Tam anlam, tam yüklem, tam 3 satır)

3. Görsel ve Video Arama Sorguları Kuralları:
- 'visualNote' ve 'pinterestQueries': En fazla 3–5 kelimelik, somut İngilizce Pinterest arama terimleri (gerçek kişi/marka/nesne/film + dönem). Virgül, nokta, tırnak, "or" ve Midjourney tarzı dolgu kelimeler (aesthetic, editorial photography, 35mm film grain, cinematic, vibe) YASAK.
- 'pinterestQueries': 3 farklı açıdan kısa sorgu [ana konu/kapak, detay/ürün, dönem/ortam]. 'visualNote' ilk sorguyla aynı olmalıdır.
- 'videoQuery': Pexels/Pixabay için özel isimsiz 2–3 kelimelik genel İngilizce B-roll sorgusu.

JSON yapısı:
{
  "title": "Konuyu özetleyen havalı, dergi kapağı tarzı bir isim",
  "shortTitle": "Başlığın dergi arka kapağı listesi için kısa hali: en fazla 4 kelime / 30 karakter, konunun özü (örnek: Gri Devrim: PlayStation)",
  "hook": "Okuyucuyu ilk saniyede yakalayacak, merak uyandıran 1-2 cümlelik vurucu bir soru veya tespit.",
  "lore": [
    "1. Paragraf: Tasarımın, nesnenin veya sahnenin neden ikonikleştiğinin başlangıcı.",
    "2. Paragraf: Arkasındaki statü psikolojisi, gizli sembolizm veya dönemin ruhu.",
    "3. Paragraf: Tüketim çılgınlığı, günümüze mirası ve bıraktığı kültürel iz."
  ],
  "slideQuotes": [
    "Slayt 2 (İkonikleşme): Tam 3 satıra sığacak (14-18 kelime), anlamı ve yüklemi eksiksiz, noktayla biten vurucu tespit.",
    "Slayt 3 (Statü Şifresi): Tam 3 satıra sığacak (14-18 kelime), anlamı ve yüklemi eksiksiz, perde arkasını ifşa eden tespit.",
    "Slayt 4 (Kültürel Miras & Kapanış): Tam 3 satıra sığacak (14-18 kelime), anlamı ve yüklemi eksiksiz, kapanış tespiti."
  ],
  "visualNote": "3-5 kelimelik somut İngilizce ana Pinterest arama sorgusu",
  "pinterestQueries": [
    "3-5 kelimelik ana konu/kapak Pinterest sorgusu",
    "3-5 kelimelik yakın plan detay/ürün Pinterest sorgusu",
    "3-5 kelimelik dönem/ortam Pinterest sorgusu"
  ],
  "videoQuery": "2-3 kelimelik özel isimsiz genel İngilizce stok video B-roll sorgusu",
  "hashtags": ["#etiket1", "#etiket2", "#etiket3", "#etiket4"]
}
Önemli: Kesinlikle hiçbir emoji kullanma. Sadece JSON döndür. Slayt cümlelerinin anlamını asla yarım bırakma.
`;

/**
 * Kullanıcının API anahtarına özel aktif modelleri Google'dan sorgular (sayfalamalı)
 */
export async function getAvailableModels(apiKey) {
  if (!apiKey?.trim()) return [];
  const key = apiKey.trim();
  const collected = [];
  let pageToken = '';
  try {
    for (let page = 0; page < 5; page++) {
      const url = new URL('https://generativelanguage.googleapis.com/v1beta/models');
      url.searchParams.set('pageSize', '100');
      if (pageToken) url.searchParams.set('pageToken', pageToken);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      let res;
      try {
        res = await fetch(url.toString(), {
          headers: { 'x-goog-api-key': key },
          signal: controller.signal
        });
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        if (isAuthFailure(res.status, errText)) {
          console.warn('Gemini API anahtarı geçersiz olduğu için modeller listelenemedi.');
        }
        break;
      }
      const data = await res.json();
      collected.push(...(data.models || []));
      pageToken = data.nextPageToken || '';
      if (!pageToken) break;
    }
    return collected
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => ({
        id: m.name.replace(/^models\//, ""),
        fullName: m.name,
        displayName: m.displayName || m.name.replace(/^models\//, ""),
        description: m.description
      }));
  } catch (err) {
    console.warn("Modeller listelenemedi:", err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Model taraması: hangi model GERÇEKTEN çalışıyor?
// Google'ın model listesi emekliye ayrılmış modelleri (ör. gemini-2.5-flash) hâlâ gösteriyor
// ama çağrınca 404 "no longer available" dönüyor. Bu yüzden listeye güvenilmez; her metin
// modeli tek bir küçük istekle denenir ve sonuç anahtar başına 24 saat saklanır.
//   ok   = cevap verdi (seçilebilir; 10 sn üstü yavaşlar hızlıların arkasına sıralanır)
//   busy = geçici yoğunluk / kota (429, 5xx, zaman aşımı) — seçilebilir, "yoğun" diye işaretlenir
//   dead = 404/400/403 veya 429 "limit: 0" (planda kapalı) — seçilemez ve denenmez
// ---------------------------------------------------------------------------
const PROBE_CACHE_KEY = 'lore_gemini_model_probe';
const PROBE_CACHE_VERSION = 2;
const PROBE_TTL_MS = 24 * 60 * 60 * 1000;
const PROBE_MAX_MODELS = 24;
const SLOW_PROBE_MS = 10000;
const deadModelsByKey = new Map();

function getDeadSet(apiKey) {
  const fp = keyFingerprint(apiKey);
  if (!deadModelsByKey.has(fp)) deadModelsByKey.set(fp, new Set());
  return deadModelsByKey.get(fp);
}

function isPlanLimitZero(status, bodyText) {
  return status === 429 && /limit:\s*0\b/.test(bodyText || '');
}

function isAuthFailure(status, bodyText) {
  return (status === 400 || status === 403)
    && /API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(bodyText || '');
}

function stripOuterJsonFence(rawText) {
  let cleaned = String(rawText || '').trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '').trim();
  }
  return cleaned;
}

function parseModelJson(rawText) {
  const cleaned = stripOuterJsonFence(rawText);
  try {
    return JSON.parse(cleaned);
  } catch (firstErr) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw firstErr;
  }
}

// Anahtarın kendisini saklamadan hangi anahtara ait olduğunu ayırt etmek için kısa parmak izi
function keyFingerprint(apiKey) {
  let h = 0;
  for (const ch of String(apiKey || '')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return String(h >>> 0);
}

// Metin üretmeyen (görsel, ses, gömme vb.) modelleri ele
function isTextModelId(id) {
  return !/image|tts|audio|embedding|veo|imagen|aqa|live|omni|nano|customtools|robotics|computer-use|gemma|transcribe|learnlm/i.test(id);
}

// En yeni nesil önce (Gemini 4 > 3.8 > 3.x > 2.5 > -latest).
// Aynı nesilde tam/hızlı modeller (neon > hydrogen > carbon / flash > pro) lite ve preview'ın önünde.
function modelRank(id) {
  if (/-latest$/.test(id)) return 0.5;
  return parseFloat((id.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1]) || 0;
}
function modelTierRank(id) {
  const s = String(id || '').toLowerCase();
  // Gemini 4 serisi: hız + zeka dengesi için neon > hydrogen > carbon
  if (/gemini-4-neon\b/.test(s)) return 5;
  if (/gemini-4-hydrogen\b/.test(s)) return 4;
  if (/gemini-4-carbon\b/.test(s)) return 3;
  // 3.x ve öncesi: tam flash > pro > flash-lite
  if (/flash/.test(s) && !/lite/.test(s)) return 4;
  if (/\bpro\b/.test(s)) return 3;
  if (/lite/.test(s)) return 1;
  return 2;
}
export function compareModelsNewestFirst(a, b) {
  const ia = a.id || a;
  const ib = b.id || b;
  return (
    modelRank(ib) - modelRank(ia) ||
    modelTierRank(ib) - modelTierRank(ia) ||
    /preview/i.test(ia) - /preview/i.test(ib) ||
    /lite/i.test(ia) - /lite/i.test(ib) ||
    ia.localeCompare(ib)
  );
}

function probeResultBucket(r) {
  if (r.status === 'ok') return (r.ms || 0) >= SLOW_PROBE_MS ? 1 : 0;
  if (r.status === 'busy') return 2;
  return 3;
}

function readProbeCache(apiKey) {
  try {
    const c = JSON.parse(localStorage.getItem(PROBE_CACHE_KEY) || 'null');
    if (!c || c.v !== PROBE_CACHE_VERSION || c.fp !== keyFingerprint(apiKey) || !Array.isArray(c.results)) return null;
    if (Date.now() - c.at > PROBE_TTL_MS) return null;
    return c;
  } catch {
    return null;
  }
}
function writeProbeCache(apiKey, results) {
  try {
    localStorage.setItem(
      PROBE_CACHE_KEY,
      JSON.stringify({ v: PROBE_CACHE_VERSION, fp: keyFingerprint(apiKey), at: Date.now(), results })
    );
  } catch {
    /* depolama dolu: önbelleksiz devam */
  }
}
function syncDeadModels(apiKey, results) {
  const dead = getDeadSet(apiKey);
  dead.clear();
  for (const r of results || []) if (r.status === 'dead') dead.add(r.id);
}

/** Önbellekteki tarama sonucu (24 saatten eski ya da başka anahtara aitse null) */
export function getCachedModelProbe(apiKey) {
  const c = readProbeCache(apiKey);
  if (c) syncDeadModels(apiKey, c.results);
  return c;
}

/** Tek bir modeli küçük bir istekle dener → 'ok' | 'busy' | 'dead' | 'auth_error' */
export async function probeModel(apiKey, id, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const t0 = performance.now();
  const dead = getDeadSet(apiKey);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(id)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim()
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Sadece OK yaz.' }] }] }),
        signal: controller.signal
      }
    );
    recordApiRequest();
    const ms = Math.round(performance.now() - t0);
    if (res.ok) return { status: 'ok', ms };
    const errText = await res.text().catch(() => '');
    if (isAuthFailure(res.status, errText)) {
      return { status: 'auth_error', ms, code: res.status };
    }
    if ([400, 403, 404].includes(res.status)) {
      dead.add(id);
      return { status: 'dead', ms, code: res.status };
    }
    // 429 "limit: 0" = model bu planda hiç yok (geçici kota dolması değil) → kapalı say
    if (isPlanLimitZero(res.status, errText)) {
      dead.add(id);
      return { status: 'dead', ms, code: 'plan' };
    }
    return { status: 'busy', ms, code: res.status };
  } catch {
    return { status: 'busy', ms: Math.round(performance.now() - t0), code: 'timeout' };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Hesaptaki metin modellerini tarar (önbellek 24 saat; force ile yenilenir).
 * Döner: [{ id, displayName, status, ms }] en iyiden kötüye sıralı.
 */
export async function probeWorkingModels(apiKey, { force = false, onProgress } = {}) {
  if (!apiKey?.trim()) throw new Error('Gemini API anahtarı tanımlı değil.');
  if (!force) {
    const cached = getCachedModelProbe(apiKey);
    if (cached) return cached.results;
  } else {
    getDeadSet(apiKey).clear();
    modelChainCache.delete(keyFingerprint(apiKey));
  }
  const listed = await getAvailableModels(apiKey);
  if (!listed.length) throw new Error('Model listesi alınamadı. API anahtarınızı kontrol edin.');
  const candidates = listed
    .filter((m) => isTextModelId(m.id) && /gemini/i.test(m.id))
    .sort(compareModelsNewestFirst)
    .slice(0, PROBE_MAX_MODELS);

  const results = new Array(candidates.length);
  let next = 0;
  let done = 0;
  let authFailed = false;
  // Ücretsiz katman 15 RPM limitini taşmamak için 2 eşzamanlı işçi + hafif aralık
  const worker = async () => {
    while (next < candidates.length && !authFailed) {
      const i = next++;
      const m = candidates[i];
      const r = await probeModel(apiKey, m.id);
      if (r.status === 'auth_error') {
        authFailed = true;
        return;
      }
      results[i] = { id: m.id, displayName: m.displayName || m.id, ...r };
      done++;
      if (onProgress) onProgress(done, candidates.length);
    }
  };
  await Promise.all([worker(), worker()]);

  if (authFailed) {
    throw new Error('Gemini API anahtarı geçersiz veya yetkisiz. Lütfen anahtarınızı kontrol edin.');
  }

  const finalResults = results.filter(Boolean);
  finalResults.sort((a, b) => probeResultBucket(a) - probeResultBucket(b) || compareModelsNewestFirst(a, b));
  writeProbeCache(apiKey, finalResults);
  syncDeadModels(apiKey, finalResults);
  return finalResults;
}

/** Tarama sonucundan önerilen model: ilk hızlı çalışan, yoksa ilk çalışan, yoksa ilk yoğun */
export function pickBestModel(results) {
  const list = results || [];
  return (
    list.find((r) => r.status === 'ok' && (r.ms || 0) < SLOW_PROBE_MS)?.id ||
    list.find((r) => r.status === 'ok')?.id ||
    list.find((r) => r.status === 'busy')?.id ||
    null
  );
}

/**
 * Seçili model bu hesapta çalışıyor mu? Çalışmıyorsa (dead) en iyi çalışan modeli döndürür.
 * Önce önbelleğe bakar; bilgi yoksa yalnızca seçili modeli dener (1 istek), ölüyse tam tarar.
 */
export async function ensureWorkingModel(apiKey, current) {
  if (!apiKey?.trim()) return current;
  const id = String(current || '').replace(/^models\//, '');
  const dead = getDeadSet(apiKey);
  const cached = getCachedModelProbe(apiKey);
  const known = cached?.results.find((r) => r.id === id);
  if (known && known.status !== 'dead') return id;
  if (!known && id && !dead.has(id)) {
    const r = await probeModel(apiKey, id);
    if (r.status === 'auth_error') return id;
    if (r.status !== 'dead') return id;
  }
  const results = cached ? cached.results : await probeWorkingModels(apiKey);
  return pickBestModel(results) || id;
}

// Yardımcı istekler (kısa başlık, derinlik makalesi) için denenecek model sırası:
// önce kullanıcının seçtiği model, sonra tarama/canlı listedeki en yeni flash modeller.
// Ölü (404) modeller hiç denenmez.
const modelChainCache = new Map();
const MODEL_CHAIN_TTL_MS = 10 * 60 * 1000;
export async function resolveModelChain(apiKey, preferred) {
  const userModel = String(
    preferred ||
      (() => {
        try {
          return localStorage.getItem('lore_gemini_model') || '';
        } catch {
          return '';
        }
      })()
  ).replace(/^models\//, '');

  const cached = getCachedModelProbe(apiKey);
  let pool;
  if (cached) {
    pool = cached.results.filter((r) => r.status !== 'dead').map((r) => r.id);
  } else {
    const fp = keyFingerprint(apiKey);
    const entry = modelChainCache.get(fp);
    const isFresh = entry && (Date.now() - entry.at) < MODEL_CHAIN_TTL_MS;
    const promise = isFresh ? entry.promise : getAvailableModels(apiKey);
    if (!isFresh) modelChainCache.set(fp, { at: Date.now(), promise });
    const available = await promise;
    if (!available.length) modelChainCache.delete(fp); // sonraki çağrıda yeniden dene
    pool = available.filter((m) => isTextModelId(m.id)).sort(compareModelsNewestFirst).map((m) => m.id);
  }
  const dead = getDeadSet(apiKey);
  const ordered = [userModel, ...pool].filter((id) => id && !dead.has(id));
  return Array.from(new Set(ordered)).slice(0, 8);
}

// Yanıttan metni al (düşünen modellerde "thought" parçalarını atla)
function extractResponseText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts.filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('');
}

// Pinterest / stok video sorgusunu kısa ve temiz tut (Midjourney cümlelerini ve dolgu sıfatları ayıkla; Dr./No. kısaltmalarını koru)
const VISUAL_FILLER_RE = /\b(aesthetic|aesthetics|editorial\s+photography|photography|photoshoot|cinematic|high\s+contrast|35mm\s+film\s+grain|film\s+grain|vibe|vibes|archive\s+photo|minimalist\s+avant-garde)\b/gi;
export function sanitizeVisualQuery(raw, maxWords = 5) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .split(/[,;\n]|\s+\bor\b\s+/i)[0]
    .replace(/\.+$/, '')
    .replace(VISUAL_FILLER_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = s.split(' ').filter(Boolean);
  if (words.length > maxWords) s = words.slice(0, maxWords).join(' ');
  return s;
}

export function normalizeVisualQueries(parsed) {
  const candidates = [];
  if (Array.isArray(parsed?.pinterestQueries)) {
    for (const q of parsed.pinterestQueries) {
      const clean = sanitizeVisualQuery(q, 5);
      if (clean) candidates.push(clean);
    }
  }
  const primaryFromNote = sanitizeVisualQuery(parsed?.visualNote, 5);
  if (primaryFromNote && !candidates.some((c) => c.toLowerCase() === primaryFromNote.toLowerCase())) {
    candidates.unshift(primaryFromNote);
  }
  const seen = new Set();
  const pinterestQueries = [];
  for (const q of candidates) {
    const key = q.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      pinterestQueries.push(q);
    }
    if (pinterestQueries.length >= 3) break;
  }
  const visualNote = pinterestQueries[0] || primaryFromNote || (parsed?.visualNote || '').trim();
  const videoQuery = sanitizeVisualQuery(parsed?.videoQuery, 4) || visualNote;
  return { visualNote, pinterestQueries, videoQuery };
}

// Kısaltma ve ondalık sayılardaki noktaları (Dr., St., No., 3.5) kesmeden cümlelere ayır
function splitSentencesSafe(text) {
  const sentences = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;
    const prev = text[i - 1] || '';
    const next = text[i + 1] || '';
    // Ondalık sayı (3.5) veya kısaltma (Dr., Mr., Ms., St., No., Prof., vs., vb.)
    if (ch === '.' && /\d/.test(prev) && /\d/.test(next)) continue;
    const before = text.slice(Math.max(0, i - 6), i + 1);
    if (ch === '.' && /\b(Dr|Mr|Mrs|Ms|St|No|Prof|Jr|Sr|vs|vb|örn)\.$/i.test(before)) continue;
    if (next && !/[\s"”'’)\]]/.test(next)) continue;
    const slice = text.slice(start, i + 1).trim();
    if (slice) sentences.push(slice);
    start = i + 1;
  }
  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
}

// Cümle ayıklayıcı (kısa slayt metni fallback'i - anlamı tam, eksiksiz cümle)
export function getPunchyExcerpt(text, maxSentences = 1) {
  if (!text) return "";
  const clean = text.trim().replace(/^["'“]+|["'”]+$/g, '');
  const sentences = splitSentencesSafe(clean);
  if (sentences.length > 0) {
    const out = sentences.slice(0, maxSentences).join(" ").trim();
    return out + (/[.!?]$/.test(out) ? '' : '.');
  }
  return clean + (/[.!?]$/.test(clean) ? '' : '.');
}

/**
 * Gerçek Instagram Yayın Metni Formatlayıcı
 * Geliştirici etiketlerini ([Gönderi Başlığı: ...], Kanca (Hook): vb.) kaldırır.
 * Instagram akışında tam bir editoryal dergi paylaşımı gibi başlık, kanca, paragraflar ve etiketleri temizce birleştirir.
 */
export function cleanRawCaption(text) {
  if (!text) return '';
  return text
    .replace(/\[\s*Gönderi Başlığı:\s*([^\]]+)\]/gi, '$1\n')
    .replace(/^Kanca\s*\(\s*Hook\s*\)\s*:\s*/gim, '')
    .replace(/^Lore\s*\(\s*Hikaye\s*\)\s*:\s*/gim, '')
    .replace(/^Küratörün Görsel Notu:\s*[^\n]+(\n|$)/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function formatInstagramCaption(post) {
  if (!post) return '';

  if (typeof post === 'string') {
    return cleanRawCaption(post);
  }

  const title = (post.title || '').trim();
  const hook = (post.hook || '').trim();

  let loreParagraphs = [];
  if (Array.isArray(post.lore)) {
    loreParagraphs = post.lore.map((p) => (typeof p === 'string' ? p.trim() : '')).filter(Boolean);
  } else if (typeof post.lore === 'string') {
    loreParagraphs = post.lore.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  }

  let hashtagsStr = '';
  if (Array.isArray(post.hashtags)) {
    hashtagsStr = post.hashtags
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .join(' ');
  } else if (typeof post.hashtags === 'string') {
    hashtagsStr = post.hashtags.trim();
  }

  if (loreParagraphs.length === 0 && post.formattedCaption) {
    return cleanRawCaption(post.formattedCaption);
  }

  const parts = [];

  // 1. Manşet Başlık (Türkçe i -> İ uyumlu)
  if (title) {
    parts.push(title.toLocaleUpperCase('tr-TR'));
  }

  // 2. Kanca Cümlesi
  if (hook) {
    parts.push(hook);
  }

  // 3. Hikaye ve Detay Paragrafları
  if (loreParagraphs.length > 0) {
    parts.push(loreParagraphs.join('\n\n'));
  }

  // 4. Ayrım ve Etiketler
  if (hashtagsStr) {
    parts.push(`· · ·\n${hashtagsStr}`);
  }

  return parts.join('\n\n');
}

export async function generateEditorialPost({ apiKey, category, decade, customTopic, model, onProgress, project }) {
  if (!apiKey?.trim()) {
    throw new Error("Lütfen ayarlardan geçerli bir Gemini API anahtarı girin.");
  }

  const promptUser = `
Proje: ${project?.name || 'Post Creator'}
Kategori: ${category}
${project?.filterTypeLabel || 'Filtre / Dönem'}: ${decade}
Özel Konu: ${customTopic?.trim() ? customTopic.trim() : "Seçimi sen yap (bu projeye en uygun, en çarpıcı konuyu seç)"}
`;

  if (onProgress) onProgress("Google'dan hesabınıza uygun aktif modeller listeleniyor...");

  // Seçili model + çalışan modeller (tarama önbelleği ya da canlı liste, en yeni flash önce);
  // bu hesapta ölü (404) olduğu bilinen modeller hiç denenmez.
  const chain = await resolveModelChain(apiKey, model);
  let targetModelNames = chain.map((id) => `models/${id}`);
  if (targetModelNames.length === 0 && model) targetModelNames = [`models/${String(model).replace(/^models\//, "")}`];

  let lastError = null;

  for (const currentModelFullName of targetModelNames) {
    const shortName = currentModelFullName.replace(/^models\//, "");
    if (onProgress) {
      onProgress(`İçerik üretiliyor: ${shortName}...`);
    }

    const controller = new AbortController();
    // Yeni nesil modeller tam makale için 14 sn'yi aşabiliyor (gemini-3.5-flash kısa bir
    // istekte bile ~17 sn sürdü) → erken kesip sonraki modele atlamasın
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(shortName)}:generateContent`;

      const payload = {
        contents: [
          {
            role: "user",
            parts: [{ text: promptUser }]
          }
        ],
        systemInstruction: {
          parts: [{ text: buildSystemInstruction(project) }]
        },
        generationConfig: {
          temperature: 0.75,
          topP: 0.95,
          responseMimeType: "application/json"
        }
      };

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey.trim()
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const rawErr = await res.text().catch(() => '');
        if (isAuthFailure(res.status, rawErr)) {
          throw new Error("Gemini API Anahtarınız geçersiz. Lütfen sağ üstteki ayarlardan anahtarı kontrol edin.");
        }
        let errorData = {};
        try {
          errorData = JSON.parse(rawErr);
        } catch {
          /* plain text error */
        }
        if (res.status === 404 || isPlanLimitZero(res.status, rawErr)) getDeadSet(apiKey).add(shortName);
        const msg = errorData.error?.message || `HTTP ${res.status}: ${res.statusText}`;
        console.warn(`Model ${currentModelFullName} başarısız: ${msg}`);
        throw new Error(msg);
      }

      const data = await res.json();
      recordApiRequest();
      const rawText = extractResponseText(data);
      if (!rawText) throw new Error("Yapay zekadan boş yanıt döndü.");

      const parsed = parseModelJson(rawText);

      // Slide quotes fallback (3 slides: 2, 3 and 4)
      const rawSlideQuotes = Array.isArray(parsed.slideQuotes) && parsed.slideQuotes.length >= 3
        ? parsed.slideQuotes
        : [
            getPunchyExcerpt(Array.isArray(parsed.lore) ? parsed.lore[0] : parsed.lore, 1),
            getPunchyExcerpt(Array.isArray(parsed.lore) ? (parsed.lore[1] || parsed.lore[0]) : parsed.lore, 1),
            getPunchyExcerpt(Array.isArray(parsed.lore) ? (parsed.lore[2] || parsed.lore[0]) : parsed.lore, 1)
          ];

      // Slaytlarda anlamı tam, eksiksiz vurucu cümle garantisi (Dr./No./3.5 kısaltmaları kesilmez)
      const slideQuotes = rawSlideQuotes.map((q) => {
        if (!q) return '';
        let s = String(q).trim().replace(/^["'“]+|["'”]+$/g, '');
        if (!s) return '';
        if (!/[.!?]$/.test(s)) {
          s = s.replace(/[,;:\s]+$/, '') + '.';
        }
        return s;
      });

      // Gerçek Instagram Açıklama (Caption) formatı (Editoryal Dergi Akışı)
      const formattedCaption = formatInstagramCaption(parsed);
      const { visualNote, pinterestQueries, videoQuery } = normalizeVisualQueries(parsed);
      const normalizedLore = Array.isArray(parsed.lore)
        ? parsed.lore.filter((p) => typeof p === 'string' && p.trim())
        : (typeof parsed.lore === 'string' && parsed.lore.trim() ? [parsed.lore.trim()] : []);

      return {
        ...parsed,
        visualNote,
        pinterestQueries,
        videoQuery,
        lore: normalizedLore,
        slideQuotes,
        category,
        decade,
        formattedCaption,
        activeModelUsed: shortName,
        projectId: project?.id || 'lore-magazine',
        projectName: project?.name || 'Lore Magazine',
        projectShortCode: project?.shortCode || 'LORE',
        watermark: project?.watermark || project?.shortCode || 'L O R E',
        accentColor: project?.accentColor || '#e6c280',
        createdAt: new Date().toISOString(),
        id: "post_" + Date.now()
      };
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err;

      if (err.message && (err.message.includes("Anahtarınız geçersiz") || err.message.includes("API key not valid") || err.message.includes("API_KEY_INVALID") || err.message.includes("PERMISSION_DENIED"))) {
        throw new Error("Gemini API Anahtarınız geçersiz. Lütfen sağ üstteki ayarlardan anahtarı kontrol edin.");
      }
    }
  }

  throw new Error(
    lastError?.message || "İçerik üretilemedi. Lütfen API anahtarınızı kontrol edin."
  );
}

/**
 * 90'lar Editoryal Dergi Formatı İçin Derinlemesine Kültürel Analiz ve Arşiv Notları Üretir
 * Instagram'a sığmayan detaylı perde arkası, tasarım sosyolojisi, tarihi anekdotlar ve dipnotları içerir.
 */
export async function generateDeepMagazineEssay({ post, project, apiKey, model }) {
  const activeKey = apiKey || getStoredApiKey();
  if (!activeKey) {
    throw new Error('Lütfen Gemini API anahtarınızı tanımlayın.');
  }

  const isLoreProject = !project || project.id === 'lore-magazine';
  const roleLine = isLoreProject
    ? "Rol: 1990'ların kült İngiliz ve İtalyan editoryal dergilerinin (The Face, Ray Gun, Dazed, Vogue Italia) Baş Editörü ve Kültür Tarihçisi."
    : `Rol: "${project.name}" dergisinin Baş Editörü. Yayın yaklaşımı: ${project.editorialTone || project.tagline || 'Derinlikli, entelektüel ve seçkin dergi üslubu.'}`;
  const periodLabel = post.period || post.decade || (isLoreProject ? "90'lar" : project?.filterCategoryTitle || 'Özel Dosya');

  const prompt = `
${roleLine}
Proje: ${project?.name || 'Lore Magazine'}${project?.tagline ? ` (${project.tagline})` : ''}
Konu: "${post.title || post.conceptTitle}"
Kategori / Odak: ${post.category || 'Kültür'} - ${periodLabel}
Mevcut Instagram Özeti: ${(post.lore || []).join(' ')}

Görev:
Bu konu için Instagram slaytlarına ve karakter sınırlarına SIĞMAYAN, dergi okuyucusuna derin tatmin sunacak "Özel Dergi Dosyası" hazırla. Emoji kullanma.

JSON Formatında Sadece Aşağıdaki Yapıyı Döndür:
{
  "subtitle": "Dergi mizanpajına yakışan çarpıcı, edebi bir alt başlık",
  "deepEssay": [
    "1. Paragraf: Konunun çıkış noktası, bağlamı ve dönemin/alanın ruhunu nasıl yakaladığı.",
    "2. Paragraf: Arkasındaki gizli mekanizma, tasarım veya düşünce kırılması; neden sıradan bir trend değil kalıcı bir eşik olduğu.",
    "3. Paragraf: Bugünden geriye bakıldığında bıraktığı miras ve gelecekteki yankısı."
  ],
  "pullQuote": "Sayfanın ortasına büyük harflerle basılacak, ultra vurucu ve sarsıcı bir aforizma veya alıntı.",
  "culturalTrivia": [
    { "label": "Dönüm Noktası", "detail": "Konuyla ilgili spesifik bir yıl, olay veya kırılma anı." },
    { "label": "Kilit İsimler & Arka Plan", "detail": "İlgili tasarımcı, yönetmen, mühendis, mimar veya hareket." },
    { "label": "Teknik & Estetik Detay", "detail": "Kullanılan malzeme, mimari karar, tipografi veya üretim sırrı." },
    { "label": "Kültürel Yankı", "detail": "Topluluk, sektör veya sokak kültüründeki somut karşılığı." }
  ],
  "curatorNote": "Görsel küratörünün 1-2 cümlelik estetik değerlendirmesi ve kadraj notu."
}
`;

  const cleanKey = activeKey.trim();
  const uniqueModels = await resolveModelChain(cleanKey, model);

  for (const mod of uniqueModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mod)}:generateContent`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.8,
            responseMimeType: 'application/json'
          }
        }),
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        if (isAuthFailure(res.status, errText)) {
          throw new Error('Gemini API anahtarınız geçersiz. Lütfen ayarlardan kontrol edin.');
        }
        if (res.status === 404 || isPlanLimitZero(res.status, errText)) getDeadSet(cleanKey).add(mod);
        console.warn(`Dergi derinlik üretimi ${mod}: HTTP ${res.status}`, errText.slice(0, 300));
        continue;
      }
      const data = await res.json();
      recordApiRequest();
      const rawText = extractResponseText(data);
      if (!rawText) continue;

      const parsed = parseModelJson(rawText);
      return parsed;
    } catch (e) {
      clearTimeout(timer);
      if (e?.message?.includes('anahtarınız geçersiz')) throw e;
      console.warn(`Dergi derinlik üretimi ${mod} ile başarısız:`, e);
    }
  }

  throw new Error('Dergi makalesi üretilemedi. Lütfen bağlantınızı ve API anahtarınızı kontrol edin.');
}

/**
 * Dergi listelerindeki (İçindekiler, arka kapak "Bu Sayıda") uzun başlıkları kısaltır.
 * Her öğe kendi `maxChars` sınırını taşıyabilir (varsayılan 30): satıra sığacak uzunluk.
 * Tek istekte toplu çalışır; { [id]: kısaBaşlık } döndürür.
 */
export async function generateShortMagazineTitles({ items, apiKey, model }) {
  const activeKey = (apiKey || getStoredApiKey()).trim();
  if (!activeKey) throw new Error('Gemini API anahtarı tanımlı değil.');
  if (!items?.length) return {};

  const list = items.map((it) => ({
    id: String(it.id),
    title: it.title || '',
    concept: it.conceptTitle || '',
    maxChars: Math.max(8, Math.round(Number(it.maxChars) || 30))
  }));
  const prompt = `
Rol: 1990'lar kültür dergisinin baş editörü.
Görev: Aşağıdaki makale başlıklarını derginin içindekiler ve "Bu Sayıda" listelerinde tek satıra sığacak şekilde kısalt.

Kurallar:
- Her kısa başlık, o öğenin "maxChars" değerini (boşluklar dahil karakter sayısı) KESİNLİKLE aşmasın ve en fazla 4 kelime olsun.
- Sınır izin veriyorsa sınıra yakın, bilgi taşıyan bir başlık yaz; gereksiz kısaltma yapma.
- Konunun özünü ve özel adını koru; açıklayıcı uzun kuyruğu at.
- Başlıkta "Ana İfade: Özel Ad" yapısı varsa onu kullan.
- Örnek (maxChars 30): "Gri Devrim: PlayStation ve 90'ların Oturma Odasını Ele Geçiren Konsol" -> "Gri Devrim: PlayStation"
- Örnek (maxChars 14): aynı başlık -> "PlayStation"
- Türkçe yazım ve özel adların doğru yazılışı korunmalı (PlayStation, Nokia, MTV...).
- Tırnak işareti ve sonda nokta kullanma.

Başlıklar (JSON):
${JSON.stringify(list)}

Sadece şu JSON yapısını döndür:
{ "titles": [ { "id": "aynı id", "shortTitle": "kısa başlık" } ] }
`;

  for (const mod of await resolveModelChain(activeKey, model)) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mod)}:generateContent`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': activeKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
        }),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        if (isAuthFailure(res.status, errText)) {
          throw new Error('Gemini API anahtarınız geçersiz. Lütfen ayarlardan kontrol edin.');
        }
        if (res.status === 404 || isPlanLimitZero(res.status, errText)) getDeadSet(activeKey).add(mod);
        console.warn(`Kısa başlık üretimi ${mod}: HTTP ${res.status}`, errText.slice(0, 300));
        continue;
      }
      const data = await res.json();
      recordApiRequest();
      const rawText = extractResponseText(data);
      if (!rawText) continue;
      const parsed = parseModelJson(rawText);
      const out = {};
      for (const row of parsed?.titles || []) {
        const short = String(row?.shortTitle || '').trim().replace(/^["'“”\s]+|["'“”.,;:\s]+$/g, '');
        if (row?.id != null && short) out[String(row.id)] = short;
      }
      return out;
    } catch (e) {
      clearTimeout(timer);
      if (e?.message?.includes('anahtarınız geçersiz')) throw e;
      console.warn(`Kısa başlık üretimi ${mod} ile başarısız:`, e);
    }
  }
  throw new Error('Kısa başlıklar üretilemedi.');
}
