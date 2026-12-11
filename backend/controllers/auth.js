import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Organization } from '../models/index.js';
import { fail, ok } from '../middleware/index.js';

const token = (org) => jwt.sign({ id: org._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

export async function register(req, res) {
  const { name, email, phone, password, description } = req.body || {};
  if (String(password || '').length < 8) fail(400, 'Password needs at least 8 characters');
  if (!/^\+?\d{7,15}$/.test(phone || '')) fail(400, 'Enter a valid phone number');
  const org = await Organization.create({ name, email, phone, description,
    password: await bcrypt.hash(password, 12), logo: req.file ? `/uploads/${req.file.filename}` : '' });
  ok(res, { token: token(org) }, 201);
}
export async function login(req, res) {
  const org = await Organization.findOne({ email: String(req.body?.email || '').toLowerCase() }).select('+password');
  if (!org || !(await bcrypt.compare(String(req.body.password || ''), org.password))) fail(401, 'Wrong email or password');
  ok(res, { token: token(org) });
}
export const me = async (req, res) => ok(res, await Organization.findById(req.orgId));
