/**
 * Shrinks a photo in the browser before it is uploaded: max 1600 px, WebP (JPEG where the browser
 * cannot encode WebP). A 6 MB phone photo becomes ~200–400 KB, so uploads stay under Vercel's
 * 4.5 MB request limit and every visitor later downloads far less. The server does no image work.
 */
export async function shrinkImage(file, { max = 1600, quality = 0.82 } = {}) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file; // unknown/corrupt image: let the server's own checks decide
  }
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  // Already small: keep the original file as it is.
  if (scale === 1 && file.size <= 500 * 1024) {
    bitmap.close?.();
    return file;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const toBlob = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await toBlob('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg');
  if (!blob || blob.size >= file.size) return file;
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  return new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'imagen'}.${ext}`, { type: blob.type });
}
