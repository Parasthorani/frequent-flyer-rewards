import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import flyerRoutes from './routes/flyerRoutes.js';
import pointsRoutes from './routes/pointsRoutes.js';

// Prisma aggregate queries can return BigInt, which JSON.stringify cannot send.
BigInt.prototype.toJSON = function () {
  return Number(this);
};

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'frequent-flyer-api' });
});

app.use('/api', flyerRoutes);
app.use('/api/points', pointsRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  const message =
    process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message;
  res.status(500).json({
    error: 'Internal server error',
    message,
  });
});

app.listen(PORT, () => {
  console.log(`Frequent Flyer API running on http://localhost:${PORT}`);
});
