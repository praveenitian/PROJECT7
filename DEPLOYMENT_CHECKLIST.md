# 🚀 Production Deployment Checklist — Resume Analyser

Deploy the three services in this exact order so each service receives the live URL of the previous one.

---

## 1. MongoDB Atlas (Database)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Network Access**, allow `0.0.0.0/0` (required for Render's dynamic outbound IPs).
3. Under **Database Access**, create a DB user and copy the connection string:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/resume-copilot
   ```

---

## 2. Python ML Service → Hugging Face Spaces (Docker)
1. Create a new Space on [Hugging Face Spaces](https://huggingface.co/spaces):
   - **SDK**: `Docker` (Blank)
   - **Hardware**: `CPU basic (16 GB RAM)` — Free
   - **Visibility**: Public (or Private)
2. Push the contents of `backend-services/python-ml/` to your Space repository (`Dockerfile`, `.dockerignore`, `main.py`, `requirements.txt`, `api/`, `models/`, `services/`).
3. Wait for the Docker build to finish and verify Swagger docs are live:
   ```
   https://<your-hf-username>-<your-space-name>.hf.space/docs
   ```

---

## 3. Node.js API Gateway → Render (Free Web Service)
1. Create a new **Web Service** on [Render](https://render.com) connected to your GitHub repo.
2. **Service Settings**:
   - **Root Directory**: `backend-services/node-gateway`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. **Environment Variables**:
   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | Your MongoDB Atlas connection string |
   | `JWT_SECRET` | Strong random secret string |
   | `GEMINI_API_KEY` | Your Google Gemini API key |
   | `EMAIL_USER` | Your Gmail address |
   | `EMAIL_PASS` | Your 16-character Gmail App Password |
   | `PYTHON_SERVICE_URL` | `https://<your-hf-username>-<your-space-name>.hf.space` *(no trailing slash)* |
   | `FRONTEND_URL` | Add after Step 4 (e.g., `https://resume-analyser.vercel.app`) |
4. Verify live health endpoint:
   ```
   https://<your-render-service>.onrender.com/api/health
   ```

---

## 4. React Frontend → Vercel
1. Import your GitHub repo on [Vercel](https://vercel.com) (or run `npx vercel --prod` inside `frontend/`).
2. **Project Settings**:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. **Environment Variables**:
   | Key | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://<your-render-service>.onrender.com/api` |
4. Deploy, copy your live Vercel URL (e.g., `https://resume-analyser.vercel.app`), and **update `FRONTEND_URL` in Render** so CORS allows your live frontend!
