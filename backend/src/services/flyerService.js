import prisma from '../lib/prisma.js';

/**
 * Query 1 — Point status for a specific flyer
 */
export async function getPointStatus(flyerId) {
  const rows = await prisma.$queryRaw`
    SELECT
      ff.FlyerID,
      ff.FullName,
      ff.TotalPoints AS PointsCurrentlyHeld,
      ISNULL((
        SELECT SUM(Points) FROM PointTransaction pt
        WHERE pt.FlyerID = ff.FlyerID
          AND pt.TransactionType IN ('Earned','Bonus')
          AND YEAR(pt.TransactionDate) = YEAR(GETDATE())
      ), 0) AS PointsEarnedThisYear,
      ISNULL((
        SELECT ABS(SUM(Points)) FROM PointTransaction pt
        WHERE pt.FlyerID = ff.FlyerID AND pt.TransactionType = 'Expired'
      ), 0) AS PointsAlreadyExpired,
      ISNULL((
        SELECT SUM(Points) FROM PointTransaction pt
        WHERE pt.FlyerID = ff.FlyerID
          AND pt.TransactionType IN ('Earned','Bonus')
          AND pt.ExpiryDate <= DATEADD(MONTH, 3, GETDATE())
          AND pt.ExpiryDate > GETDATE()
      ), 0) AS PointsExpiringNextQuarter,
      ff.PointExpiry AS AccountExpiryDate
    FROM FrequentFlyer ff
    WHERE ff.FlyerID = ${flyerId}
  `;

  return rows[0] ?? null;
}

/**
 * Query 2 — Redeemable rewards for a flyer
 */
export async function getRedeemableRewards(flyerId) {
  return prisma.$queryRaw`
    SELECT
      ff.FlyerID,
      ff.FullName,
      ff.TotalPoints AS AvailablePoints,
      s.SectorID,
      c_orig.CityName AS FromCity,
      c_dest.CityName AS ToCity,
      ffc.SeatClass,
      ffc.PointsRequired,
      (ff.TotalPoints - ffc.PointsRequired) AS PointsLeftAfterRedeem
    FROM FrequentFlyer ff
    CROSS JOIN FreeFlightCost ffc
    INNER JOIN Sector s ON ffc.SectorID = s.SectorID
    INNER JOIN City c_orig ON s.OriginCityID = c_orig.CityID
    INNER JOIN City c_dest ON s.DestinationCityID = c_dest.CityID
    WHERE ff.FlyerID = ${flyerId}
      AND ff.IsActive = 1
      AND ff.TotalPoints >= ffc.PointsRequired
    ORDER BY ffc.PointsRequired ASC
  `;
}

/**
 * Query 3 — Points earnable on a flight (self + family)
 */
export async function getEarnablePoints(flyerId, flightId, seatClass) {
  return prisma.$queryRaw`
    SELECT
      'Self' AS MemberType,
      ff.FullName AS Name,
      s.SectorID,
      c_o.CityName + ' -> ' + c_d.CityName AS Route,
      CASE ${seatClass}
        WHEN 'Economy' THEN s.EconomyPoints
        WHEN 'Business' THEN s.BusinessPoints
        ELSE s.FirstClassPoints
      END AS PointsToEarn
    FROM FrequentFlyer ff
    CROSS JOIN FlightSector fs
    JOIN Sector s ON fs.SectorID = s.SectorID
    JOIN City c_o ON s.OriginCityID = c_o.CityID
    JOIN City c_d ON s.DestinationCityID = c_d.CityID
    WHERE ff.FlyerID = ${flyerId} AND fs.FlightID = ${flightId}

    UNION ALL

    SELECT
      'Family (' + fm.Relationship + ')' AS MemberType,
      fm.MemberName AS Name,
      s.SectorID,
      c_o.CityName + ' -> ' + c_d.CityName AS Route,
      CAST(
        CASE ${seatClass}
          WHEN 'Economy' THEN s.EconomyPoints
          WHEN 'Business' THEN s.BusinessPoints
          ELSE s.FirstClassPoints
        END * fm.PointProportion AS INT
      ) AS PointsToEarn
    FROM FamilyMember fm
    JOIN FlightSector fs ON fs.FlightID = ${flightId}
    JOIN Sector s ON fs.SectorID = s.SectorID
    JOIN City c_o ON s.OriginCityID = c_o.CityID
    JOIN City c_d ON s.DestinationCityID = c_d.CityID
    WHERE fm.FlyerID = ${flyerId}
    ORDER BY MemberType DESC, SectorID
  `;
}

/**
 * Execute sp_RedeemPointsForFlight and return result with before/after balance
 */
export async function redeemPointsForFlight(flyerId, sectorId, seatClass) {
  const validClasses = ['Economy', 'Business', 'First'];
  if (!validClasses.includes(seatClass)) {
    return { success: false, message: 'Invalid seat class. Use Economy, Business, or First.' };
  }

  const flyer = await prisma.frequentFlyer.findUnique({
    where: { FlyerID: flyerId },
    select: { FlyerID: true, FullName: true, TotalPoints: true, IsActive: true },
  });

  if (!flyer) {
    return { success: false, message: 'Frequent Flyer not found.' };
  }
  if (!flyer.IsActive) {
    return { success: false, message: 'Account is inactive.' };
  }

  const cost = await prisma.freeFlightCost.findFirst({
    where: { SectorID: sectorId, SeatClass: seatClass },
  });

  if (!cost) {
    return { success: false, message: 'Sector or seat class not found.' };
  }
  if (flyer.TotalPoints < cost.PointsRequired) {
    return {
      success: false,
      message: `Insufficient points. You need ${cost.PointsRequired} but have ${flyer.TotalPoints}.`,
    };
  }

  const pointsBefore = flyer.TotalPoints;

  await prisma.$executeRaw`
    EXEC sp_RedeemPointsForFlight
      @FlyerID = ${flyerId},
      @SectorID = ${sectorId},
      @SeatClass = ${seatClass}
  `;

  const updated = await prisma.frequentFlyer.findUnique({
    where: { FlyerID: flyerId },
    select: { TotalPoints: true },
  });

  const pointsAfter = updated?.TotalPoints ?? pointsBefore;
  const deducted = pointsBefore - pointsAfter;

  if (deducted === cost.PointsRequired) {
    return {
      success: true,
      message: `Redemption successful for ${flyer.FullName}.`,
      pointsDeducted: deducted,
      pointsRemaining: pointsAfter,
    };
  }

  return {
    success: false,
    message: 'Redemption failed. Please try again.',
    pointsRemaining: pointsAfter,
  };
}

export async function listFlyers(search = '', limit = 50) {
  const where = search
    ? {
        OR: [
          { FullName: { contains: search } },
          { Email: { contains: search } },
        ],
        IsActive: true,
      }
    : { IsActive: true };

  return prisma.frequentFlyer.findMany({
    where,
    select: {
      FlyerID: true,
      FullName: true,
      Email: true,
      TotalPoints: true,
    },
    orderBy: { FlyerID: 'asc' },
    take: limit,
  });
}

export async function listSectors() {
  const rows = await prisma.$queryRaw`
    SELECT
      s.SectorID,
      c_orig.CityName AS FromCity,
      c_dest.CityName AS ToCity,
      s.DistanceKM,
      ffc_e.PointsRequired AS EconomyPoints,
      ffc_b.PointsRequired AS BusinessPoints,
      ffc_f.PointsRequired AS FirstPoints
    FROM Sector s
    INNER JOIN City c_orig ON s.OriginCityID = c_orig.CityID
    INNER JOIN City c_dest ON s.DestinationCityID = c_dest.CityID
    INNER JOIN FreeFlightCost ffc_e ON ffc_e.SectorID = s.SectorID AND ffc_e.SeatClass = 'Economy'
    INNER JOIN FreeFlightCost ffc_b ON ffc_b.SectorID = s.SectorID AND ffc_b.SeatClass = 'Business'
    INNER JOIN FreeFlightCost ffc_f ON ffc_f.SectorID = s.SectorID AND ffc_f.SeatClass = 'First'
    ORDER BY s.SectorID
  `;
  return rows;
}
