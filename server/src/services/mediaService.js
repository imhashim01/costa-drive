import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { badRequest } from '../utils/errors.js';

// Images are stored in MongoDB GridFS so they persist on hosts with ephemeral disks (Render, Railway).
const BUCKET = 'media';
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET });

const SIGNATURES = [
  { type: 'image/jpeg', ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: 'image/png', ext: 'png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { type: 'image/webp', ext: 'webp', test: (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP' },
];

/** Checks the real file content (magic bytes), not just the client-declared MIME type or extension. */
export function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  return SIGNATURES.find((s) => s.test(buffer)) || null;
}

export async function saveImage(file, adminId) {
  const kind = detectImageType(file?.buffer);
  if (!kind) throw badRequest('Solo se permiten imágenes JPG, PNG o WebP.');
  const id = new mongoose.Types.ObjectId();
  await new Promise((resolve, reject) => {
    Readable.from(file.buffer)
      .pipe(bucket().openUploadStreamWithId(id, `${randomUUID()}.${kind.ext}`, { metadata: { contentType: kind.type, uploadedBy: adminId } }))
      .on('finish', resolve)
      .on('error', reject);
  });
  return { id: id.toString(), url: `/api/media/${id}`, contentType: kind.type, size: file.buffer.length };
}

export async function findImage(id) {
  const [file] = await bucket().find({ _id: new mongoose.Types.ObjectId(id) }).limit(1).toArray();
  return file || null;
}

export const openImageStream = (id) => bucket().openDownloadStream(new mongoose.Types.ObjectId(id));
export const deleteImage = (id) => bucket().delete(new mongoose.Types.ObjectId(id));
