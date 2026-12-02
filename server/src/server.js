import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { seedCatalog } from './seed/catalogSeed.js';
import { ensureDemoUser } from './seed/demoUser.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    const { mode, dbPath } = await connectDB(process.env.MONGO_URI);
    await seedCatalog();
    await ensureDemoUser();
    console.log(
      mode === 'embedded-wiredtiger'
        ? `Local persistent MongoDB (WiredTiger) started at ${dbPath}`
        : 'External MongoDB connected and catalog/demo seed verified.'
    );

    const server = app.listen(PORT, () => {
      console.log(`VerdantFit API listening on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
