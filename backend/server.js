import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import router from './routes/index.js';
import { connectDB } from './config/db.js';
import { errorHandler } from './middleware/index.js';

if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw new Error('Set JWT_SECRET and MONGO_URI in .env');
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }), express.json({ limit: '200kb' }));
app.use('/uploads', express.static('uploads'));
app.use('/api', router);
app.use(errorHandler);
await connectDB();
app.listen(process.env.PORT || 5000, () => console.log('API running'));
