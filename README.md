# Frequent Flyer Rewards

A full-stack loyalty portal for a frequent-flyer program. Members can see their point balance, browse routes they can afford, redeem points through a SQL Server stored procedure, and credit points for a completed sector.

The database, the three required queries, and `sp_RedeemPointsForFlight` come from the original university script in [`database/schema.sql`](database/schema.sql). The web app reads that database. It does not replace it.

Suggested GitHub repository name: `frequent-flyer-rewards`.

## Features

- **Dashboard** — current balance, points earned this year, points already expired, and points expiring in the next three months (Query 1).
- **Flight Rewards** — routes and cabins the selected member can afford, with city and cabin filters (Query 2).
- **Redeem Points** — calls `sp_RedeemPointsForFlight` and shows the points deducted and the remaining balance.
- **Earn Points** — adds the sector's cabin earn rate to `TotalPoints` and writes an `Earned` row in `PointTransaction`.
- **Member switcher** — chooses among the first 100 active members returned by the API.

Query 3 (points a member and their family would earn on a flight) is available as an API endpoint. There is no page for it.

There is no login. Anyone who can open the site can act as a seeded member. That is intentional for a local coursework demo.

## Technology stack

| Layer | Technology |
|-------|------------|
| Database | Microsoft SQL Server, T-SQL |
| Data access | Prisma 6 (`sqlserver` provider) |
| API | Node.js, Express 5 |
| Interface | React 19, Vite 6, React Router 7, Tailwind CSS 4 |

## Architecture

```text
Browser (React, port 5173)
    |  /api proxied by Vite
Express API (port 3001)
    |  Prisma Client
SQL Server database "frequent"
    tables, seed data, sp_RedeemPointsForFlight
```

The SQL script creates and fills the database. Prisma only describes the tables so the API can query them. `prisma migrate` is not used.

Redeem checks the member, the cabin, and the free-flight price in the API, then runs the stored procedure. Earn uses a Prisma transaction: increment `TotalPoints`, then insert the ledger row. Earn does not create a `Booking` or a `SectorEarning`.

## Folder structure

```text
frequent-flyer-rewards/
├── README.md
├── package.json                 # scripts that start both apps
├── .gitignore
├── database/
│   ├── schema.sql               # original T-SQL script (unchanged)
│   ├── ERD.md                   # entity-relationship diagram
│   └── README.md                # how to create the database
├── backend/
│   ├── .env.example             # placeholders only
│   ├── package.json
│   ├── package-lock.json
│   ├── prisma/schema.prisma
│   └── src/
│       ├── index.js
│       ├── lib/prisma.js
│       ├── lib/validate.js
│       ├── routes/flyerRoutes.js
│       ├── routes/pointsRoutes.js
│       └── services/flyerService.js
└── frontend/
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    └── src/
        ├── pages/               # Dashboard, Rewards, Redeem, EarnPoints
        ├── components/          # layout, shared UI
        ├── api/client.js
        └── context/FlyerContext.jsx
```

`backend/.env`, `node_modules/`, and frontend build output are not part of the source. `.gitignore` excludes them.

## Engineering Highlights

- **Transactional Point Redemption (`sp_RedeemPointsForFlight`)** — `POST /api/redeem` validates the member's active status, cabin class, and `FreeFlightCost` before invoking the T-SQL stored procedure `sp_RedeemPointsForFlight` (`backend/src/services/flyerService.js`). The stored procedure deducts `FrequentFlyer.TotalPoints` and records a `Redeemed` ledger entry in a single SQL Server transaction, while the API verifies the exact before/after balance delta. Point earning (`POST /api/points/earn`) similarly wraps the balance increment and `PointTransaction` insert inside a Prisma `$transaction`.
- **Expiring Points & Ledger Aggregation** — `GET /api/flyers/:id/point-status` (Query 1) combines `FrequentFlyer.TotalPoints` with `PointTransaction` subqueries to compute points earned this year (`YEAR(GETDATE())`), total expired points (`ABS(SUM(Points))`), and points expiring within the next quarter (`ExpiryDate > GETDATE()` and `<= DATEADD(MONTH, 3, GETDATE())`).
- **Family-Pooled Points Calculation** — `GET /api/flyers/:id/earnable-points` (Query 3) uses a SQL `UNION ALL` across `FlightSector` and `Sector` to calculate both the primary flyer's cabin points and each `FamilyMember`'s proportional share (`PointProportion` between `0.20` and `0.40`).

## Database Architecture

Database name: `frequent`. Twelve tables (`Area`, `City`, `Airline`, `Sector`, `Flight`, `FlightSector`, `FrequentFlyer`, `FamilyMember`, `Booking`, `SectorEarning`, `PointTransaction`, `FreeFlightCost`):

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

Full schema notes and seed sizes are in [`database/README.md`](database/README.md) and [`database/ERD.md`](database/ERD.md).

`FrequentFlyer.TotalPoints` is a stored balance. It is not calculated from `PointTransaction` or `SectorEarning`.

## Setup and installation

### Prerequisites

- Node.js 18 or newer
- Microsoft SQL Server
- SQL Server Management Studio or `sqlcmd`

### 1. Create and seed the database

Follow [`database/README.md`](database/README.md). The script creates `frequent`, drops and recreates its tables, loads the seed, and redeems 8,000 points for flyer 1. Do not point it at a database you need to keep.

After a completed run, flyer 1 has **142,000** points.

### 2. Configure the API

```bash
cd backend
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env`.

Edit `backend/.env`. Replace `YOUR_USERNAME` and `YOUR_PASSWORD` (or use Windows Authentication), and set the server and port to match your SQL Server instance. The file must stay on your machine. It is gitignored. Return to the project root afterward (`cd ..`).

```text
# Option 1: SQL Server Authentication
DATABASE_URL="sqlserver://localhost:1433;database=frequent;user=YOUR_USERNAME;password=YOUR_PASSWORD;trustServerCertificate=true;encrypt=true"

# Option 2: Windows Authentication (Integrated Security)
# DATABASE_URL="sqlserver://localhost:1433;database=frequent;integratedSecurity=true;trustServerCertificate=true;"

PORT=3001
```

### 3. Install dependencies and generate Prisma Client

From the project root:

```bash
npm run install:all
npm run prisma:generate
```

`prisma:generate` reads the schema and writes the client into `node_modules`. It does not connect to change your tables. Both `package-lock.json` files are part of the project so installs stay repeatable.

### 4. Run the backend and the frontend

Use two terminals from the project root.

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

- API: http://localhost:3001
- Site: http://localhost:5173

The Vite dev server forwards `/api` to port 3001. Open the site at port 5173.

Health check: http://localhost:3001/api/health

## API

| Method | Path | What it does |
|--------|------|----------------|
| GET | `/api/health` | Returns `{ status: "ok" }` |
| GET | `/api/flyers?search=&limit=` | Active members. `limit` is capped at 100. Default 50 |
| GET | `/api/flyers/:id/point-status` | Query 1 |
| GET | `/api/flyers/:id/rewards` | Query 2. Includes `SectorID` so Redeem can open the right route |
| GET | `/api/flyers/:id/earnable-points?flightId=&seatClass=` | Query 3. `seatClass` defaults to Economy |
| GET | `/api/sectors` | Every sector with city names and redemption costs |
| POST | `/api/redeem` | Runs `sp_RedeemPointsForFlight` |
| POST | `/api/points/earn` | Adds sector earn points and an `Earned` ledger row |

### Sample Requests & Responses

**`GET /api/flyers/1/point-status`**

```json
{
  "FlyerID": 1,
  "FullName": "Ayesha Khan",
  "PointsCurrentlyHeld": 142000,
  "PointsEarnedThisYear": 12500,
  "PointsAlreadyExpired": 2000,
  "PointsExpiringNextQuarter": 4500,
  "AccountExpiryDate": "2027-06-30T00:00:00.000Z"
}
```

**`GET /api/flyers/1/rewards`**

```json
[
  {
    "FlyerID": 1,
    "FullName": "Ayesha Khan",
    "AvailablePoints": 142000,
    "SectorID": 1,
    "FromCity": "Karachi",
    "ToCity": "Dubai",
    "SeatClass": "Economy",
    "PointsRequired": 8000,
    "PointsLeftAfterRedeem": 134000
  }
]
```

**`GET /api/flyers/1/earnable-points?flightId=2&seatClass=Business`**

```json
[
  {
    "MemberType": "Self",
    "Name": "Ayesha Khan",
    "SectorID": 2,
    "Route": "Lahore -> Riyadh",
    "PointsToEarn": 1200
  },
  {
    "MemberType": "Family (Spouse)",
    "Name": "Omar Khan",
    "SectorID": 2,
    "Route": "Lahore -> Riyadh",
    "PointsToEarn": 360
  }
]
```

**`POST /api/redeem`** (`seatClass` must be `Economy`, `Business`, or `First`)

Request:

```json
{
  "flyerId": 1,
  "sectorId": 1,
  "seatClass": "Economy"
}
```

Success (`200 OK`):

```json
{
  "success": true,
  "message": "Redemption successful for Ayesha Khan.",
  "pointsDeducted": 8000,
  "pointsRemaining": 134000
}
```

Insufficient balance (`400 Bad Request`):

```json
{
  "success": false,
  "message": "Insufficient points. You need 25000 but have 12000."
}
```

**`POST /api/points/earn`**

Request:

```json
{
  "flyerId": 1,
  "sectorId": 1,
  "seatClass": "Economy"
}
```

Success (`200 OK`):

```json
{
  "success": true,
  "message": "Successfully credited 300 points to account!",
  "currentBalance": "142300"
}
```

Invalid IDs return HTTP `400`. Unknown flyer or sector on earn returns HTTP `404`.

## Screenshots

| Page | Preview |
|------|---------|
| **Dashboard** | ![Dashboard](docs/screenshots/dashboard.jpg) |
| **Flight Rewards** | ![Flight Rewards](docs/screenshots/rewards.jpg) |
| **Redeem Points** | ![Redeem Points](docs/screenshots/redeem.jpg) |

## Known limitations

- The balance, the ledger, and sector earnings are not kept in sync by the database. Query 1 reads the ledger for yearly, expired, and expiring points, and reads `TotalPoints` for the current balance.
- Query 1's "expiring next quarter" figure is the sum of matching earned and bonus amounts. It does not subtract redemptions.
- The redemption procedure reports errors with `PRINT`. The API infers failure when the balance does not drop by the expected cost.
- Earn does not insert `Booking` or `SectorEarning`, and it does not check `IsActive`.
- Some seeded family bookings point at a family member of a different flyer. Some flight sectors do not match that flight's origin and destination. Details are in [`database/README.md`](database/README.md).
- The member list is the first 100 active flyers. The API accepts `search`, and the interface does not show a search box.
- There is no authentication, no automated tests, and no foreign-key indexes beyond the primary keys.
- CORS allows any origin. Fine on your own machine. Do not expose the API on a public network as it stands.

## Future improvements

Not part of this version:

- A page for Query 3.
- A check that a family booking belongs to that flyer's own family.
- Foreign-key indexes on the large tables.
- `RAISERROR` in the stored procedure so the API can return the procedure's own message.
- A trigger or a generated balance so `TotalPoints` matches the ledger.
- Sign-in, tests, and screenshots in `docs/screenshots/`.
