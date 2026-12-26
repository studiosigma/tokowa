export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
}

export function sanitizeStorageFileName(fileName: string, extOverride?: string): string {
  const baseName = fileName.replace(/\.[^/.]+$/, '');
  const cleanBase = baseName
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'image';
  const ext = (extOverride || fileName.split('.').pop() || 'webp').toLowerCase();
  return `${Date.now()}-${cleanBase}.${ext}`;
}

export async function compressImageFile(
  file: File,
  options: CompressOptions = {}
): Promise<{ blob: Blob; extension: string }> {
  const { maxDimension = 1000, quality = 0.82 } = options;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    return { blob: file, extension: ext };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        resolve({ blob: file, extension: ext });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (webpBlob) => {
          if (webpBlob && webpBlob.size > 0 && webpBlob.size < file.size) {
            resolve({ blob: webpBlob, extension: 'webp' });
            return;
          }

          canvas.toBlob(
            (jpegBlob) => {
              if (jpegBlob && jpegBlob.size > 0 && jpegBlob.size < file.size) {
                resolve({ blob: jpegBlob, extension: 'jpg' });
                return;
              }
              const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
              resolve({ blob: file, extension: ext });
            },
            'image/jpeg',
            quality
          );
        },
        'image/webp',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      resolve({ blob: file, extension: ext });
    };

    img.src = objectUrl;
  });
}
