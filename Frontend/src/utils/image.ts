const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.88;

function scaleDimensions(width: number, height: number): { width: number; height: number } {
  if (width <= MAX_DIMENSION && height <= MAX_DIMENSION) {
    return { width, height };
  }
  if (width >= height) {
    return {
      width: MAX_DIMENSION,
      height: Math.max(1, Math.round((height * MAX_DIMENSION) / width)),
    };
  }
  return {
    width: Math.max(1, Math.round((width * MAX_DIMENSION) / height)),
    height: MAX_DIMENSION,
  };
}

function canvasToJpegBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Could not convert photo to JPEG.'));
        }
      },
      'image/jpeg',
      JPEG_QUALITY
    );
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load the selected photo.'));
    img.src = src;
  });
}

export async function convertSourceToJpeg(
  source: Blob | HTMLVideoElement | string
): Promise<{ blob: Blob; previewUrl: string }> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  let objectUrlToRevoke: string | null = null;
  try {
    if (source instanceof HTMLVideoElement) {
      const rawW = source.videoWidth || 640;
      const rawH = source.videoHeight || 640;
      const { width, height } = scaleDimensions(rawW, rawH);
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(source, 0, 0, width, height);
    } else {
      const imgSrc =
        typeof source === 'string'
          ? source
          : (objectUrlToRevoke = URL.createObjectURL(source));
      const img = await loadImageElement(imgSrc);
      const rawW = img.naturalWidth || img.width || 640;
      const rawH = img.naturalHeight || img.height || 640;
      const { width, height } = scaleDimensions(rawW, rawH);
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);
    }

    const blob = await canvasToJpegBlob(canvas);
    const previewUrl = URL.createObjectURL(blob);
    return { blob, previewUrl };
  } finally {
    if (objectUrlToRevoke) {
      URL.revokeObjectURL(objectUrlToRevoke);
    }
  }
}

export async function toSmallJpegDataUrl(
  source: Blob | string,
  maxSize = 600
): Promise<string> {
  const objectUrl = typeof source === 'string' ? null : URL.createObjectURL(source);
  const src = objectUrl ?? (source as string);
  try {
    const img = await loadImageElement(src);
    const rawW = img.naturalWidth || img.width || maxSize;
    const rawH = img.naturalHeight || img.height || maxSize;
    const scale = Math.min(1, maxSize / Math.max(rawW, rawH));
    const width = Math.max(1, Math.round(rawW * scale));
    const height = Math.max(1, Math.round(rawH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not create thumbnail canvas.');
    }
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
