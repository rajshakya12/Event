import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Organization } from '../models/index.js';
await connectDB();
await Organization.updateOne({ email: 'demo@example.com' }, { name: 'Demo Organization', phone: '9999999999', password: await bcrypt.hash('Demo@12345', 12) }, { upsert: true });
console.log('Seeded demo@example.com / Demo@12345');
await mongoose.disconnect();
