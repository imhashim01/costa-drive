import { findImage, openImageStream, saveImage } from '../services/mediaService.js';
import { badRequest, notFound } from '../utils/errors.js';

export async function upload(req, res) {
  if (!req.file) throw badRequest('Selecciona una imagen.');
  const media = await saveImage(req.file, req.admin._id);
  res.status(201).json({ media });
}

export async function serve(req, res, next) {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) throw notFound();
  const file = await findImage(req.params.id);
  if (!file) throw notFound();
  res.setHeader('Content-Type', file.metadata?.contentType || 'application/octet-stream');
  res.setHeader('Content-Length', file.length);
  // Media ids never change content, so the CDN can keep them for a year: each image is read
  // from MongoDB once per CDN region instead of once per visitor.
  res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  openImageStream(req.params.id).on('error', next).pipe(res);
}
