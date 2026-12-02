import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import authRoutes from './routes/authRoutes';
import groupRoutes from './routes/groupRoutes';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);
app.get('/api/health', (_req, res) => res.json({ ok: true }));

mongoose.connect(process.env.MONGO_URI as string)
  .then(() => app.listen(process.env.PORT, () => console.log('Server running')))
  .catch(console.error);