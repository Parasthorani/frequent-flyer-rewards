import { Router } from 'express';
import {
  getPointStatus,
  getRedeemableRewards,
  getEarnablePoints,
  redeemPointsForFlight,
  listFlyers,
  listSectors,
} from '../services/flyerService.js';
import { isSeatClass, positiveInt } from '../lib/validate.js';

const router = Router();

router.get('/flyers', async (req, res, next) => {
  try {
    const { search, limit } = req.query;
    const parsedLimit = positiveInt(limit);
    const take = parsedLimit ? Math.min(parsedLimit, 100) : 50;
    const flyers = await listFlyers(typeof search === 'string' ? search : '', take);
    res.json(flyers);
  } catch (err) {
    next(err);
  }
});

router.get('/flyers/:flyerId/point-status', async (req, res, next) => {
  try {
    const flyerId = positiveInt(req.params.flyerId);
    if (!flyerId) {
      return res.status(400).json({ error: 'flyerId must be a positive integer' });
    }
    const status = await getPointStatus(flyerId);
    if (!status) {
      return res.status(404).json({ error: 'Flyer not found' });
    }
    res.json(status);
  } catch (err) {
    next(err);
  }
});

router.get('/flyers/:flyerId/rewards', async (req, res, next) => {
  try {
    const flyerId = positiveInt(req.params.flyerId);
    if (!flyerId) {
      return res.status(400).json({ error: 'flyerId must be a positive integer' });
    }
    const rewards = await getRedeemableRewards(flyerId);
    res.json(rewards);
  } catch (err) {
    next(err);
  }
});

router.get('/flyers/:flyerId/earnable-points', async (req, res, next) => {
  try {
    const flyerId = positiveInt(req.params.flyerId);
    const flightId = positiveInt(req.query.flightId);
    const seatClass = req.query.seatClass || 'Economy';

    if (!flyerId) {
      return res.status(400).json({ error: 'flyerId must be a positive integer' });
    }
    if (!flightId) {
      return res.status(400).json({ error: 'flightId must be a positive integer' });
    }
    if (!isSeatClass(seatClass)) {
      return res.status(400).json({ error: 'seatClass must be Economy, Business, or First' });
    }

    const points = await getEarnablePoints(flyerId, flightId, seatClass);
    res.json(points);
  } catch (err) {
    next(err);
  }
});

router.post('/redeem', async (req, res, next) => {
  try {
    const flyerId = positiveInt(req.body?.flyerId);
    const sectorId = positiveInt(req.body?.sectorId);
    const seatClass = req.body?.seatClass;

    if (!flyerId || !sectorId || !isSeatClass(seatClass)) {
      return res.status(400).json({
        error:
          'flyerId and sectorId must be positive integers, and seatClass must be Economy, Business, or First',
      });
    }

    const result = await redeemPointsForFlight(flyerId, sectorId, seatClass);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/sectors', async (_req, res, next) => {
  try {
    const sectors = await listSectors();
    res.json(sectors);
  } catch (err) {
    next(err);
  }
});

export default router;
