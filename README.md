# Student Management REST API (BASDLI507 Lab Program 7)

Full-stack Student Management System built with **Node.js**, **Express.js**, **MongoDB/Mongoose**, **JWT Authentication**, and a **React** frontend.

## Project Structure

```text
student-api/
├── server.js                  # Express app, Helmet, CORS, /health, error middleware
├── .env                       # Local environment variables (not for production secrets)
├── .env.example               # Template environment variables
├── package.json               # Backend dependencies and scripts
├── seed.js                    # Sample student & demo user seed script
├── test-api.js                # Automated end-to-end API test suite
├── models/
│   ├── Student.js             # Mongoose Student schema
│   └── User.js                # Mongoose User schema with bcrypt hashing
├── middleware/
│   └── authMiddleware.js      # JWT Bearer token verification
├── routes/
│   ├── authRoutes.js          # Register, login, refresh token, profile
│   └── studentRoutes.js       # Protected CRUD + pagination, search, sorting
└── frontend/                  # React + Vite frontend application
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/studentService.js
        ├── components/
        │   ├── LoginForm.jsx
        │   ├── StudentForm.jsx
        │   └── StudentList.jsx
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

## Prerequisites

- **Node.js** (v18+ recommended)
- **MongoDB** (Local MongoDB Community Server OR MongoDB Atlas cluster)

## Setup & Installation

### 1. Configure Environment Variables

Copy `.env.example` to `.env` inside `student-api/` and update `MONGODB_URI` and JWT secrets:

```env
PORT=3001
MONGODB_URI=mongodb://127.0.0.1:27017/student_api
JWT_SECRET=your_jwt_secret_key_here
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_here
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d
CORS_ORIGIN=http://localhost:5173
```

For **MongoDB Atlas**, use your connection string:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/student_api?retryWrites=true&w=majority
```

### 2. Install Backend Dependencies

```bash
cd student-api
npm install
```

### 3. Seed Sample Data (Optional)

```bash
npm run seed
```
This creates a demo user (`meera@ait.edu` / `Password123!`) and 12 sample student records.

### 4. Start the Backend Server

```bash
npm start
```
> **No local MongoDB installed?** You can run the backend with a temporary in-memory MongoDB instance for testing:
> ```bash
> npm run dev:memory
> ```

### 5. Install & Start the React Frontend

In a second terminal:
```bash
cd student-api/frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Running Automated API Tests

```bash
cd student-api
npm run test:api
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | Public | Server health check (`{"status":"ok"}`) |
| POST | `/api/auth/register` | Public | Register user & receive JWT |
| POST | `/api/auth/login` | Public | Login & receive JWT (7d) + refreshToken |
| POST | `/api/auth/refresh` | Public | Issue new JWT using refreshToken |
| GET | `/api/auth/me` | Bearer JWT | Get logged-in user profile |
| GET | `/api/students` | Bearer JWT | List students (`?page=1&limit=10&search=&sort=`) |
| GET | `/api/students/:id` | Bearer JWT | Get single student by ID |
| POST | `/api/students` | Bearer JWT | Create new student |
| PUT | `/api/students/:id` | Bearer JWT | Full update of student |
| PATCH | `/api/students/:id` | Bearer JWT | Partial update of student |
| DELETE | `/api/students/:id` | Bearer JWT | Delete student (204 No Content) |
