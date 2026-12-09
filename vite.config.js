import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const MAX_UPLOAD_BODY_BYTES = 20 * 1024 * 1024; // 20 MB (Base64)
const UPSTREAM_TIMEOUT_MS = 25000;

function sendJson(res, statusCode, payload) {
  if (res.writableEnded) return;
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function fetchWithTimeout(url, options, timeoutMs = UPSTREAM_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function slideUploadPlugin() {
  return {
    name: 'slide-upload-plugin',
    configureServer(server) {
      server.middlewares.use('/api/upload-slide', (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method not allowed' });
          return;
        }

        const chunks = [];
        let totalBytes = 0;
        let aborted = false;

        req.on('error', (err) => {
          aborted = true;
          console.error('Slide upload request stream error:', err);
          sendJson(res, 400, { error: 'İstek gövdesi okunamadı.' });
        });

        req.on('data', (chunk) => {
          if (aborted) return;
          totalBytes += chunk.length;
          if (totalBytes > MAX_UPLOAD_BODY_BYTES) {
            aborted = true;
            sendJson(res, 413, { error: 'Görsel verisi çok büyük (maksimum 20 MB).' });
            req.resume();
            return;
          }
          chunks.push(chunk);
        });

        req.on('end', async () => {
          if (aborted) return;
          try {
            const body = Buffer.concat(chunks).toString('utf8');
            let parsed = {};
            try {
              parsed = JSON.parse(body || '{}');
            } catch {
              sendJson(res, 400, { error: 'Geçersiz JSON istek gövdesi.' });
              return;
            }

            const dataUrl = parsed.dataUrl || parsed.image || '';
            const mimeMatch = typeof dataUrl === 'string'
              ? dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,/i)
              : null;
            if (!mimeMatch) {
              sendJson(res, 400, { error: 'Geçerli bir Base64 görsel (data:image/...) gönderilmedi.' });
              return;
            }

            const mimeType = mimeMatch[1].toLowerCase();
            const extMap = {
              'image/jpeg': 'jpg',
              'image/jpg': 'jpg',
              'image/png': 'png',
              'image/webp': 'webp',
              'image/gif': 'gif'
            };
            const ext = extMap[mimeType] || 'jpg';
            const cleanBase64 = dataUrl.slice(mimeMatch[0].length);
            const buffer = Buffer.from(cleanBase64, 'base64');
            if (!buffer.length) {
              sendJson(res, 400, { error: 'Boş görsel verisi.' });
              return;
            }

            const errors = [];

            // 1. Catbox.moe üzerinden doğrudan genel bağlantı oluştur (timeout + ayrı try/catch)
            try {
              const fd = new FormData();
              fd.append('reqtype', 'fileupload');
              fd.append(
                'fileToUpload',
                new Blob([buffer], { type: mimeType }),
                `slide_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.${ext}`
              );

              const catboxRes = await fetchWithTimeout('https://catbox.moe/user/api.php', {
                method: 'POST',
                body: fd
              });

              if (catboxRes.ok) {
                const fileUrl = (await catboxRes.text()).trim();
                if (fileUrl && /^https?:\/\//i.test(fileUrl)) {
                  sendJson(res, 200, { success: true, url: fileUrl });
                  return;
                }
                errors.push('Catbox geçersiz yanıt döndürdü');
              } else {
                errors.push(`Catbox HTTP ${catboxRes.status}`);
              }
            } catch (catboxErr) {
              const msg = catboxErr?.name === 'AbortError' ? 'Catbox zaman aşımı' : (catboxErr?.message || String(catboxErr));
              errors.push(msg);
              console.warn('Catbox yüklemesi başarısız, Uguu.se deneniyor:', msg);
            }

            // 2. Yedek: Uguu.se
            try {
              const uguuFd = new FormData();
              uguuFd.append('files[]', new Blob([buffer], { type: mimeType }), `slide_${Date.now()}.${ext}`);
              const uguuRes = await fetchWithTimeout('https://uguu.se/upload', {
                method: 'POST',
                body: uguuFd
              });

              if (uguuRes.ok) {
                const json = await uguuRes.json().catch(() => ({}));
                const fileUrl = json?.files?.[0]?.url;
                if (fileUrl && /^https?:\/\//i.test(fileUrl)) {
                  sendJson(res, 200, { success: true, url: fileUrl });
                  return;
                }
                errors.push('Uguu.se geçersiz yanıt döndürdü');
              } else {
                errors.push(`Uguu.se HTTP ${uguuRes.status}`);
              }
            } catch (uguuErr) {
              const msg = uguuErr?.name === 'AbortError' ? 'Uguu.se zaman aşımı' : (uguuErr?.message || String(uguuErr));
              errors.push(msg);
              console.warn('Uguu.se yüklemesi başarısız:', msg);
            }

            sendJson(res, 502, {
              error: `Görsel genel sunuculara yüklenemedi (${errors.join('; ') || 'bilinmeyen hata'}).`
            });
          } catch (err) {
            console.error('Slide upload error:', err);
            sendJson(res, 500, { error: err?.message || 'Internal error' });
          }
        });
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    tailwindcss(),
    react(),
    slideUploadPlugin(),
  ],
})
