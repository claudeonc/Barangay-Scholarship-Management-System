# Barangay Scholarship Management System
## Overview
This is a web-based scholarship management system designed to streamline the scholarship application and review process for a local government barangay. The system allows barangay officials to manage scholarship programs, upload supporting documents, and review applications submitted by residents.

## Features

### 🏢 Barangay Admin Dashboard
- **Manage Scholarships**: Create, edit, and manage scholarship programs including details like slots, allowance amount, and requirements.
- **Review Applications**: View and evaluate submitted applications.
- **Track Status**: Monitor application statuses (Pending, Approved, Rejected).
- **User Management**: Manage applications for residents.

### 👤 Resident/Applicant Portal
- **View Scholarships**: Browse available scholarship programs.
- **Submit Applications**: Fill out and submit scholarship applications with required documents.
- **Track Status**: Monitor the status of submitted applications.
- **Manage Profile**: Update personal information and academic records.

## Tech Stack
- **Frontend**: React, Vite
- **Backend**: Node.js, Express
- **Database**: PostgreSQL
- **ORM**: Prisma

## Deployment

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn
- Vercel CLI (for deployment)

### Backend Setup
1. Navigate to the server directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up the database:
   ```bash
   npx prisma migrate dev --name init
   ```

4. Start the server:
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:5000`.

### Frontend Setup
1. Navigate to the client directory:
   ```bash
   cd client
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   - Create a `.env` file in the `client` directory.
   - Add the backend API URL:
     ```env
     VITE_API_URL=http://localhost:5000
     ```

4. Start the development server:
   ```bash
   npm run dev
   ```

The frontend will be available on `http://localhost:5173`.

## Deployment to Vercel

### 1. Configure Vercel
Run the Vercel plugin to configure your project:
```bash
npx plugins add vercel/vercel-plugin
```
Follow the prompts to set up your project.

### 2. Add vercel.json
Create a `vercel.json` file in the `client` directory with the following content to handle client-side routing:
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### 3. Deploy
```bash
npm run build  # Build the client
npx vercel deploy  # Deploy to Vercel
```

## Project Structure
```
/client             # React frontend
├── src/
│   ├── components/    # React components
│   ├── pages/         # Page components (auth, admin, resident)
│   ├── hooks/         # Custom React hooks
│   ├── api/           # API client configuration
│   └── assets/        # Static assets
├── public/            # Public assets
└── vercel.json         # Vercel deployment configuration

/server             # Node.js/Express backend
├── src/
│   ├── config/        # Configuration (database)
│   ├── controllers/   # Route controllers
│   ├── middlewares/   # Middleware
│   ├── routes/        # API routes
│   ├── utils/         # Utility functions
│   └── prisma/        # Prisma ORM
├── prisma/            # Database schema and migrations
└── .env               # Environment variables
```
