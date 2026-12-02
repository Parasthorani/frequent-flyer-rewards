CREATE DATABASE frequent;
USE frequent;

IF OBJECT_ID('PointTransaction',  'U') IS NOT NULL DROP TABLE PointTransaction;
IF OBJECT_ID('SectorEarning',     'U') IS NOT NULL DROP TABLE SectorEarning;
IF OBJECT_ID('Booking',           'U') IS NOT NULL DROP TABLE Booking;
IF OBJECT_ID('FlightSector',      'U') IS NOT NULL DROP TABLE FlightSector;
IF OBJECT_ID('Flight',            'U') IS NOT NULL DROP TABLE Flight;
IF OBJECT_ID('FreeFlightCost',    'U') IS NOT NULL DROP TABLE FreeFlightCost;
IF OBJECT_ID('FamilyMember',      'U') IS NOT NULL DROP TABLE FamilyMember;
IF OBJECT_ID('FrequentFlyer',     'U') IS NOT NULL DROP TABLE FrequentFlyer;
IF OBJECT_ID('Sector',            'U') IS NOT NULL DROP TABLE Sector;
IF OBJECT_ID('City',              'U') IS NOT NULL DROP TABLE City;
IF OBJECT_ID('Area',              'U') IS NOT NULL DROP TABLE Area;
IF OBJECT_ID('Airline',           'U') IS NOT NULL DROP TABLE Airline;
GO
 
-- ============================================================
-- 3. TABLE CREATION
-- ============================================================

CREATE TABLE Area (
    AreaID   INT          PRIMARY KEY IDENTITY(1,1),
    AreaName VARCHAR(100) NOT NULL UNIQUE
);
 
CREATE TABLE City (
    CityID   INT          PRIMARY KEY IDENTITY(1,1),
    CityName VARCHAR(100) NOT NULL,
    Country  VARCHAR(100) NOT NULL,
    AreaID   INT          NOT NULL,
    FOREIGN KEY (AreaID) REFERENCES Area(AreaID)
);
 
CREATE TABLE Airline (
    AirlineID   INT         PRIMARY KEY IDENTITY(1,1),
    AirlineName VARCHAR(100) NOT NULL,
    IATA_Code   CHAR(2)      NOT NULL UNIQUE
);
 
CREATE TABLE FrequentFlyer (
    FlyerID          INT          PRIMARY KEY IDENTITY(1,1),
    FullName         VARCHAR(100) NOT NULL,
    Email            VARCHAR(100) NOT NULL UNIQUE,
    Phone            VARCHAR(20),
    DateOfBirth      DATE,
    Nationality      VARCHAR(60),
    Gender           CHAR(1)      CHECK (Gender IN ('M','F','O')),
    RegistrationDate DATE         NOT NULL DEFAULT GETDATE(),
    TotalPoints      INT          NOT NULL DEFAULT 0,
    PointExpiry      DATE,              
    IsActive         BIT          NOT NULL DEFAULT 1
);
 
CREATE TABLE FamilyMember (
    FamilyMemberID   INT          PRIMARY KEY IDENTITY(1,1),
    FlyerID          INT          NOT NULL,  
    MemberName       VARCHAR(100) NOT NULL,
    Relationship     VARCHAR(50),            
    Email            VARCHAR(100),
    PointProportion  DECIMAL(4,2) NOT NULL    
                     CHECK (PointProportion BETWEEN 0.20 AND 0.40),
    FOREIGN KEY (FlyerID) REFERENCES FrequentFlyer(FlyerID)
);
 
CREATE TABLE Sector (
    SectorID              INT  PRIMARY KEY IDENTITY(1,1),
    OriginCityID          INT  NOT NULL,
    DestinationCityID     INT  NOT NULL,
    DistanceKM            INT,
    EconomyPoints         INT  NOT NULL,
    BusinessPoints        INT  NOT NULL,
    FirstClassPoints      INT  NOT NULL,
    RedemptionEconomy     INT  NOT NULL,
    RedemptionBusiness    INT  NOT NULL,
    RedemptionFirst       INT  NOT NULL,
    FOREIGN KEY (OriginCityID)      REFERENCES City(CityID),
    FOREIGN KEY (DestinationCityID) REFERENCES City(CityID)
);
 
CREATE TABLE Flight (
    FlightID      INT         PRIMARY KEY IDENTITY(1,1),
    AirlineID     INT         NOT NULL,
    FlightNumber  VARCHAR(10) NOT NULL,
    OriginCityID  INT         NOT NULL,
    DestCityID    INT         NOT NULL,
    DepartureTime DATETIME    NOT NULL,
    ArrivalTime   DATETIME    NOT NULL,
    FOREIGN KEY (AirlineID)     REFERENCES Airline(AirlineID),
    FOREIGN KEY (OriginCityID)  REFERENCES City(CityID),
    FOREIGN KEY (DestCityID)    REFERENCES City(CityID)
);
 
CREATE TABLE FlightSector (
    FlightSectorID INT PRIMARY KEY IDENTITY(1,1),
    FlightID       INT NOT NULL,
    SectorID       INT NOT NULL,
    SectorSequence INT NOT NULL,  
    FOREIGN KEY (FlightID)  REFERENCES Flight(FlightID),
    FOREIGN KEY (SectorID)  REFERENCES Sector(SectorID)
);
 
CREATE TABLE Booking (
    BookingID    INT         PRIMARY KEY IDENTITY(1,1),
    FlyerID      INT         NOT NULL,
    FlightID     INT         NOT NULL,
    BookingDate  DATE        NOT NULL DEFAULT GETDATE(),
    TravelDate   DATE        NOT NULL,
    SeatClass    VARCHAR(20) NOT NULL CHECK (SeatClass IN ('Economy','Business','First')),
    Status       VARCHAR(20) NOT NULL DEFAULT 'Confirmed'
                 CHECK (Status IN ('Confirmed','Cancelled','Completed','Pending')),
    BookedForFamily BIT      NOT NULL DEFAULT 0,  
    FamilyMemberID  INT,                          
    FOREIGN KEY (FlyerID)       REFERENCES FrequentFlyer(FlyerID),
    FOREIGN KEY (FlightID)      REFERENCES Flight(FlightID),
    FOREIGN KEY (FamilyMemberID) REFERENCES FamilyMember(FamilyMemberID)
);
 
CREATE TABLE SectorEarning (
    EarningID      INT  PRIMARY KEY IDENTITY(1,1),
    BookingID      INT  NOT NULL,
    SectorID       INT  NOT NULL,
    FlyerID        INT  NOT NULL,
    PointsEarned   INT  NOT NULL,
    EarningDate    DATE NOT NULL DEFAULT GETDATE(),
    IsFamily       BIT  NOT NULL DEFAULT 0,  
    Proportion     DECIMAL(4,2) DEFAULT 1.00,
    FOREIGN KEY (BookingID) REFERENCES Booking(BookingID),
    FOREIGN KEY (SectorID)  REFERENCES Sector(SectorID),
    FOREIGN KEY (FlyerID)   REFERENCES FrequentFlyer(FlyerID)
);
 
CREATE TABLE PointTransaction (
    TransactionID   INT          PRIMARY KEY IDENTITY(1,1),
    FlyerID         INT          NOT NULL,
    BookingID       INT,
    TransactionDate DATE         NOT NULL DEFAULT GETDATE(),
    Points          INT          NOT NULL,  
    TransactionType VARCHAR(20)  NOT NULL
                    CHECK (TransactionType IN ('Earned','Redeemed','Bonus','Expired')),
    ExpiryDate      DATE,                  
    Description     VARCHAR(200),
    FOREIGN KEY (FlyerID)   REFERENCES FrequentFlyer(FlyerID),
    FOREIGN KEY (BookingID) REFERENCES Booking(BookingID)
);
 
CREATE TABLE FreeFlightCost (
    CostID            INT PRIMARY KEY IDENTITY(1,1),
    SectorID          INT NOT NULL,
    SeatClass         VARCHAR(20) NOT NULL CHECK (SeatClass IN ('Economy','Business','First')),
    PointsRequired    INT NOT NULL,
    FOREIGN KEY (SectorID) REFERENCES Sector(SectorID)
);
GO
 
PRINT 'All 12 tables created successfully.';
GO
 
-- ============================================================
-- 4. INSERT BASE DATA
-- ============================================================
 
INSERT INTO Area (AreaName) VALUES
('South Asia'),('Middle East'),('Europe'),('North America'),
('Southeast Asia'),('East Asia'),('Africa'),('Oceania');
 
INSERT INTO City (CityName, Country, AreaID) VALUES
('Karachi',    'Pakistan',      1), ('Lahore',     'Pakistan',      1),
('Islamabad',  'Pakistan',      1), ('Mumbai',     'India',         1),
('Delhi',      'India',         1), ('Dubai',      'UAE',           2),
('Abu Dhabi',  'UAE',           2), ('Doha',       'Qatar',         2),
('Riyadh',     'Saudi Arabia',  2), ('Muscat',     'Oman',          2),
('London',     'UK',            3), ('Paris',      'France',        3),
('Frankfurt',  'Germany',       3), ('Istanbul',   'Turkey',        3),
('Toronto',    'Canada',        4), ('New York',   'USA',           4),
('Bangkok',    'Thailand',      5), ('Kuala Lumpur','Malaysia',     5),
('Singapore',  'Singapore',     5), ('Beijing',    'China',         6);
 
INSERT INTO Airline (AirlineName, IATA_Code) VALUES
('Pakistan International Airlines', 'PK'),
('Emirates',                        'EK'),
('Qatar Airways',                   'QR'),
('Turkish Airlines',                'TK'),
('Etihad Airways',                  'EY');
 
INSERT INTO Sector
    (OriginCityID, DestinationCityID, DistanceKM,
     EconomyPoints, BusinessPoints, FirstClassPoints,
     RedemptionEconomy, RedemptionBusiness, RedemptionFirst)
VALUES
(1,2,  1200,  300,  600,  900,    8000,  16000,  24000),
(1,3,  1400,  350,  700,  1050,   9000,  18000,  27000),
(1,6,  2500,  700,  1400, 2100,  20000,  40000,  60000),
(1,7,  2600,  720,  1440, 2160,  21000,  42000,  63000),
(1,8,  2700,  750,  1500, 2250,  22000,  44000,  66000),
(1,11, 6700, 1800,  3600, 5400,  60000, 120000, 180000),
(2,6,  2400,  680,  1360, 2040,  19000,  38000,  57000),
(2,14, 4500, 1100,  2200, 3300,  40000,  80000, 120000),
(3,6,  2300,  660,  1320, 1980,  18000,  36000,  54000),
(6,11, 5500, 1500,  3000, 4500,  50000, 100000, 150000),
(6,7,   120,   80,   160,  240,   2000,   4000,   6000),
(6,12, 5200, 1400,  2800, 4200,  48000,  96000, 144000),
(7,11, 5500, 1500,  3000, 4500,  50000, 100000, 150000),
(8,11, 5600, 1520,  3040, 4560,  52000, 104000, 156000),
(8,12, 5000, 1380,  2760, 4140,  46000,  92000, 138000),
(14,11,2500,  700,  1400, 2100,  22000,  44000,  66000),
(14,12,2200,  640,  1280, 1920,  20000,  40000,  60000),
(11,15,5700, 1550,  3100, 4650,  54000, 108000, 162000),
(11,16,5550, 1520,  3040, 4560,  52000, 104000, 156000),
(6,17, 5000, 1380,  2760, 4140,  46000,  92000, 138000);
GO
 
INSERT INTO FreeFlightCost (SectorID, SeatClass, PointsRequired)
SELECT SectorID, 'Economy',  RedemptionEconomy  FROM Sector
UNION ALL
SELECT SectorID, 'Business', RedemptionBusiness FROM Sector
UNION ALL
SELECT SectorID, 'First',    RedemptionFirst    FROM Sector;
GO
 
-- ============================================================
-- 5. INSERT 2500 FREQUENT FLYERS (WITH BIGINT OVERFLOW FIX)
-- ============================================================
DECLARE @i INT = 1;
 
DECLARE @fnames TABLE (id INT IDENTITY(1,1), n VARCHAR(40));
DECLARE @lnames TABLE (id INT IDENTITY(1,1), n VARCHAR(40));
 
INSERT INTO @fnames VALUES
('Ahmed'),('Ali'),('Sara'),('Fatima'),('Usman'),('Zara'),('Hassan'),('Ayesha'),
('Omar'),('Noor'),('Bilal'),('Hira'),('Kamran'),('Sana'),('Tariq'),('Maria'),
('Imran'),('Sobia'),('Farhan'),('Amna'),('Rizwan'),('Rabia'),('Adeel'),('Iqra'),
('Saad'),('Mehwish'),('Waqas'),('Sidra'),('Faisal'),('Nimra'),('Yusuf'),('Layla'),
('Hamza'),('Nadia'),('Amir'),('Rania'),('Junaid'),('Saima'),('Ahsan'),('Bushra'),
('Sameer'),('Asma'),('Rehan'),('Uzma'),('Zaid'),('Dina'),('Shahid'),('Komal'),
('Khaled'),('Danish');
 
INSERT INTO @lnames VALUES
('Khan'),('Ahmed'),('Ali'),('Sheikh'),('Malik'),('Qureshi'),('Siddiqui'),('Chaudhry'),
('Butt'),('Ansari'),('Abbasi'),('Mirza'),('Baig'),('Hashmi'),('Javed'),('Iqbal'),
('Hussain'),('Raza'),('Farooq'),('Nawaz'),('Bhatti'),('Saeed'),('Memon'),('Patel'),
('Akhtar'),('Arshad'),('Naqvi'),('Kazmi'),('Lodhi'),('Wali'),('Shah'),('Gillani'),
('Zaidi'),('Toor'),('Shafiq'),('Niazi'),('Durrani'),('Aslam'),('Waseem'),('Latif'),
('Tanveer'),('Choudhry'),('Cheema'),('Virk'),('Gondal'),('Awan'),('Gul'),('Rehman'),
('Yousuf'),('Zuberi');
 
WHILE @i <= 2500
BEGIN
    DECLARE @fni INT = (@i % 50) + 1;
    DECLARE @lni INT = ((@i * 7) % 50) + 1;
    DECLARE @fn2 VARCHAR(40), @ln2 VARCHAR(40);
    SELECT @fn2 = n FROM @fnames WHERE id = @fni;
    SELECT @ln2 = n FROM @lnames WHERE id = @lni;
 
    DECLARE @pts INT = (@i * 163) % 75000;
    DECLARE @regdate DATE = DATEADD(DAY, -((@i*11)%730), GETDATE());
    DECLARE @expiry DATE  = DATEADD(MONTH, 12, @regdate);  
 
    INSERT INTO FrequentFlyer
        (FullName, Email, Phone, DateOfBirth, Nationality, Gender,
         RegistrationDate, TotalPoints, PointExpiry, IsActive)
    VALUES (
        @fn2 + ' ' + @ln2,
        LOWER(@fn2) + '.' + LOWER(@ln2) + CAST(@i AS VARCHAR) + '@ff.com',
        -- FIX: Cast @i to BIGINT before multiplying to prevent overflow
        '03' + RIGHT('0'+CAST((@i*13)%10 AS VARCHAR),1)
             + RIGHT('00000000'+CAST((CAST(@i AS BIGINT)*97654321)%100000000 AS VARCHAR),8),
        DATEADD(DAY, -((@i*127%15000)+6570), GETDATE()),
        CASE @i%5 WHEN 0 THEN 'Pakistani' WHEN 1 THEN 'Indian'
                  WHEN 2 THEN 'Emirati'   WHEN 3 THEN 'British' ELSE 'Turkish' END,
        CASE @i%2 WHEN 0 THEN 'M' ELSE 'F' END,
        @regdate, @pts, @expiry,
        CASE WHEN @i%25=0 THEN 0 ELSE 1 END
    );
    SET @i = @i + 1;
END
GO
 
-- ============================================================
-- 6. INSERT REMAINING DATA
-- ============================================================
DECLARE @fm INT = 1;
WHILE @fm <= 1200
BEGIN
    DECLARE @flyerid INT = (@fm % 2500) + 1;
    DECLARE @prop DECIMAL(4,2) = CASE @fm%4
        WHEN 0 THEN 0.20 WHEN 1 THEN 0.25
        WHEN 2 THEN 0.30 ELSE 0.40 END;
    DECLARE @rel VARCHAR(20) = CASE @fm%4
        WHEN 0 THEN 'Spouse' WHEN 1 THEN 'Child'
        WHEN 2 THEN 'Parent' ELSE 'Sibling' END;
 
    INSERT INTO FamilyMember (FlyerID, MemberName, Relationship, Email, PointProportion)
    VALUES (
        @flyerid,
        'Family' + CAST(@fm AS VARCHAR) + ' of ' + CAST(@flyerid AS VARCHAR),
        @rel,
        'family' + CAST(@fm AS VARCHAR) + '@ff.com',
        @prop
    );
    SET @fm = @fm + 1;
END
GO
 
DECLARE @f INT = 1;
WHILE @f <= 250
BEGIN
    DECLARE @aid  INT = (@f%5)+1;
    DECLARE @ocid INT = (@f%5)+1;        
    DECLARE @dcid INT = ((@f*3)%15)+6;    
 
    DECLARE @dep DATETIME = DATEADD(DAY,  (@f*3)%365, '2024-01-01');
    DECLARE @arr DATETIME = DATEADD(HOUR, 2+(@f%14), @dep);
 
    INSERT INTO Flight (AirlineID, FlightNumber, OriginCityID, DestCityID, DepartureTime, ArrivalTime)
    VALUES (@aid, CHAR(65+@f%26)+CHAR(65+(@f*3)%26)+CAST(100+@f AS VARCHAR), @ocid, @dcid, @dep, @arr);
    SET @f = @f + 1;
END
GO
 
DECLARE @fs INT = 1;
DECLARE @maxSec INT = 20;  
WHILE @fs <= 250
BEGIN
    INSERT INTO FlightSector (FlightID, SectorID, SectorSequence)
    VALUES (@fs, (@fs%@maxSec)+1, 1);
 
    IF @fs%2 = 0
    BEGIN
        DECLARE @sec2 INT = ((@fs*3)%@maxSec)+1;
        INSERT INTO FlightSector (FlightID, SectorID, SectorSequence)
        VALUES (@fs, @sec2, 2);
    END
    SET @fs = @fs + 1;
END
GO
 
DECLARE @b2 INT = 1;
WHILE @b2 <= 25000
BEGIN
    DECLARE @bid_flyer INT = (@b2%2500)+1;
    DECLARE @bid_flt   INT = (@b2%250)+1;
    DECLARE @bid_class VARCHAR(20) = CASE @b2%3
        WHEN 0 THEN 'Economy' WHEN 1 THEN 'Business' ELSE 'First' END;
    DECLARE @bid_status VARCHAR(20) = CASE @b2%8
        WHEN 0 THEN 'Cancelled' WHEN 1 THEN 'Pending' ELSE 'Completed' END;
    DECLARE @is_family BIT = CASE WHEN @b2%5=0 THEN 1 ELSE 0 END;
    DECLARE @fmid INT = CASE WHEN @b2%5=0 THEN (@b2%1200)+1 ELSE NULL END;
 
    INSERT INTO Booking
        (FlyerID, FlightID, BookingDate, TravelDate, SeatClass, Status, BookedForFamily, FamilyMemberID)
    VALUES (
        @bid_flyer, @bid_flt, DATEADD(DAY,-((@b2*7)%365), GETDATE()),
        DATEADD(DAY,-((@b2*5)%300), GETDATE()), @bid_class, @bid_status, @is_family, @fmid
    );
    SET @b2 = @b2 + 1;
END
GO
 
DECLARE @se INT = 1;
WHILE @se <= 25000
BEGIN
    DECLARE @se_book INT = @se;
    IF @se_book > 25000 SET @se_book = 25000;
 
    DECLARE @se_flyer  INT, @se_class  VARCHAR(20), @se_family BIT, @se_fmid   INT, @se_flt INT;
 
    SELECT @se_flyer = FlyerID, @se_class = SeatClass, @se_family = BookedForFamily, @se_fmid = FamilyMemberID, @se_flt = FlightID
    FROM Booking WHERE BookingID = @se_book;
 
    DECLARE se_cur CURSOR LOCAL FAST_FORWARD FOR
        SELECT SectorID FROM FlightSector WHERE FlightID = @se_flt;
 
    OPEN se_cur;
    DECLARE @secid INT;
    FETCH NEXT FROM se_cur INTO @secid;
 
    WHILE @@FETCH_STATUS = 0
    BEGIN
        DECLARE @base_pts INT;
        SELECT @base_pts = CASE @se_class
            WHEN 'Economy'  THEN EconomyPoints WHEN 'Business' THEN BusinessPoints ELSE FirstClassPoints END
        FROM Sector WHERE SectorID = @secid;
 
        DECLARE @prop2 DECIMAL(4,2) = 1.00;
        DECLARE @final_pts INT = @base_pts;
 
        IF @se_family = 1 AND @se_fmid IS NOT NULL
        BEGIN
            SELECT @prop2 = PointProportion FROM FamilyMember WHERE FamilyMemberID = @se_fmid;
            SET @final_pts = CAST(@base_pts * @prop2 AS INT);
        END
 
        INSERT INTO SectorEarning
            (BookingID, SectorID, FlyerID, PointsEarned, EarningDate, IsFamily, Proportion)
        VALUES (@se_book, @secid, @se_flyer, @final_pts, DATEADD(DAY,-((@se*5)%300), GETDATE()), @se_family, @prop2);
 
        FETCH NEXT FROM se_cur INTO @secid;
    END
    CLOSE se_cur; DEALLOCATE se_cur;
 
    SET @se = @se + 1;
END
GO
 
DECLARE @pt INT = 1;
WHILE @pt <= 5000
BEGIN
    DECLARE @pt_type VARCHAR(20) = CASE @pt%4 WHEN 0 THEN 'Earned' WHEN 1 THEN 'Redeemed' WHEN 2 THEN 'Bonus' ELSE 'Expired' END;
    DECLARE @pt_pts INT;
    IF @pt_type = 'Earned'   SET @pt_pts =  200 + (@pt*17)%4800;
    IF @pt_type = 'Redeemed' SET @pt_pts = -(200 + (@pt*23)%4800);
    IF @pt_type = 'Bonus'    SET @pt_pts =  100 + (@pt*11)%1900;
    IF @pt_type = 'Expired'  SET @pt_pts = -(50  + (@pt*7)%900);
 
    DECLARE @pt_expiry DATE = CASE WHEN @pt_type = 'Earned'
        THEN DATEADD(MONTH, 12, DATEADD(DAY,-((@pt*13)%365),GETDATE())) ELSE NULL END;
 
    INSERT INTO PointTransaction (FlyerID, BookingID, TransactionDate, Points, TransactionType, ExpiryDate, Description)
    VALUES (
        (@pt%2500)+1, CASE WHEN @pt%2=0 THEN (@pt%25000)+1 ELSE NULL END, DATEADD(DAY,-((@pt*13)%730), GETDATE()),
        @pt_pts, @pt_type, @pt_expiry,
        CASE @pt_type WHEN 'Earned' THEN 'Points earned from flight sector' WHEN 'Redeemed' THEN 'Points redeemed for free flight/upgrade'
        WHEN 'Bonus' THEN 'Promotional bonus points' ELSE 'Points expired after 12 months' END
    );
    SET @pt = @pt + 1;
END
GO

-- ============================================================
-- 7. GUARANTEE TEST DATA (Ensures queries return results)
-- ============================================================
UPDATE FrequentFlyer SET TotalPoints = 150000, IsActive = 1 WHERE FlyerID = 1;

INSERT INTO PointTransaction (FlyerID, TransactionDate, Points, TransactionType, ExpiryDate)
VALUES
(1, GETDATE(), 5000, 'Earned', DATEADD(MONTH, 2, GETDATE())),
(1, GETDATE(), 2000, 'Bonus', DATEADD(MONTH, 1, GETDATE())),
(1, DATEADD(DAY, -5, GETDATE()), -500, 'Expired', NULL);
GO
 
-- ============================================================
-- 8. STORED PROCEDURE
-- ============================================================
IF OBJECT_ID('sp_RedeemPointsForFlight', 'P') IS NOT NULL
    DROP PROCEDURE sp_RedeemPointsForFlight;
GO
 
CREATE PROCEDURE sp_RedeemPointsForFlight
    @FlyerID   INT,
    @SectorID  INT,
    @SeatClass VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
 
    DECLARE @PointsRequired INT;
    SELECT @PointsRequired = PointsRequired
    FROM FreeFlightCost
    WHERE SectorID = @SectorID AND SeatClass = @SeatClass;
 
    IF @PointsRequired IS NULL
    BEGIN
        PRINT 'ERROR: Sector or class not found.';
        RETURN;
    END
 
    DECLARE @CurrentPoints INT, @IsActive BIT, @FlyerName VARCHAR(100);
    SELECT @CurrentPoints = TotalPoints, @IsActive = IsActive, @FlyerName = FullName
    FROM FrequentFlyer WHERE FlyerID = @FlyerID;
 
    IF @FlyerName IS NULL BEGIN PRINT 'ERROR: Frequent Flyer not found.'; RETURN; END
    IF @IsActive = 0      BEGIN PRINT 'ERROR: Account is inactive.'; RETURN; END
    IF @CurrentPoints < @PointsRequired
    BEGIN
        PRINT 'ERROR: Insufficient points.';
        RETURN;
    END
 
    BEGIN TRANSACTION;
    BEGIN TRY
        UPDATE FrequentFlyer SET TotalPoints = TotalPoints - @PointsRequired WHERE FlyerID = @FlyerID;
 
        INSERT INTO PointTransaction (FlyerID, TransactionDate, Points, TransactionType, Description)
        VALUES (@FlyerID, GETDATE(), -@PointsRequired, 'Redeemed', 'Free flight redemption on SectorID ' + CAST(@SectorID AS VARCHAR) + ' (' + @SeatClass + ' class)');
 
        COMMIT TRANSACTION;
        PRINT 'REDEMPTION SUCCESSFUL for ' + @FlyerName;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        PRINT 'ERROR: Transaction failed.';
    END CATCH
END
GO
 
-- ============================================================
-- 9. REQUIRED QUERIES & TESTS
-- ============================================================
 
PRINT '=== QUERY 1: Point Status for a Specific Flyer ===';
DECLARE @qFlyerID INT = 1;
 
SELECT
    ff.FlyerID,
    ff.FullName,
    ff.TotalPoints AS PointsCurrentlyHeld,
    ISNULL((SELECT SUM(Points) FROM PointTransaction pt WHERE pt.FlyerID = ff.FlyerID AND pt.TransactionType IN ('Earned','Bonus') AND YEAR(pt.TransactionDate) = YEAR(GETDATE())), 0) AS PointsEarnedThisYear,
    ISNULL((SELECT ABS(SUM(Points)) FROM PointTransaction pt WHERE pt.FlyerID = ff.FlyerID AND pt.TransactionType = 'Expired'), 0) AS PointsAlreadyExpired,
    ISNULL((SELECT SUM(Points) FROM PointTransaction pt WHERE pt.FlyerID = ff.FlyerID AND pt.TransactionType IN ('Earned','Bonus') AND pt.ExpiryDate <= DATEADD(MONTH, 3, GETDATE()) AND pt.ExpiryDate > GETDATE()), 0) AS PointsExpiringNextQuarter,
    ff.PointExpiry AS AccountExpiryDate
FROM FrequentFlyer ff
WHERE ff.FlyerID = @qFlyerID;
 
PRINT '=== QUERY 2: Redeemable Rewards for a Flyer ===';
DECLARE @qFlyerID2 INT = 1;

SELECT
    ff.FlyerID,
    ff.FullName,
    ff.TotalPoints AS AvailablePoints,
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
WHERE ff.FlyerID = @qFlyerID2
  AND ff.IsActive = 1
  AND ff.TotalPoints >= ffc.PointsRequired
ORDER BY ffc.PointsRequired ASC;
 
PRINT '=== QUERY 3: Points Earnable on a Flight (Self + Family) ===';
DECLARE @qFlyerID3 INT  = 1;
DECLARE @qFlightID INT  = 1;
DECLARE @qClass    VARCHAR(20) = 'Economy';
 
SELECT
    'Self' AS MemberType, ff.FullName AS Name, s.SectorID, c_o.CityName + ' -> ' + c_d.CityName AS Route,
    CASE @qClass WHEN 'Economy' THEN s.EconomyPoints WHEN 'Business' THEN s.BusinessPoints ELSE s.FirstClassPoints END AS PointsToEarn
FROM FrequentFlyer ff
CROSS JOIN FlightSector fs
JOIN Sector s ON fs.SectorID = s.SectorID
JOIN City c_o ON s.OriginCityID = c_o.CityID
JOIN City c_d ON s.DestinationCityID = c_d.CityID
WHERE ff.FlyerID = @qFlyerID3 AND fs.FlightID = @qFlightID
 
UNION ALL
 
SELECT
    'Family (' + fm.Relationship + ')' AS MemberType, fm.MemberName AS Name, s.SectorID, c_o.CityName + ' -> ' + c_d.CityName AS Route,
    CAST(CASE @qClass WHEN 'Economy' THEN s.EconomyPoints WHEN 'Business' THEN s.BusinessPoints ELSE s.FirstClassPoints END * fm.PointProportion AS INT) AS PointsToEarn
FROM FamilyMember fm
JOIN FlightSector fs ON fs.FlightID = @qFlightID
JOIN Sector s ON fs.SectorID = s.SectorID
JOIN City c_o ON s.OriginCityID = c_o.CityID
JOIN City c_d ON s.DestinationCityID = c_d.CityID
WHERE fm.FlyerID = @qFlyerID3
ORDER BY MemberType DESC, SectorID;
GO

PRINT '=== TEST: Redeem Points for Free Flight ===';
EXEC sp_RedeemPointsForFlight @FlyerID = 1, @SectorID = 1, @SeatClass = 'Economy';
