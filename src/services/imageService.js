/**
 * Görsel İndirme ve URL Servisi
 * Pinterest, Google Görseller veya web'den yapıştırılan görsel bağlantılarını
 * indirip kalıcı Base64 dataURL formatına dönüştürür.
 */

export async function convertUrlToDataUrl(url) {
  if (!url || typeof url !== 'string') throw new Error('Geçersiz görsel bağlantısı.');
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:video/')) return trimmed;
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Lütfen geçerli bir http/https görsel bağlantısı girin.');
  }

  // 1. Doğrudan fetch denemesi (yalnız gerçek image/video MIME dönen yanıtlar kabul edilir)
  try {
    const res = await fetch(trimmed, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type && (blob.type.startsWith('image/') || blob.type.startsWith('video/'))) {
        return await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => (reader.result ? resolve(reader.result) : reject(new Error('Dosya okunamadı.')));
          reader.onerror = () => reject(new Error('Görsel okunurken hata oluştu.'));
          reader.readAsDataURL(blob);
        });
      }
    }
  } catch {
    // CORS engeli durumunda Image denemesine geç
  }

  // 2. Tarayıcı Image nesnesi + HTML5 Canvas denemesi (CORS destekliyse Base64'e çevir)
  try {
    const canvasData = await new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 800;
          canvas.height = img.naturalHeight || 1000;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/jpeg', 0.95));
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => reject(new Error('Görsel yüklenemedi.'));
      img.src = trimmed;
    });
    return canvasData;
  } catch {
    // Canvas güvenlik kısıtlaması olabilir: en azından geçerli bir <img> olarak yüklenebildiğini doğrula
  }

  // 3. CORS olmadan doğrudan <img> yüklenebiliyorsa URL'yi doğrula ve döndür; bozuk/HTML sayfa linklerini reddet
  await new Promise((resolve, reject) => {
    const probe = new Image();
    probe.onload = () => resolve(true);
    probe.onerror = () => reject(new Error('Bu bağlantı geçerli bir görsel dosyası değil. Görsele sağ tıklayıp "Resmi Kopyala" → Ctrl+V yapabilirsiniz.'));
    probe.src = trimmed;
  });

  return trimmed;
}
