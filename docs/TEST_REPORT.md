# Test report

Generated 2026-12-13 with `npm run test:coverage` (backend) and `npm test` (frontend).

## Backend (Jest + Supertest on SQLite)
```
PASS tests/search.test.ts
PASS tests/events.test.ts
PASS tests/booking.test.ts
PASS tests/auth.test.ts
--------------------|---------|----------|---------|---------|-------------------
File                | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
--------------------|---------|----------|---------|---------|-------------------
All files           |   97.23 |    92.74 |   96.29 |   98.13 |                   
 src                |   96.84 |       88 |    91.3 |     100 |                   
  app.ts            |   93.75 |        0 |      50 |     100 | 23                
  db.ts             |   91.66 |       50 |     100 |     100 | 44                
  errors.ts         |     100 |       50 |     100 |     100 | 15                
  validation.ts     |     100 |      100 |     100 |     100 |                   
 src/middleware     |   94.28 |    83.33 |     100 |   92.59 |                   
  auth.ts           |     100 |      100 |     100 |     100 |                   
  errorHandler.ts   |   88.23 |       70 |     100 |   84.61 | 19-20             
 src/routes         |     100 |      100 |     100 |     100 |                   
  authRoutes.ts     |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts  |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts    |     100 |      100 |     100 |     100 |                   
  helpers.ts        |     100 |      100 |     100 |     100 |                   
 src/services       |   97.18 |     96.1 |   97.05 |   97.41 |                   
  authService.ts    |     100 |      100 |     100 |     100 |                   
  bookingService.ts |     100 |      100 |     100 |     100 |                   
  eventService.ts   |   94.44 |    94.11 |   94.11 |   94.82 | 58,120,152        
--------------------|---------|----------|---------|---------|-------------------
=============================== Coverage summary ===============================
Statements   : 97.23% ( 317/326 )
Branches     : 92.74% ( 115/124 )
Functions    : 96.29% ( 78/81 )
Lines        : 98.13% ( 263/268 )
================================================================================
Test Suites: 4 passed, 4 total
Tests:       73 passed, 73 total
Snapshots:   0 total
Time:        4.768 s, estimated 10 s
Ran all test suites.
```

## Frontend (Vitest + Testing Library)
```
 RUN  v5.1.2 /home/claude/event-ticket-booking/frontend
 ✓ src/test/BookModal.test.tsx (3 tests) 239ms
 ✓ src/test/EventCard.test.tsx (3 tests) 117ms
 ✓ src/test/utils.test.ts (6 tests) 6ms
 Test Files  3 passed (3)
      Tests  12 passed (12)
   Start at  13:20:04
   Duration  4.29s (environment 68%, setup 16%, tests 10%, import 5%, transform 1%, worker 1%)
Environment  jsdom was created 3 times · 2.55s total, 68% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments
```
