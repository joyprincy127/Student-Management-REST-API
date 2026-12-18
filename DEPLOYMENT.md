# Deployment Guide — Render + MongoDB Atlas

This guide explains how to deploy the **Student Management REST API** (`student-api`) and its **React** frontend publicly using **Render** (free tier) and **MongoDB Atlas** (free M0 tier).

---

## Pre-Deployment Checklist

Before pushing to GitHub, verify:
- `.env` is listed in `.gitignore` and **never** committed.
- No database passwords or JWT secrets appear in any committed source file.
- `student-api/package.json` has `"start": "node server.js"`.
- `student-api/server.js` uses `process.env.PORT || 3001`, `process.env.MONGODB_URI`, and `process.env.CORS_ORIGIN`.
- `student-api/frontend/src/api/studentService.js` uses `import.meta.env.VITE_API_URL`.

---

## Step 1: Push Your Code to GitHub

1. Create a new repository on GitHub (e.g. `student-management-api`).
2. From your project folder, initialize Git and push (verify `.env` is NOT listed in `git status`):
   ```bash
   git init
   git status
   git add .
   git commit -m "Prepare Student Management API and React frontend for deployment"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

---

## Step 2: Configure MongoDB Atlas Network Access

Render servers connect from dynamic IP addresses, so Atlas must allow connections from Render:
1. Open [MongoDB Atlas](https://cloud.mongodb.com) → **Network Access**.
2. Click **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`) → **Confirm**.
3. Copy your `MONGODB_URI` connection string (with your database user password and `/student_api` database name).

---

## Step 3: Deploy the Express Backend on Render (Web Service)

1. Log in to [Render](https://render.com) → click **New +** → **Web Service**.
2. Connect your GitHub repository.
3. Configure the service settings:
   - **Name**: `student-api-backend` (or any unique name)
   - **Root Directory**: `student-api` *(leave blank if `server.js` is at the repo root)*
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
4. Add **Environment Variables** under the **Environment** tab:
   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/student_api?retryWrites=true&w=majority` |
   | `JWT_SECRET` | *(generate a strong random 32+ char string)* |
   | `JWT_REFRESH_SECRET` | *(generate a different strong random 32+ char string)* |
   | `JWT_EXPIRES_IN` | `7d` |
   | `JWT_REFRESH_EXPIRES_IN` | `30d` |
   | `CORS_ORIGIN` | `http://localhost:5173` *(update with your Render frontend URL in Step 5)* |
5. Click **Create Web Service** and wait for the deploy to finish.
6. Verify your live backend health endpoint in a browser:
   ```text
   https://<your-backend-service>.onrender.com/health
   ```
   Expected response: `{"status":"ok"}`.

---

## Step 4: Deploy the React Frontend on Render (Static Site)

1. On Render, click **New +** → **Static Site**.
2. Select the same GitHub repository.
3. Configure the static site settings:
   - **Name**: `student-api-frontend`
   - **Root Directory**: `student-api/frontend` *(or `frontend` if `student-api` is your repo root)*
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Add **Environment Variable**:
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://<your-backend-service>.onrender.com/api` |
5. Click **Create Static Site** and wait for the build to finish.
6. Copy your live frontend URL (e.g. `https://student-api-frontend.onrender.com`).

---

## Step 5: Link Frontend URL in Backend CORS

1. Go back to your Render **Backend Web Service** → **Environment**.
2. Update `CORS_ORIGIN` to your live Render frontend URL (no trailing slash):
   ```text
   https://student-api-frontend.onrender.com
   ```
   *(You can also include localhost if needed: `https://student-api-frontend.onrender.com,http://localhost:5173`)*
3. Save changes — Render will automatically redeploy the backend with the updated CORS origin.

---

## Step 6: Verify the Deployed Application

1. Open `https://student-api-frontend.onrender.com` in your browser.
2. Register a new account or sign in (note: Render free-tier web services sleep after 15 minutes of inactivity, so the first request may take ~30–50 seconds to wake up).
3. Add, search, sort, edit, and delete a student record, then confirm the document appears in your MongoDB Atlas **Collections** view.
