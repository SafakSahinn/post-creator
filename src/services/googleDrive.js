/**
 * Google Drive REST API Entegrasyonu (drive.file scope)
 * Post Creator - Arşiv ve Slayt Görselleri Bulut Depolama
 * 
 * Yerleşim:
 * Drive'ım / Post Creator / posts / <post_id>.json
 * Drive'ım / Post Creator / images / <image_id>.png
 */

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DEFAULT_DRIVE_TIMEOUT_MS = 25000;
const UPLOAD_DRIVE_TIMEOUT_MS = 90000;
const MULTIPART_MAX_BYTES = Math.floor(4.5 * 1024 * 1024); // Drive multipart sınırı 5 MB; üstü resumable ile yüklenir

const TOKEN_KEY = 'lore_gdrive_token';
const CLIENT_ID_KEY = 'lore_gdrive_client_id';
const USER_KEY = 'lore_gdrive_user';

export function getStoredDriveToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredDriveToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token.trim());
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

export function getStoredGoogleUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredGoogleUser(user) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export async function fetchAndStoreUserProfile(token) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    });
    if (!res.ok) return null;
    const user = await res.json();
    setStoredGoogleUser(user);
    return user;
  } catch (err) {
    console.warn('Google kullanıcı profili alınamadı:', err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function logoutGoogleDrive() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lore_drive_auth_change'));
  }
}

export function getStoredClientId() {
  return localStorage.getItem(CLIENT_ID_KEY) || import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
}

export function setStoredClientId(clientId) {
  if (clientId) {
    localStorage.setItem(CLIENT_ID_KEY, clientId.trim());
  } else {
    localStorage.removeItem(CLIENT_ID_KEY);
  }
}

async function request(url, init = {}, token, timeoutMs = DEFAULT_DRIVE_TIMEOUT_MS) {
  const activeToken = token || getStoredDriveToken();
  if (!activeToken) {
    throw new Error('Google Drive erişim belirteci (token) bulunamadı. Lütfen "Google ile Oturum Aç" butonuna tıklayın.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        ...(init.headers || {}),
        Authorization: `Bearer ${activeToken}`,
      },
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Google Drive isteği zaman aşımına uğradı. Lütfen bağlantınızı kontrol edip tekrar deneyin.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401) {
    setStoredDriveToken('');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('lore_drive_auth_change'));
    }
    throw new Error('Google Drive oturum süresi dolmuş (401). Lütfen tekrar "Google ile Oturum Aç" butonuna tıklayarak yenileyin.');
  }

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    const msg = errorBody?.error?.message || `HTTP ${res.status}: ${res.statusText}`;
    throw new Error(`Google Drive Hatası: ${msg}`);
  }

  return res;
}

function multipartBody(meta, content, contentType) {
  const boundary = `pc_${Math.random().toString(36).slice(2)}`;
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`,
    `--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`,
    content,
    `\r\n--${boundary}--`,
  ]);
  return {
    body,
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
  };
}

const encodeQ = (s) => encodeURIComponent(s);
const escapeDriveQuery = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");

async function findFolder(name, parent = 'root', token) {
  let q = `mimeType='${FOLDER_MIME}' and trashed=false and name='${escapeDriveQuery(name)}'`;
  if (parent && parent !== 'root') {
    q += ` and '${escapeDriveQuery(parent)}' in parents`;
  } else if (parent === 'root') {
    q += ` and 'root' in parents`;
  }
  const res = await request(`${API}/files?q=${encodeQ(q)}&fields=files(id,name)&spaces=drive`, {}, token);
  const data = await res.json();
  return data.files?.[0]?.id || null;
}

async function createFolder(name, parent = 'root', token) {
  const body = {
    name,
    mimeType: FOLDER_MIME,
    appProperties: { app: 'post-creator' },
  };
  // In Google Drive v3, passing parents: ['root'] returns 404 "File not found: root".
  // To create in the root folder, parents MUST be omitted.
  if (parent && parent !== 'root') {
    body.parents = [parent];
  }

  const res = await request(`${API}/files?fields=id,name`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, token);
  const data = await res.json();
  return data.id;
}

/**
 * Drive'da "Post Creator", "posts" ve "images" klasörlerini bulur veya oluşturur
 */
export async function ensureLoreFolders(token) {
  const root = (await findFolder('Post Creator', 'root', token)) || (await createFolder('Post Creator', 'root', token));
  const posts = (await findFolder('posts', root, token)) || (await createFolder('posts', root, token));
  const images = (await findFolder('images', root, token)) || (await createFolder('images', root, token));
  return { root, posts, images };
}

/**
 * DataURL veya Blob formatındaki görseli Drive'a yükler
 */
export async function uploadImageToDrive(filename, dataUrl, folderId, token) {
  let blob;
  let mimeType = 'image/png';

  if (dataUrl.startsWith('data:')) {
    const base64Marker = ';base64,';
    const markerIdx = dataUrl.indexOf(base64Marker);
    if (markerIdx === -1) {
      throw new Error('Desteklenmeyen DataURL biçimi (Base64 bekleniyor).');
    }
    mimeType = dataUrl.slice(5, markerIdx) || 'image/png';
    const binary = atob(dataUrl.slice(markerIdx + base64Marker.length));
    const array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      array[i] = binary.charCodeAt(i);
    }
    blob = new Blob([array], { type: mimeType });
  } else {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    let fetched;
    try {
      fetched = await fetch(dataUrl, { signal: controller.signal });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Görsel indirme zaman aşımına uğradı.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
    if (!fetched.ok) {
      throw new Error(`Görsel indirilemedi (HTTP ${fetched.status}).`);
    }
    blob = await fetched.blob();
    mimeType = blob.type || 'image/png';
  }

  const isVideo = mimeType.startsWith('video/');
  const meta = {
    name: filename,
    parents: [folderId],
    appProperties: { app: 'post-creator', type: isVideo ? 'carousel-video' : 'carousel-slide' }
  };

  // 5 MB üstü medya (özellikle video ve yüksek çözünürlüklü PNG) için Drive Resumable Upload kullan
  if (blob.size > MULTIPART_MAX_BYTES) {
    const initRes = await request(
      `${UPLOAD}/files?uploadType=resumable&fields=id,name,webViewLink,thumbnailLink`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': mimeType,
          'X-Upload-Content-Length': String(blob.size)
        },
        body: JSON.stringify(meta)
      },
      token,
      DEFAULT_DRIVE_TIMEOUT_MS
    );
    const uploadUrl = initRes.headers.get('Location');
    if (!uploadUrl) {
      throw new Error('Google Drive resumable yükleme adresi (Location) alınamadı.');
    }

    const putController = new AbortController();
    const putTimer = setTimeout(() => putController.abort(), UPLOAD_DRIVE_TIMEOUT_MS);
    let putRes;
    try {
      putRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': mimeType },
        body: blob,
        signal: putController.signal
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Büyük medya yüklemesi zaman aşımına uğradı.');
      }
      throw err;
    } finally {
      clearTimeout(putTimer);
    }

    if (!putRes.ok) {
      const errBody = await putRes.json().catch(() => ({}));
      throw new Error(`Google Drive Yükleme Hatası: ${errBody?.error?.message || `HTTP ${putRes.status}`}`);
    }
    return putRes.json();
  }

  const { body, headers } = multipartBody(meta, blob, mimeType);
  const res = await request(`${UPLOAD}/files?uploadType=multipart&fields=id,name,webViewLink,thumbnailLink`, {
    method: 'POST',
    headers,
    body
  }, token, UPLOAD_DRIVE_TIMEOUT_MS);

  return res.json();
}

/**
 * Gönderiyi ve slayt görsellerini Google Drive'a tam yedekler
 */
export async function backupPostToDrive(post, gallery = [], slideSettings = {}, token) {
  const folders = await ensureLoreFolders(token);
  
  // 1. Slaytlardaki tüm görselleri ve videoları yükle (2-10 slayt desteği)
  const settingKeys = Object.keys(slideSettings || {}).map(Number).filter((n) => !Number.isNaN(n));
  const totalSlides = Math.max(
    Number(post?.slideCount) || 0,
    settingKeys.length ? Math.max(...settingKeys) + 1 : 0,
    Array.isArray(post?.thumbnails) ? post.thumbnails.length : 0,
    4
  );

  const uploadedImages = [];
  let attemptedSlides = 0;
  let failedSlides = 0;
  let lastSlideError = '';
  for (let slideIdx = 0; slideIdx < totalSlides; slideIdx++) {
    const imgId = slideSettings?.[slideIdx]?.imageId;
    const galleryItem = gallery?.find((g) => g.id === imgId);
    let dataUrl = galleryItem?.dataUrl;

    // Fallback: Post içerisindeki thumbnail veya doğrudan gallery sırası
    if (!dataUrl && post?.thumbnails?.[slideIdx]) {
      dataUrl = post.thumbnails[slideIdx];
    }
    if (!dataUrl && gallery?.[slideIdx]?.dataUrl) {
      dataUrl = gallery[slideIdx].dataUrl;
    }

    if (dataUrl) {
      attemptedSlides++;
      const isVid = dataUrl.startsWith('data:video') || galleryItem?.type === 'video';
      const mimeExt = isVid
        ? (dataUrl.includes('webm') ? 'webm' : 'mp4')
        : (dataUrl.includes('image/jpeg') ? 'jpg' : dataUrl.includes('image/webp') ? 'webp' : 'png');
      const cleanTitle = (post.title || 'Slide').replace(/[^a-zA-Z0-9\u00C0-\u017F]/g, '_').slice(0, 30);
      const filename = `Slide_${slideIdx + 1}_${cleanTitle}.${mimeExt}`;
      try {
        const uploaded = await uploadImageToDrive(filename, dataUrl, folders.images, token);
        uploadedImages.push({
          slideIndex: slideIdx,
          driveId: uploaded.id,
          name: uploaded.name,
          webViewLink: uploaded.webViewLink,
          isVideo: isVid
        });
      } catch (err) {
        failedSlides++;
        lastSlideError = err?.message || String(err);
        console.warn(`Slayt ${slideIdx + 1} Drive'a yüklenemedi:`, err);
      }
    }
  }

  if (attemptedSlides > 0 && uploadedImages.length === 0) {
    throw new Error(`Slayt görselleri/videoları Google Drive'a yüklenemedi: ${lastSlideError || 'Bilinmeyen hata'}`);
  }

  // 2. Post JSON metadatası oluştur (dev Base64 savedGallery/thumbnails hariç tut ki 5 MB multipart sınırı aşılmasın)
  const { savedGallery: _g, thumbnails: _t, ...postMeta } = post || {};
  const postBackupData = {
    ...postMeta,
    savedToDriveAt: new Date().toISOString(),
    slideSettings,
    driveImages: uploadedImages,
    failedSlidesCount: failedSlides
  };

  const cleanPostTitle = (post.title || post.id || 'post').replace(/[^a-zA-Z0-9\u00C0-\u017F]/g, '_').slice(0, 40);
  const postFilename = `${cleanPostTitle}_${Date.now()}.json`;
  const meta = {
    name: postFilename,
    parents: [folders.posts],
    mimeType: 'application/json',
    appProperties: { app: 'post-creator', type: 'post' }
  };

  const { body, headers } = multipartBody(meta, JSON.stringify(postBackupData, null, 2), 'application/json');
  const res = await request(`${UPLOAD}/files?uploadType=multipart&fields=id,name,webViewLink`, {
    method: 'POST',
    headers,
    body
  }, token, UPLOAD_DRIVE_TIMEOUT_MS);

  const savedMeta = await res.json();
  return {
    fileId: savedMeta.id,
    webViewLink: savedMeta.webViewLink,
    postData: postBackupData,
    folders,
    uploadedImagesCount: uploadedImages.length,
    failedSlidesCount: failedSlides
  };
}

/**
 * Google Drive depolama kotasını sorgular
 */
export async function getDriveStorageQuota(token) {
  const res = await request(`${API}/about?fields=storageQuota,user`, {}, token);
  const data = await res.json();
  const q = data.storageQuota || {};
  const limit = q.limit ? Number(q.limit) : null;
  const usage = Number(q.usage || 0);

  const formatGb = (bytes) => (bytes / (1024 * 1024 * 1024)).toFixed(2);

  return {
    user: data.user,
    limitBytes: limit,
    usageBytes: usage,
    limitGb: limit ? formatGb(limit) : 'Sınırsız',
    usageGb: formatGb(usage),
    percentUsed: limit ? Number(((usage / limit) * 100).toFixed(1)) : 0
  };
}

/**
 * Google Identity Services (GIS) ile tek tıkla OAuth Token isteme
 */
export function requestGoogleDriveAuth(clientId) {
  return new Promise((resolve, reject) => {
    const gsiSrc = 'https://accounts.google.com/gsi/client';
    let settled = false;
    const safeResolve = (v) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };
    const safeReject = (e) => {
      if (settled) return;
      settled = true;
      reject(e);
    };

    const loadScript = () => {
      const existing = document.querySelector(`script[src="${gsiSrc}"]`);
      if (existing) {
        // Önceden hata vermiş veya yüklenip oauth2 nesnesini kuramamış betiği temizleyip yeniden ekle
        if (existing.dataset.gsiState === 'error' || existing.dataset.gsiState === 'loaded') {
          existing.remove();
        } else {
          const timer = setTimeout(() => {
            safeReject(new Error('Google Identity Services yüklenirken zaman aşımına uğradı.'));
          }, 15000);
          existing.addEventListener('load', () => {
            clearTimeout(timer);
            initClient();
          }, { once: true });
          existing.addEventListener('error', () => {
            clearTimeout(timer);
            safeReject(new Error('Google Identity Services yüklenemedi.'));
          }, { once: true });
          return;
        }
      }

      const script = document.createElement('script');
      script.src = gsiSrc;
      script.async = true;
      script.defer = true;
      script.dataset.gsiState = 'loading';
      const timer = setTimeout(() => {
        script.dataset.gsiState = 'error';
        safeReject(new Error('Google Identity Services yüklenirken zaman aşımına uğradı.'));
      }, 15000);
      script.onload = () => {
        clearTimeout(timer);
        script.dataset.gsiState = 'loaded';
        initClient();
      };
      script.onerror = () => {
        clearTimeout(timer);
        script.dataset.gsiState = 'error';
        safeReject(new Error('Google Identity Services yüklenemedi.'));
      };
      document.body.appendChild(script);
    };

    if (!window.google?.accounts?.oauth2) {
      loadScript();
    } else {
      initClient();
    }

    function initClient() {
      try {
        if (!window.google?.accounts?.oauth2) {
          safeReject(new Error('Google OAuth istemcisi başlatılamadı. Lütfen sayfayı yenileyip tekrar deneyin.'));
          return;
        }
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: `openid email profile ${DRIVE_SCOPE}`,
          error_callback: (err) => {
            const msg = err?.type === 'popup_closed'
              ? 'Google oturum açma penceresi kapatıldı.'
              : err?.type === 'popup_failed_to_open'
                ? 'Google oturum açma penceresi tarayıcı tarafından engellendi (popup engelleyiciyi kontrol edin).'
                : (err?.message || 'Google oturum açma iptal edildi.');
            safeReject(new Error(msg));
          },
          callback: async (resp) => {
            if (resp.error) {
              safeReject(new Error(resp.error_description || resp.error));
            } else if (resp.access_token) {
              setStoredDriveToken(resp.access_token);
              const user = await fetchAndStoreUserProfile(resp.access_token);
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('lore_drive_auth_change', { detail: { token: resp.access_token, user } }));
              }
              safeResolve({ token: resp.access_token, user });
            } else {
              safeReject(new Error('Google erişim belirteci alınamadı.'));
            }
          },
        });
        client.requestAccessToken({ prompt: 'consent' });
      } catch (err) {
        safeReject(err);
      }
    }
  });
}
