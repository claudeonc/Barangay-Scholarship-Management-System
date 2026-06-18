const { execSync } = require('child_process');
try {
  const result = execSync('node node_modules/prisma/build/index.js generate', {
    cwd: __dirname,
    stdio: 'inherit'
  });
  console.log('Prisma generate completed successfully!');
} catch (err) {
  console.error('Prisma generate failed:', err.message);
}
