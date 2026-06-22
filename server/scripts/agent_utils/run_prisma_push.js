const { execSync } = require('child_process');
try {
  const result = execSync('node node_modules/prisma/build/index.js db push --accept-data-loss', {
    cwd: __dirname,
    stdio: 'inherit'
  });
  console.log('Prisma db push completed successfully!');
} catch (err) {
  console.error('Prisma db push failed:', err.message);
}
