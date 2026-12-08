import { toPng } from 'html-to-image';

/**
 * Tarayıcıda Desteklenen En İyi Video MIME Türünü Bulur
 */
export function getSupportedVideoMimeType() {
  const candidates = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];

  if (typeof MediaRecorder === 'undefined') {
    return null;
  }

  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }

  return null;
}

/**
 * Slaytı 1080x1350 (Instagram Portre 4:5) MP4 / WebM Video Olarak Render Eder
 * 
 * @param {Object} options
 * @param {HTMLElement} options.slideElement - Render edilecek slayt DOM elemanı
 * @param {number} options.durationSeconds - Video süresi (saniye)
 * @param {Function} options.onProgress - İlerleme durumu (yüzde, mesaj)
 * @param {string} options.filename - İndirilecek dosya adı
 * @param {Object} [options.videoSettings] - Opsiyonel zoom/offsetX/offsetY/filter/brightness ayarları
 */
export async function exportSlideAsVideo({
  slideElement,
  durationSeconds = 6,
  onProgress,
  filename = 'post_video.mp4',
  videoSettings = null
}) {
  if (!slideElement) throw new Error('Slayt elemanı bulunamadı.');

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Tarayıcınız MediaRecorder video kaydını desteklemiyor.');
  }

  const mimeType = getSupportedVideoMimeType();
  const isMp4 = Boolean(mimeType && mimeType.includes('mp4'));
  const safeFilename = filename.replace(/\.(mp4|webm)$/i, '') + (isMp4 ? '.mp4' : '.webm');

  if (onProgress) onProgress(10, 'Katmanlar hazırlanıyor...');

  // 1. Slayt içerisindeki video elemanını bul (varsa)
  const videoEl = slideElement.querySelector('video');

  // 2. Metin, logo ve çerçeve katmanını (overlay) ŞEFFAF arka planla yakala (video altta görünsün)
  let overlayImg = null;
  const originalVideoVisibility = videoEl ? videoEl.style.visibility : '';
  const originalSlideBg = slideElement.style.backgroundColor;
  try {
    if (videoEl) {
      videoEl.style.visibility = 'hidden';
      // Video varken slayt kökünün opak arka planını şeffaf yap ki video üstüne siyah örtü basılmasın
      slideElement.style.backgroundColor = 'transparent';
    }

    const overlayDataUrl = await toPng(slideElement, {
      quality: 1.0,
      pixelRatio: 1080 / Math.max(1, slideElement.clientWidth || 380),
      backgroundColor: videoEl ? 'transparent' : '#0b0c10',
      filter: (node) => node.tagName !== 'VIDEO'
    });

    overlayImg = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = overlayDataUrl;
    });
  } catch (err) {
    console.warn('Overlay katmanı toPng ile alınamadı, doğrudan canvas render edilecek:', err);
  } finally {
    if (videoEl) {
      videoEl.style.visibility = originalVideoVisibility;
      slideElement.style.backgroundColor = originalSlideBg;
    }
  }

  // 3. 1080x1350 Yüksek Çözünürlüklü Canvas Oluştur
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d', { alpha: false });

  // Video filtresi ve konum/yakınlaştırma bilgileri
  const computedVideoFilter = videoEl ? window.getComputedStyle(videoEl).filter : 'none';
  const zoomScale = Math.max(0.5, (videoSettings?.zoom || 100) / 100);
  const scaleFactor = 1080 / Math.max(1, slideElement.clientWidth || 380);
  const offsetX = (videoSettings?.offsetX || 0) * scaleFactor;
  const offsetY = (videoSettings?.offsetY || 0) * scaleFactor;

  // 4. Video veya Statik Görsel Oynatımı Hazırlığı
  let videoDuration = durationSeconds;
  if (videoEl && videoEl.duration && !Number.isNaN(videoEl.duration) && Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
    videoDuration = Math.min(Math.max(videoEl.duration, 3), 12);
  }

  const totalFrames = Math.round(videoDuration * 30); // 30 FPS
  let currentFrame = 0;

  if (videoEl) {
    try {
      videoEl.currentTime = 0;
      await videoEl.play().catch(() => {});
    } catch {
      // Autoplay kısıtlaması olabilir
    }
  }

  // 5. MediaStream ve MediaRecorder Başlat
  const stream = canvas.captureStream(30);
  const recorderOptions = { videoBitsPerSecond: 10000000 };
  if (mimeType) recorderOptions.mimeType = mimeType;
  const recorder = new MediaRecorder(stream, recorderOptions);

  const recordedChunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      recordedChunks.push(e.data);
    }
  };

  const stopTracks = () => {
    try {
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      // ignore
    }
  };

  // 6. Kare Kare Render Döngüsü (30 FPS) — hata ve iptal güvenliğiyle tek Promise
  const fpsInterval = 1000 / 30;
  let lastTime = performance.now();
  let stopped = false;

  return new Promise((resolve, reject) => {
    recorder.onstop = () => {
      stopTracks();
      try {
        const blob = new Blob(recordedChunks, { type: mimeType || recorder.mimeType || 'video/webm' });
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = safeFilename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);
        resolve(true);
      } catch (err) {
        reject(err);
      }
    };

    recorder.onerror = (e) => {
      stopped = true;
      stopTracks();
      reject(e.error || new Error('Video kaydında hata oluştu.'));
    };

    recorder.start();

    function renderLoop(time) {
      if (stopped) return;

      if (currentFrame >= totalFrames) {
        stopped = true;
        if (onProgress) onProgress(95, 'Video dosyası paketleniyor...');
        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          } else {
            stopTracks();
            resolve(true);
          }
        } catch (err) {
          stopTracks();
          reject(err);
        }
        return;
      }

      const delta = time - lastTime;
      if (delta >= fpsInterval) {
        lastTime = time - (delta % fpsInterval);

        // A. Arka planı temizle
        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // B. Video çizimi (kullanıcı zoom/pan/filter ayarlarıyla)
        if (videoEl && videoEl.readyState >= 2) {
          try {
            const vWidth = videoEl.videoWidth || 1080;
            const vHeight = videoEl.videoHeight || 1350;
            const vAspect = vWidth / vHeight;
            const targetAspect = 1080 / 1350;

            let sWidth = vWidth;
            let sHeight = vHeight;
            let sx = 0;
            let sy = 0;

            if (vAspect > targetAspect) {
              sWidth = vHeight * targetAspect;
              sx = (vWidth - sWidth) / 2;
            } else {
              sHeight = vWidth / targetAspect;
              sy = (vHeight - sHeight) / 2;
            }

            ctx.save();
            if (computedVideoFilter && computedVideoFilter !== 'none') {
              ctx.filter = computedVideoFilter;
            }
            ctx.translate(canvas.width / 2 + offsetX, canvas.height / 2 + offsetY);
            ctx.scale(zoomScale, zoomScale);
            ctx.drawImage(videoEl, sx, sy, sWidth, sHeight, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
            ctx.restore();
          } catch {
            // Güvenlik veya video çizim hatası olursa pas geç
          }
        }

        // C. Overlay (Yazılar, başlıklar, etiketler ve filigran) çizimi
        if (overlayImg) {
          ctx.drawImage(overlayImg, 0, 0, 1080, 1350);
        }

        currentFrame++;
        const percent = Math.min(90, Math.round(15 + (currentFrame / totalFrames) * 75));
        if (onProgress && currentFrame % 10 === 0) {
          onProgress(percent, `Video render ediliyor (%${percent})...`);
        }
      }

      requestAnimationFrame(renderLoop);
    }

    requestAnimationFrame(renderLoop);
  });
}
