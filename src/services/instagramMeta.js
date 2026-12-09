/**
 * Meta / Instagram Graph API - İçerik Yayınlama & Zamanlama Servisi
 * Resmi Instagram Content Publishing API Entegrasyonu (Carousel & Scheduled Posts)
 */

const DEFAULT_IMGUR_CLIENT_ID = '546c25a59c58ad7'; // Aktif Client-ID
const META_API_VERSION = 'v21.0';
const DEFAULT_META_TIMEOUT_MS = 30000;

async function safeJson(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_META_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('İstek zaman aşımına uğradı. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function getStoredMetaAccessToken() {
  return localStorage.getItem('lore_meta_access_token') || '';
}

export function setStoredMetaAccessToken(token) {
  if (token) {
    localStorage.setItem('lore_meta_access_token', token.trim());
  } else {
    localStorage.removeItem('lore_meta_access_token');
  }
}

export function getStoredInstagramAccountId() {
  return localStorage.getItem('lore_meta_ig_account_id') || '';
}

export function setStoredInstagramAccountId(id) {
  if (id) {
    localStorage.setItem('lore_meta_ig_account_id', id.trim());
  } else {
    localStorage.removeItem('lore_meta_ig_account_id');
  }
}

export function getStoredImgurClientId() {
  const val = localStorage.getItem('lore_imgur_client_id');
  if (!val || val === 'c73499dc88701e8') {
    return DEFAULT_IMGUR_CLIENT_ID;
  }
  return val;
}

export function setStoredImgurClientId(id) {
  if (id) {
    localStorage.setItem('lore_imgur_client_id', id.trim());
  } else {
    localStorage.removeItem('lore_imgur_client_id');
  }
}

export function getStoredMetaProfile() {
  try {
    const raw = localStorage.getItem('lore_meta_profile');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredMetaProfile(profile) {
  if (profile) {
    localStorage.setItem('lore_meta_profile', JSON.stringify(profile));
  } else {
    localStorage.removeItem('lore_meta_profile');
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lore_meta_profile_updated', { detail: profile }));
  }
}

/**
 * Instagram Hesabının Profilini ve Yayınlama İzinlerini Doğrular
 */
export async function fetchInstagramProfile(accessToken = getStoredMetaAccessToken(), igAccountId = getStoredInstagramAccountId()) {
  if (!accessToken || !igAccountId) {
    throw new Error('Lütfen Meta Access Token ve Instagram Hesap ID giriniz.');
  }

  const cleanToken = accessToken.trim();
  const cleanId = igAccountId.trim();

  const url = `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(cleanId)}?fields=id,username,name,profile_picture_url,followers_count&access_token=${encodeURIComponent(cleanToken)}`;

  const res = await fetchWithTimeout(url, {}, 20000);
  const data = await safeJson(res);

  if (!res.ok || data.error) {
    const msg = data.error?.message || `Meta API Hatası (HTTP ${res.status})`;
    throw new Error(msg);
  }

  const profile = {
    id: data.id,
    username: data.username,
    name: data.name,
    picture: data.profile_picture_url,
    followers: data.followers_count,
    connectedAt: new Date().toISOString()
  };

  setStoredMetaProfile(profile);
  return profile;
}

/**
 * DataURL'i gerçek binary Blob'a dönüştürür.
 */
export function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:') || !dataUrl.includes(',')) {
    throw new Error('Slayt görseli geçerli bir DataURL formatında değil.');
  }
  const parts = dataUrl.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Görseli kesin olarak 1080x1350 JPEG formatına ve geçerli DataURL'e dönüştürür.
 * Meta Graph API Instagram Publishing SADECE JPEG formatı kabul eder.
 */
export async function ensureJpegDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      reject(new Error('Slayt görseli zaman aşımına uğradı ve JPEG formatına dönüştürülemedi.'));
    }, 15000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        // Eğer görsel zaten tam 1080x1350 JPEG ise, sıfır kayıp için orijinal %100 stüdyo karesini koru
        if (
          typeof dataUrl === 'string' &&
          dataUrl.startsWith('data:image/jpeg') &&
          img.naturalWidth === 1080 &&
          img.naturalHeight === 1350
        ) {
          resolve(dataUrl);
          return;
        }

        // Instagram 4:5 dikey portre standardı: 1080x1350 (en-boy oranını koruyan cover kırpma)
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1350;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#0c0d10';
        ctx.fillRect(0, 0, 1080, 1350);

        const iw = img.naturalWidth || 1080;
        const ih = img.naturalHeight || 1350;
        const srcRatio = iw / ih;
        const dstRatio = 1080 / 1350;
        let sx = 0;
        let sy = 0;
        let sw = iw;
        let sh = ih;
        if (srcRatio > dstRatio) {
          sw = ih * dstRatio;
          sx = (iw - sw) / 2;
        } else {
          sh = iw / dstRatio;
          sy = (ih - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 1080, 1350);
        resolve(canvas.toDataURL('image/jpeg', 0.98));
      } catch (err) {
        reject(new Error('Görsel JPEG formatına dönüştürülemedi (CORS/Canvas engeli): ' + (err?.message || err)));
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      // Meta Instagram API yalnızca JPEG kabul eder; zaten JPEG değilse sessizce geçirme
      if (typeof dataUrl === 'string' && /^data:image\/jpe?g;base64,/i.test(dataUrl)) {
        resolve(dataUrl);
      } else {
        reject(new Error('Slayt görseli yüklenemedi veya JPEG formatına dönüştürülemedi.'));
      }
    };
    img.src = dataUrl;
  });
}

/**
 * Slayt Görselini Meta'nın indirebilmesi için doğrudan genel JPEG URL'ine dönüştürür.
 * 1. Tercih: Yerel Vite sunucu köprüsü (/api/upload-slide)
 * 2. Yedek: Imgur API (Binary Blob & güncel Client-ID rotasyonu)
 */
export async function uploadSlideToPublicUrl(dataUrl, customImgurKey = null) {
  const jpegUrl = await ensureJpegDataUrl(dataUrl);
  const blob = dataUrlToBlob(jpegUrl);
  const failureReasons = [];

  // 1. Tercih: Yerel Vite sunucu köprüsü (/api/upload-slide) - Hızlı ve doğrudan
  try {
    const bridgeRes = await fetchWithTimeout('/api/upload-slide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl: jpegUrl })
    }, 35000);
    const json = await safeJson(bridgeRes);
    if (bridgeRes.ok && json?.url) {
      return json.url;
    }
    if (bridgeRes.status === 404) {
      failureReasons.push('Yerel yükleme köprüsü aktif değil (statik/GitHub Pages ortamı)');
    } else {
      failureReasons.push(json?.error || `Yerel köprü HTTP ${bridgeRes.status}`);
    }
  } catch (err) {
    failureReasons.push(`Yerel köprü: ${err?.message || 'erişilemedi'}`);
    console.warn('Yerel köprü erişilemedi, Imgur deneniyor:', err);
  }

  // 2. Tercih: Imgur API (Binary Blob ile doğrudan JPEG yükleme)
  const clientIds = Array.from(new Set([
    customImgurKey,
    getStoredImgurClientId(),
    DEFAULT_IMGUR_CLIENT_ID
  ].filter(Boolean)));

  for (const cid of clientIds) {
    try {
      const formData = new FormData();
      formData.append('image', blob, `slide_${Date.now()}.jpg`);

      const res = await fetchWithTimeout('https://api.imgur.com/3/image', {
        method: 'POST',
        headers: {
          Authorization: `Client-ID ${cid}`
        },
        body: formData
      }, 25000);

      const json = await safeJson(res);
      if (res.ok && json.data?.link) {
        return json.data.link.replace(/^http:/, 'https:');
      }
      const imgurErr = typeof json?.data?.error === 'string'
        ? json.data.error
        : json?.data?.error?.message || res.statusText;
      failureReasons.push(`Imgur HTTP ${res.status}${imgurErr ? ` (${imgurErr})` : ''}`);
    } catch (err) {
      failureReasons.push(`Imgur: ${err?.message || 'bağlantı hatası'}`);
      console.warn(`Imgur (${cid}) yüklemesi başarısız:`, err);
    }
  }

  const detail = failureReasons.length ? ` Ayrıntı: ${failureReasons.join(' | ')}` : '';
  throw new Error(
    `Slayt görseli Meta sunucularının erişebileceği genel bir JPEG bağlantısına dönüştürülemedi. Canlı sitede (GitHub Pages) güvenilir paylaşım için kendi Imgur Client-ID'nizi girin veya yerel geliştirme sunucusu (npm run dev) üzerinden paylaşın.${detail}`
  );
}

/**
 * 4 Slaytlık Carousel Gönderisini Instagram'da Anında Yayınlar veya İleri Bir Tarihe Planlar
 * 
 * @param {Object} params
 * @param {string[]} params.slideDataUrls - 4 slaytın PNG Base64 DataURL dizisi
 * @param {string} params.caption - Instagram gönderi açıklaması (Caption)
 * @param {Date|string|null} params.scheduledTime - null ise anında yayınlar; tarih verilirse Meta'da planlar
 * @param {Function} params.onProgress - Adım bildirim geri çağrısı
 */
async function waitForContainerReady(creationId, accessToken, onProgress, label = 'Meta medya') {
  const maxAttempts = 15;
  let lastStatus = 'UNKNOWN';

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let res;
    let data = {};
    try {
      res = await fetchWithTimeout(
        `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(creationId)}?fields=status_code,status&access_token=${encodeURIComponent(accessToken)}`,
        {},
        15000
      );
      data = await safeJson(res);
    } catch (err) {
      if (attempt === maxAttempts - 1) {
        throw new Error(`${label} durumu kontrol edilemedi: ${err?.message || 'ağ hatası'}`);
      }
      await new Promise((r) => setTimeout(r, 2000));
      continue;
    }

    if (!res.ok || data.error) {
      const errMsg = data.error?.message || `HTTP ${res.status}`;
      if ([400, 401, 403].includes(res.status) || data.error?.code === 190) {
        throw new Error(`${label} durum sorgusu reddedildi: ${errMsg}`);
      }
      if (attempt === maxAttempts - 1) {
        throw new Error(`${label} durumu doğrulanamadı: ${errMsg}`);
      }
      await new Promise((r) => setTimeout(r, 2000));
      continue;
    }

    const status = data?.status_code;
    if (status) lastStatus = status;
    if (status === 'FINISHED' || status === 'PUBLISHED') return true;
    if (status === 'ERROR' || status === 'EXPIRED') {
      throw new Error(`${label} işlenemedi (${status}): ${data?.status || 'Bilinmeyen hata'}`);
    }
    if (onProgress && attempt > 0) {
      onProgress(`${label} işleniyor (${attempt + 1}/${maxAttempts})...`);
    }
    if (attempt < maxAttempts - 1) {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  throw new Error(
    `${label} işleme zaman aşımına uğradı (son durum: ${lastStatus}). Meta sunucuları yoğun olabilir, lütfen biraz sonra tekrar deneyin.`
  );
}

export async function publishOrScheduleInstagramCarousel({
  slideDataUrls,
  caption,
  scheduledTime = null,
  onProgress
}) {
  const accessToken = getStoredMetaAccessToken();
  const igAccountId = getStoredInstagramAccountId();

  if (!accessToken || !igAccountId) {
    throw new Error('Lütfen önce Instagram / Meta hesabınızı bağlayın.');
  }

  if (!slideDataUrls || slideDataUrls.length < 2) {
    throw new Error('Instagram Carousel için en az 2 slayt görseli gereklidir.');
  }

  // Zamanlama kontrolü: geçersiz tarih asla anında yayına düşmemeli; ayrıca Meta Instagram API'si carousel planlamayı doğrudan desteklemez
  if (scheduledTime !== null && scheduledTime !== undefined) {
    const dateObj = new Date(scheduledTime);
    const tsMs = dateObj.getTime();
    if (Number.isNaN(tsMs)) {
      throw new Error('Geçersiz planlama tarihi. Lütfen geçerli bir tarih ve saat seçin.');
    }
    const diffMinutes = (Math.floor(tsMs / 1000) - Math.floor(Date.now() / 1000)) / 60;
    if (diffMinutes < 10) {
      throw new Error('Planlanan tarih en az 10 dakika sonrası olmalıdır.');
    }
    if (diffMinutes > 75 * 24 * 60) {
      throw new Error('Planlanan tarih en fazla 75 gün sonrası olabilir.');
    }
    throw new Error(
      'Meta Instagram Graph API, Carousel gönderileri için doğrudan ileri tarihli zamanlamayı (scheduled_publish_time) desteklemez. Hemen paylaşmak için "Hemen Şimdi Yayınla" seçeneğini kullanın; ileri tarihli planlama için slaytları indirip Meta Business Suite üzerinden planlayabilirsiniz.'
    );
  }

  // ADIM 1: Slayt görsellerini Meta'nın erişebileceği genel URL'lere yükle
  const publicImageUrls = [];
  for (let i = 0; i < slideDataUrls.length; i++) {
    if (onProgress) {
      onProgress(`Görseller hazırlanıyor (${i + 1}/${slideDataUrls.length})...`);
    }
    const publicUrl = await uploadSlideToPublicUrl(slideDataUrls[i]);
    publicImageUrls.push(publicUrl);
  }

  const safeAccountId = encodeURIComponent(igAccountId.trim());

  // ADIM 2: Her slayt için Meta Carousel Item Konteyneri oluştur (POST body ile, URL sınırı ve token sızıntısı olmadan)
  const itemContainerIds = [];
  for (let i = 0; i < publicImageUrls.length; i++) {
    if (onProgress) {
      onProgress(`Meta sunucularına iletiliyor (${i + 1}/${publicImageUrls.length})...`);
    }

    const itemUrl = `https://graph.facebook.com/${META_API_VERSION}/${safeAccountId}/media`;
    const params = new URLSearchParams({
      image_url: publicImageUrls[i],
      is_carousel_item: 'true',
      access_token: accessToken
    });

    const res = await fetchWithTimeout(itemUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    }, 30000);
    const data = await safeJson(res);

    if (!res.ok || data.error || !data.id) {
      throw new Error(`Slayt ${i + 1} Meta'ya yüklenemedi: ${data.error?.message || `HTTP ${res.status}`}`);
    }

    itemContainerIds.push(data.id);
  }

  // ADIM 2.5: Tüm slayt konteynerlerinin Meta tarafında işlenmesini bekle (erken parent oluşturma hatasını önler)
  for (let i = 0; i < itemContainerIds.length; i++) {
    if (onProgress) {
      onProgress(`Slayt ${i + 1}/${itemContainerIds.length} Meta tarafından doğrulanıyor...`);
    }
    await waitForContainerReady(itemContainerIds[i], accessToken, onProgress, `Slayt ${i + 1}`);
  }

  // ADIM 3: Ana Carousel Paketini (Parent Container) Oluştur
  if (onProgress) {
    onProgress('Carousel paketi ve açıklama metni oluşturuluyor...');
  }

  const carouselUrl = `https://graph.facebook.com/${META_API_VERSION}/${safeAccountId}/media`;
  const carouselParams = new URLSearchParams({
    media_type: 'CAROUSEL',
    children: itemContainerIds.join(','),
    caption: caption || '',
    access_token: accessToken
  });

  const carouselRes = await fetchWithTimeout(carouselUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: carouselParams.toString()
  }, 30000);
  const carouselData = await safeJson(carouselRes);

  if (!carouselRes.ok || carouselData.error || !carouselData.id) {
    throw new Error(`Carousel paketi oluşturulamadı: ${carouselData.error?.message || `HTTP ${carouselRes.status}`}`);
  }

  const creationId = carouselData.id;

  // ADIM 4: Ana Carousel konteynerinin Meta tarafında FINISHED durumuna gelmesini bekle
  if (onProgress) {
    onProgress('Meta carousel paketi hazırlanıyor...');
  }
  await waitForContainerReady(creationId, accessToken, onProgress, 'Carousel paketi');

  // ADIM 5: Anında Yayınla (Publish Immediate)
  if (onProgress) {
    onProgress('Instagram akışında yayınlanıyor...');
  }

  const publishUrl = `https://graph.facebook.com/${META_API_VERSION}/${safeAccountId}/media_publish`;
  const publishParams = new URLSearchParams({
    creation_id: creationId,
    access_token: accessToken
  });

  const publishRes = await fetchWithTimeout(publishUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: publishParams.toString()
  }, 30000);
  const publishData = await safeJson(publishRes);

  if (!publishRes.ok || publishData.error || !publishData.id) {
    throw new Error(`Gönderi yayınlanamadı: ${publishData.error?.message || `HTTP ${publishRes.status}`}`);
  }

  if (onProgress) {
    onProgress('Instagram profilinizde başarıyla yayınlandı!');
  }

  return {
    success: true,
    scheduled: false,
    publishedPostId: publishData.id,
    publishedAt: new Date().toISOString()
  };
}
