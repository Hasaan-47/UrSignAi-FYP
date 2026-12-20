# Deploying UrSignAI Backend to Hugging Face Spaces (100% Free — 16 GB RAM)

1. Go to https://huggingface.co/new-space
2. Space name: `ursignai-api` (or any name you like)
3. Select **SDK → Docker** (Blank template), **Hardware → CPU basic (2 vCPU · 16 GB RAM · Free)**, Visibility **Public**.
4. In the Space's **Settings → Variables and secrets**, add these **Secrets** (copy values from `backend/.env`):
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (e.g. `gemini-flash-lite-latest`)
   - `APP_ENV` = `production`
   - `DEBUG` = `false`
5. Upload/push the contents of `backend/` (`Dockerfile`, `.dockerignore`, `requirements.txt`, `app/`) to the Space repo, and ensure the Space `README.md` starts with:

```yaml
---
title: UrSignAI API
emoji: 🤟
colorFrom: green
colorTo: indigo
sdk: docker
app_port: 7860
---
```

6. Once the Space shows **Running**, test `https://<your-hf-username>-ursignai-api.hf.space/health`.
7. Use `https://<your-hf-username>-ursignai-api.hf.space` as `EXPO_PUBLIC_API_URL` in Vercel!
