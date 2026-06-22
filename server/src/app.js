const express = require('express');
const cors = require('cors');

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL ? process.env.FRONTEND_URL.replace(/\/$/, '') : null
].filter(Boolean);

// Middlewares
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const trimAndSanitizeMiddleware = require('./middlewares/trim.middleware');
app.use(trimAndSanitizeMiddleware);

// Basic Health Check Route
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Server is running' });
});

app.get('/api/seed-superadmin', async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');
    const prisma = require('./config/db');
    const existing = await prisma.user.findUnique({ where: { email: 'SuperAdmin' } });
    if (!existing) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('SuperAdmin@628', salt);
      const user = await prisma.user.create({
        data: {
          email: 'SuperAdmin',
          password: hashedPassword,
          plainPassword: 'SuperAdmin@628',
          role: 'SUPER_ADMIN',
          isActive: true,
          isEmailVerified: true,
          profile: {
            create: {
              firstName: 'Super',
              lastName: 'Admin'
            }
          }
        }
      });
      res.json({ success: true, message: 'Super Admin created successfully', user });
    } else {
      const updatedExisting = await prisma.user.update({
        where: { email: 'SuperAdmin' },
        data: { isEmailVerified: true }
      });
      res.json({ success: true, message: 'Super Admin already exists and is now verified', user: updatedExisting });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Feature routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/profile', require('./routes/profile.routes'));
app.use('/api/scholarships', require('./routes/scholarship.routes'));
app.use('/api/applications', require('./routes/application.routes'));
app.use('/api/reviews', require('./routes/review.routes'));
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/grades', require('./routes/grade.routes'));
app.use('/api/announcements', require('./routes/announcement.routes'));
app.use('/api/export', require('./routes/export.routes'));
app.use('/api/superadmin', require('./routes/superadmin.routes'));
app.use('/api/system', require('./routes/system.routes'));
app.use('/api/applicant/disbursements', require('./routes/applicant.disbursement.routes'));

app.get('/api/db-push', (req, res) => {
  try {
    const { execSync } = require('child_process');
    const output = execSync('npx prisma db push --accept-data-loss').toString();
    res.send(`<pre>DB Push Success:\n${output}</pre>`);
  } catch (err) {
    res.send(`<pre>DB Push Error:\n${err.message}\n${err.stdout ? err.stdout.toString() : ''}\n${err.stderr ? err.stderr.toString() : ''}</pre>`);
  }
});

// Serve static files from uploads directory
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Global Error Handler placeholder
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

module.exports = app;
