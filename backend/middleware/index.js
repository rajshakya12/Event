import jwt from 'jsonwebtoken';
import multer from 'multer';
import crypto from 'crypto';
import { Event } from '../models/index.js';

export const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
export const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

export function auth(req, res, next) {
  try {
    req.orgId = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET).id;
    next();
  } catch { res.status(401).json({ success: false, message: 'Please log in again' }); }
}
// Ownership check: the organization always comes from the verified token.
export async function ownEvent(req, res, next) {
  req.event = await Event.findOne({ _id: req.params.id, organization: req.orgId });
  if (!req.event) fail(404, 'Event not found');
  next();
}
const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
export const upload = multer({
  storage: multer.diskStorage({ destination: 'uploads', filename: (req, file, cb) => cb(null, crypto.randomUUID() + types[file.mimetype]) }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => types[file.mimetype] ? cb(null, true) : cb(Object.assign(new Error('Only JPG, PNG or WEBP images'), { status: 400 })),
});
export function errorHandler(err, req, res, next) {
  let status = err.status || 500, message = err.message;
  if (['ValidationError', 'CastError'].includes(err.name) || err.name === 'MulterError') status = 400;
  if (err.code === 11000) { status = 409; message = 'This email or record already exists'; }
  if (status === 500) { console.error(err); message = 'Server error'; }
  res.status(status).json({ success: false, message });
}
