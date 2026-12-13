import { createApp } from './app';
import { loadConfig } from './config';
import { openDatabase } from './db';

const config = loadConfig();
const app = createApp({ db: openDatabase(config.databaseFile), config });
app.listen(config.port, () => console.log(`Ticket API listening on http://localhost:${config.port}`));
