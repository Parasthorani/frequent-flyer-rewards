# Database setup

This folder holds the university SQL Server script, unchanged.

| File | Purpose |
|------|---------|
| `schema.sql` | Creates database `frequent`, builds 12 tables, loads seed data, creates `sp_RedeemPointsForFlight`, then runs the three required queries and one redemption test |
| `ERD.md` | Entity-relationship diagram for those 12 tables |

The script is Microsoft SQL Server T-SQL. It is not a MySQL script. Do not run it against a database you need to keep.

## What the script does

1. `CREATE DATABASE frequent` and switches to it.
2. Drops the 12 tables if they already exist, then creates them again.
3. Inserts reference data: 8 areas, 20 cities, 5 airlines, 20 sectors, and 60 free-flight cost rows (3 cabins × 20 sectors).
4. Generates 2,500 frequent flyers, 1,200 family members, 250 flights, flight-sector links, 25,000 bookings, sector earnings, and 5,000 point transactions.
5. Sets flyer 1 to 150,000 points and `IsActive = 1`, then inserts three extra ledger rows for that flyer.
6. Creates `sp_RedeemPointsForFlight`.
7. Runs Query 1, Query 2, and Query 3 as demonstration `SELECT`s.
8. Executes `sp_RedeemPointsForFlight` for flyer 1, sector 1, Economy.

Sector 1 Economy redemption costs 8,000 points. After a script that finishes the final `EXEC`, flyer 1's balance is **142,000**, not 150,000. The 150,000 assignment happens earlier in the same script and is then reduced by that test call.

About 100 flyers are inactive (`FlyerID` divisible by 25). The portal lists active members only.

Sector earnings are one row per sector on each booking. Each of the 250 flights is booked 100 times. Even flight ids have two sectors and odd ids have one, so `SectorEarning` has 37,500 rows.

## Create the database

You need SQL Server (Express, Developer, or a full instance) and either SQL Server Management Studio or `sqlcmd`.

### SQL Server Management Studio

1. Connect to your local instance.
2. Open `database/schema.sql`.
3. Execute the whole script.
4. Confirm database `frequent` exists and the Messages pane shows the query results.

### sqlcmd

From the project root, substitute your own login. Do not commit that password.

```bash
sqlcmd -S localhost -U YOUR_USERNAME -P YOUR_PASSWORD -i database/schema.sql
```

If SQL Server is a named instance, change `localhost` to the server name shown in SSMS, for example `localhost\SQLEXPRESS`.

### If `frequent` already exists

The first statement is `CREATE DATABASE frequent`. SQL Server stops the script when that database is already there. The later `DROP TABLE` statements do not run unless you are already using `frequent` and you remove or skip the `CREATE DATABASE` line.

Skipping `CREATE DATABASE` and running the rest **deletes the tables and reloads them**. Do that only when you intend to reset the project database.

This repository does not include a migration tool. `schema.sql` is the source of truth. Prisma does not create these tables.

## Point the API at it

In `backend/.env` (copy from `backend/.env.example`):

```text
DATABASE_URL="sqlserver://localhost:1433;database=frequent;user=YOUR_USERNAME;password=YOUR_PASSWORD;trustServerCertificate=true;encrypt=true"
```

Use the host, port, and login that match your instance. `1433` is the usual default port. Then, from the project root:

```bash
npm run prisma:generate
```

That regenerates the Prisma client from `backend/prisma/schema.prisma`. It does not modify the database.

## Tables

| Table | Rows after a full seed | Role |
|-------|------------------------|------|
| `Area` | 8 | Region |
| `City` | 20 | City and country, belongs to one area |
| `Airline` | 5 | Carrier and unique IATA code |
| `Sector` | 20 | City pair, earn rates, and redemption costs |
| `FreeFlightCost` | 60 | One redemption price per sector and cabin |
| `Flight` | 250 | Scheduled flight |
| `FlightSector` | 375 | Sectors that make up a flight, in order |
| `FrequentFlyer` | 2,500 | Member and stored point balance |
| `FamilyMember` | 1,200 | Relative who earns 20–40% of sector points |
| `Booking` | 25,000 | Seat on a flight |
| `SectorEarning` | 37,500 | Points earned on one sector of a booking |
| `PointTransaction` | 5,003, or 5,004 after the test redemption | Ledger: Earned, Redeemed, Bonus, Expired |

Checks that are enforced: gender `M`/`F`/`O`, family proportion between 0.20 and 0.40, seat class `Economy`/`Business`/`First`, booking status `Confirmed`/`Cancelled`/`Completed`/`Pending`, and transaction type `Earned`/`Redeemed`/`Bonus`/`Expired`.

## Stored procedure

`sp_RedeemPointsForFlight(@FlyerID, @SectorID, @SeatClass)` looks up `FreeFlightCost`, rejects a missing flyer, an inactive account, or an insufficient balance, then in one transaction subtracts `TotalPoints` and inserts a negative `Redeemed` row.

Rejections use `PRINT` and `RETURN`. They do not use `RAISERROR`, so the Node API cannot read that message. The API compares the balance before and after the call.

## Design notes left unchanged

These are properties of the original script. They were not "fixed" here, because changing them would change the dataset and the required queries.

**Family bookings.** A family booking stores a `FamilyMemberID`, but the seed picks that id independently of the booking's flyer. The foreign key only checks that the family row exists. It does not check that the relative belongs to that flyer.

**Flights and sectors.** A flight has its own origin and destination cities. `FlightSector` attaches sectors with a separate formula. Those sectors are not required to match the flight's cities.

**Three point stores.** `FrequentFlyer.TotalPoints`, `PointTransaction`, and `SectorEarning` are loaded separately. The balance is not maintained as the sum of the ledger. Flyer 1 is explicitly set to 150,000 and then reduced by the test redemption.

**Free-flight prices.** `FreeFlightCost` is copied from each sector's redemption columns at seed time, so they match after a fresh run. Nothing updates `FreeFlightCost` if a sector price changes later.

**Expiration query.** Query 1 sums original `Earned` and `Bonus` amounts whose `ExpiryDate` falls in the next three months. It does not subtract points already redeemed. Expired points are the absolute value of the sum of `Expired` rows.

**Indexes.** Primary keys and the unique columns (email, area name, IATA code) are indexed. Foreign keys are not. Large joins on `Booking` and `SectorEarning` will scan more than they would with foreign-key indexes.

**Other missing checks.** Origin and destination can be the same city. Arrival is not required to be after departure. A flight number is not unique per airline. `FlightSector` does not require a unique sequence per flight.
