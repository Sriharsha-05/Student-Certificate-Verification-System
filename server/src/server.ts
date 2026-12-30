import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { seedInitialAccounts } from './scripts/seed';

async function bootstrap() {
  await connectDatabase();

  if (env.SEED_DEMO_DATA && env.NODE_ENV !== 'production') {
    await seedInitialAccounts();
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(
      `[SERVER] CertiChain API running on http://localhost:${env.PORT} (${env.NODE_ENV})`,
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`[SERVER] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  console.error('[SERVER] Fatal startup error:', error);
  process.exit(1);
});
