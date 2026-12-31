export interface CompressedScreenshot {
  dataUrl: string;
  mime: 'image/jpeg';
  fileName: string;
  approxKb: number;
}

const ALLOWED_EXTENSIONS = /\.(jpe?g|png)$/i;
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_DATA_URL_LENGTH = 380000; // safely below 450,000 rule limit & Firestore 1 MB doc cap

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image. Please upload a valid JPG or PNG screenshot.'));
    };
    img.src = objectUrl;
  });
}

function sanitizeFileName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^\w.\- ()]/g, '_')
    .slice(0, 120);
  return cleaned || 'result_screenshot.jpg';
}

export async function compressResultScreenshot(file: File): Promise<CompressedScreenshot> {
  const typeLower = (file.type || '').toLowerCase();
  const hasValidMime = ALLOWED_MIMES.has(typeLower);
  const hasValidExt = ALLOWED_EXTENSIONS.test(file.name || '');

  if (!hasValidMime && !hasValidExt) {
    throw new Error('Only JPG, JPEG, and PNG screenshots are allowed.');
  }
  if (file.size === 0) {
    throw new Error('Selected file is empty. Please choose another screenshot.');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Image is too large (max 10 MB). Please select a smaller screenshot.');
  }

  const img = await loadImageFromFile(file);
  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;

  if (!originalWidth || !originalHeight) {
    throw new Error('Invalid image dimensions. Please choose a valid screenshot.');
  }

  const attempts = [
    { maxDim: 1024, quality: 0.72 },
    { maxDim: 920, quality: 0.62 },
    { maxDim: 800, quality: 0.54 },
    { maxDim: 680, quality: 0.46 },
  ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser image processor unavailable. Please try another browser.');
  }

  let bestDataUrl = '';
  for (const { maxDim, quality } of attempts) {
    const scale = Math.min(1, maxDim / Math.max(originalWidth, originalHeight));
    const targetWidth = Math.max(1, Math.round(originalWidth * scale));
    const targetHeight = Math.max(1, Math.round(originalHeight * scale));

    canvas.width = targetWidth;
    canvas.height = targetHeight;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const candidate = canvas.toDataURL('image/jpeg', quality);
    bestDataUrl = candidate;
    if (candidate.length <= MAX_DATA_URL_LENGTH) {
      break;
    }
  }

  if (
    !bestDataUrl ||
    bestDataUrl.length > 440000 ||
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(bestDataUrl)
  ) {
    throw new Error('Screenshot could not be compressed enough for upload. Try cropping or taking a clearer smaller screenshot.');
  }

  const base64Bytes = Math.round(((bestDataUrl.split(',')[1]?.length ?? 0) * 3) / 4);
  return {
    dataUrl: bestDataUrl,
    mime: 'image/jpeg',
    fileName: sanitizeFileName(file.name),
    approxKb: Math.max(1, Math.round(base64Bytes / 1024)),
  };
}
