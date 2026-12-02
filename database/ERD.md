# Entity-relationship diagram

The database name is `frequent`. There are 12 tables. Arrow labels are foreign keys. A full column list, checks, and seed data are in [`schema.sql`](schema.sql). Prisma mirrors these tables in `backend/prisma/schema.prisma`.

```mermaid
erDiagram
    Area ||--o{ City : contains
    City ||--o{ Sector : origin
    City ||--o{ Sector : destination
    Airline ||--o{ Flight : operates
    City ||--o{ Flight : departs
    City ||--o{ Flight : arrives
    Flight ||--o{ FlightSector : includes
    Sector ||--o{ FlightSector : "used by"
    Sector ||--o{ FreeFlightCost : "redemption price"
    FrequentFlyer ||--o{ FamilyMember : "has family"
    FrequentFlyer ||--o{ Booking : books
    Flight ||--o{ Booking : "booked on"
    FamilyMember |o--o{ Booking : "optional passenger"
    Booking ||--o{ SectorEarning : "earns through"
    Sector ||--o{ SectorEarning : "points from"
    FrequentFlyer ||--o{ SectorEarning : "credited to"
    FrequentFlyer ||--o{ PointTransaction : ledger
    Booking |o--o{ PointTransaction : "optional link"

    Area {
        int AreaID PK
        varchar AreaName UK
    }
    City {
        int CityID PK
        int AreaID FK
        varchar CityName
        varchar Country
    }
    Airline {
        int AirlineID PK
        char IATA_Code UK
        varchar AirlineName
    }
    Sector {
        int SectorID PK
        int OriginCityID FK
        int DestinationCityID FK
        int EconomyPoints
        int BusinessPoints
        int FirstClassPoints
        int RedemptionEconomy
        int RedemptionBusiness
        int RedemptionFirst
    }
    Flight {
        int FlightID PK
        int AirlineID FK
        int OriginCityID FK
        int DestCityID FK
        varchar FlightNumber
        datetime DepartureTime
        datetime ArrivalTime
    }
    FlightSector {
        int FlightSectorID PK
        int FlightID FK
        int SectorID FK
        int SectorSequence
    }
    FrequentFlyer {
        int FlyerID PK
        varchar Email UK
        int TotalPoints
        date PointExpiry
        bit IsActive
    }
    FamilyMember {
        int FamilyMemberID PK
        int FlyerID FK
        decimal PointProportion
    }
    Booking {
        int BookingID PK
        int FlyerID FK
        int FlightID FK
        int FamilyMemberID FK
        varchar SeatClass
        varchar Status
    }
    SectorEarning {
        int EarningID PK
        int BookingID FK
        int SectorID FK
        int FlyerID FK
        int PointsEarned
    }
    PointTransaction {
        int TransactionID PK
        int FlyerID FK
        int BookingID FK
        int Points
        varchar TransactionType
        date ExpiryDate
    }
    FreeFlightCost {
        int CostID PK
        int SectorID FK
        varchar SeatClass
        int PointsRequired
    }
```

`Booking.FamilyMemberID` and `PointTransaction.BookingID` are optional. Every other foreign key is required.

The stored procedure `sp_RedeemPointsForFlight` is not a table. It reads `FreeFlightCost` and `FrequentFlyer`, then updates `TotalPoints` and inserts a `Redeemed` row into `PointTransaction`.
