require('dotenv').config();

const app = require('./src/app');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  // Start automated background jobs
  const { startCleanupJob } = require('./src/utils/cleanup');
  startCleanupJob();
});

const prisma = require('./src/config/db');

// Graceful shutdown
const shutdown = async () => {
  console.info('Graceful shutdown initiated.');
  await prisma.$disconnect();
  server.close(() => {
    console.log('Http server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// For nodemon restarts
process.once('SIGUSR2', async () => {
  await prisma.$disconnect();
  process.kill(process.pid, 'SIGUSR2');
});
