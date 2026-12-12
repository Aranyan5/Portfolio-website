import 'dotenv/config';
import { createApp } from './app.js';
import { jwtSecret } from './auth.js';
import { connectToDatabase } from './db.js';

const port = Number(process.env.PORT || 4000);
process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/aranyan_portfolio';

async function main() {
  jwtSecret(); // fail fast with a clear message if misconfigured
  await connectToDatabase();
  console.log('Connected to MongoDB');
  const app = createApp();
  app.listen(port, () => console.log(`Portfolio API listening on http://localhost:${port}`));
}

main().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  console.error('Check MONGODB_URI / JWT_SECRET in server/.env (see server/.env.example).');
  process.exit(1);
});
