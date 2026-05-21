# PowerGrid — AI-Powered Outage Incident Reporting

Full-stack microservices app: React frontend, Spring Boot backend, Python AI service.

## Quick start (local development — no Docker Desktop)

### 1. PostgreSQL

Create databases on local PostgreSQL (`localhost:5432`):

- `powergrid_auth`
- `powergrid_incident`

Default credentials: `postgres` / `postgres` (change in service `application.yml` if needed).

### 2. AI models (one-time)

**Python 3.12** is installed at `%LOCALAPPDATA%\Programs\Python\Python312\`.

In a **new** PowerShell window (from project folder):

```powershell
.\backend\ai-service\scripts\setup-ai-once.ps1
```

That installs packages and trains models once (~2–5 min). You never repeat this unless you delete `backend\ai-service\data\models\`.

### 3. Backend (5 terminals)

From `backend/`:

```powershell
cd service-registry && mvn spring-boot:run
cd auth-service && mvn spring-boot:run
cd incident-service && mvn spring-boot:run
cd api-gateway && mvn spring-boot:run
cd ai-service && uvicorn app.main:app --reload --port 8090
```

### 4. Frontend

```powershell
cd PowerGrid-FRONTEND
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. API gateway: `http://localhost:8080`.

## Docker deployment (optional)

For servers/CI only — not required for daily coding. See [backend/README.md](backend/README.md).

```powershell
cd backend
docker compose up -d --build
```

## Project layout

| Path | Role |
|------|------|
| `PowerGrid-FRONTEND/` | React + Vite UI |
| `backend/auth-service/` | Users, roles, login |
| `backend/incident-service/` | Incidents, operations, AI proxy |
| `backend/api-gateway/` | Single API entry (`:8080`) |
| `backend/service-registry/` | Eureka (`:8761`) |
| `backend/ai-service/` | Classification, predictive, RCA (`:8090`) |

## AI features

- **Classification** — `/classification`
- **Predictive analytics** — `/predictive`
- **Root cause analysis** — `/rca`

Frontend calls `/api/v1/operations/*`; incident-service forwards to ai-service when `AI_ENABLED=true` and port `8090` is up.

Train models: `backend/ai-service/scripts/train_models.py` (dataset: `PowerGrid-FRONTEND/data/ml/synthetic_reg_powergrid_training.csv`).
