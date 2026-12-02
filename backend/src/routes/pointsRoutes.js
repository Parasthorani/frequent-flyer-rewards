import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { isSeatClass, positiveInt } from '../lib/validate.js';

const router = Router();

// Credits a member for one sector and cabin.
// Updates FrequentFlyer.TotalPoints and inserts one Earned row in PointTransaction.
router.post('/earn', async (req, res) => {
  const flyerId = positiveInt(req.body?.flyerId);
  const sectorId = positiveInt(req.body?.sectorId);
  const seatClass = req.body?.seatClass;

  if (!flyerId || !sectorId || !isSeatClass(seatClass)) {
    return res.status(400).json({
      success: false,
      error:
        'flyerId and sectorId must be positive integers, and seatClass must be Economy, Business, or First.',
    });
  }

  try {
    const sector = await prisma.sector.findUnique({
      where: { SectorID: sectorId },
    });

    if (!sector) {
      return res.status(404).json({ success: false, error: 'Sector route leg not found.' });
    }

    const basePoints =
      seatClass === 'Economy'
        ? sector.EconomyPoints
        : seatClass === 'Business'
          ? sector.BusinessPoints
          : sector.FirstClassPoints;

    const result = await prisma.$transaction(async (tx) => {
      const updatedFlyer = await tx.frequentFlyer.update({
        where: { FlyerID: flyerId },
        data: { TotalPoints: { increment: basePoints } },
      });

      await tx.pointTransaction.create({
        data: {
          FlyerID: flyerId,
          TransactionDate: new Date(),
          Points: basePoints,
          TransactionType: 'Earned',
          Description: `Earned points on Sector ID ${sectorId} (${seatClass} Class)`,
        },
      });

      return updatedFlyer;
    });

    res.status(200).json({
      success: true,
      message: `Successfully credited ${basePoints} points to account!`,
      currentBalance: result.TotalPoints.toString(),
    });
  } catch (error) {
    console.error(error);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Frequent flyer not found.' });
    }
    const detail = process.env.NODE_ENV === 'production' ? '' : error.message || '';
    res.status(500).json({
      success: false,
      error: detail ? `The points could not be saved. ${detail}` : 'The points could not be saved.',
    });
  }
});

export default router;
