import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { startScheduler } from './jobs/scheduler';

process.on('uncaughtException', (err: Error) => {
  console.error('Uncaught Exception, Shutting Down!', err);
  process.exit(1);
});

const port = process.env.PORT || 3000;

if (require.main === module) {
  const server = app.listen(port, () => {
    console.log(`Aurum server is running on http://localhost:${port}`);
  });

  startScheduler();

  process.on('unhandledRejection', (err: Error) => {
    console.error('Unhandled Rejection, Shutting Down!', err);
    server.close(() => {
      process.exit(1);
    });
  });
}

export default app;
