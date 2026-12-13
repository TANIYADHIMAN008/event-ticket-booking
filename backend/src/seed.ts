import { createServices } from './app';
import { loadConfig } from './config';
import { openDatabase } from './db';

/** Creates an admin, a demo user and a handful of upcoming events. Safe to re-run. */
async function main() {
  const config = loadConfig();
  const db = openDatabase(config.databaseFile);
  const { auth, events } = createServices({ db, config });

  const people = [
    { name: 'Admin', email: 'admin@example.com', password: 'Admin@12345' },
    { name: 'Demo User', email: 'user@example.com', password: 'User@12345' },
  ];
  for (const p of people) await auth.register(p).catch(() => console.log(`${p.email} already exists`));

  const inDays = (d: number, hour = 19) => {
    const t = new Date();
    t.setDate(t.getDate() + d);
    t.setHours(hour, 0, 0, 0);
    return t.toISOString();
  };
  const samples = [
    { code: 'CON-001', name: 'Neon Harbor Live', venue: 'Skyline Arena', category: 'concert', dateTime: inDays(7), price: 59.5, seatsAvailable: 120 },
    { code: 'CNF-101', name: 'DevSummit 2027', venue: 'Convention Center Hall A', category: 'conference', dateTime: inDays(21, 9), price: 199, seatsAvailable: 300 },
    { code: 'SPT-220', name: 'City Derby: Rovers vs United', venue: 'Riverside Stadium', category: 'sports', dateTime: inDays(10, 16), price: 35, seatsAvailable: 8 },
    { code: 'THR-042', name: 'The Glass Menagerie', venue: 'Old Town Theatre', category: 'theatre', dateTime: inDays(14, 20), price: 45, seatsAvailable: 60 },
    { code: 'CON-002', name: 'Midnight Jazz Sessions', venue: 'The Blue Room', category: 'concert', dateTime: inDays(3, 21), price: 25, seatsAvailable: 40 },
    { code: 'CNF-102', name: 'Product Design Week', venue: 'Innovation Hub', category: 'conference', dateTime: inDays(35, 10), price: 120, seatsAvailable: 150 },
  ];
  for (const s of samples) {
    try {
      events.create(s);
    } catch {
      console.log(`${s.code} already exists`);
    }
  }
  console.log('Seeded. Admin: admin@example.com / Admin@12345 — User: user@example.com / User@12345');
}

main();
