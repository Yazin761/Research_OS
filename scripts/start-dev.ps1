# Start Research OS locally (Phase 4) — run from repo root in separate terminals or use this for Docker infra only.

Write-Host "Starting Chroma + Redis..."
docker compose -f infra/docker-compose.yml up -d

Write-Host ""
Write-Host "Next, open 3 more terminals:"
Write-Host "  1) Backend:  cd backend; .\.venv\Scripts\activate; `$env:PYTHONPATH='.'; uvicorn app.main:app --reload --port 8000"
Write-Host "  2) Worker:   cd backend; .\.venv\Scripts\activate; `$env:PYTHONPATH='.'; python -m app.tasks.worker"
Write-Host "  3) Frontend: cd frontend; npm run dev"
Write-Host ""
Write-Host "Then open http://localhost:3000/register"
Write-Host "Run DB migration first: postgres/migrate_phase4.sql in Supabase"
Write-Host "Add env vars from env.phase4.additions.txt to your .env"
