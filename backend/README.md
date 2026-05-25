# PowerGrid Backend Microservices

This backend uses Spring Boot microservices so failures in one service do not stop the entire system.

## How you run this project

| What you want | What to use | Docker Desktop? |
|---------------|-------------|-----------------|
| **Daily development (recommended)** | Maven + local PostgreSQL — see [Run locally](#run-locally-maven--postgresql) below | **Not needed** |
| **Deploy / demo / production** | `docker compose` — see [Docker deployment](#docker-deployment-optional) below | Needed on the **server**, not on your dev PC |

Docker files are for **packaging and deployment only**. For normal coding, run services with Maven and local PostgreSQL.

---

## Services

- `service-registry` (Eureka): service discovery
- `api-gateway`: single entry point for frontend (`:8080`)
- `auth-service`: users, login, roles
- `incident-service`: incidents, operations, AI proxy
- `ai-service`: classification, predictive, RCA, assistant (`:8090`)

## Databases

- Auth: `powergrid_auth` — local `localhost:5432`, Docker host port `5433`
- Incident: `powergrid_incident` — local `localhost:5432`, Docker host port `5434`

Default user/password: `postgres` / `postgres`

---

## Run locally (Maven + PostgreSQL)

1. Create both databases in local PostgreSQL.
2. **Train AI models (one-time, requires Python 3.11+):**

```bash
cd ai-service
pip install -r requirements.txt
python scripts/ensure_models.py
```

Without trained models, ai-service uses heuristics (app still works).

3. Start in order (separate terminals):

| Order | Service | Command |
|-------|---------|---------|
| 1 | Registry | `cd service-registry && mvn spring-boot:run` |
| 2 | Auth | `cd auth-service && mvn spring-boot:run` |
| 3 | Incident | `cd incident-service && mvn spring-boot:run` |
| 4 | Gateway | `cd api-gateway && mvn spring-boot:run` |
| 5 | AI | `cd ai-service && uvicorn app.main:app --reload --port 8090` |

### Verify

- Eureka: `http://localhost:8761`
- Gateway health: `http://localhost:8080/api/v1/auth/health`, `http://localhost:8080/api/v1/incidents/health`
- AI: `http://localhost:8090/api/v1/ai/health`
- AI model status: `http://localhost:8080/api/v1/operations/ai/model-status`

### Operations + AI API (via gateway)

| Endpoint | Purpose |
|----------|---------|
| `GET /api/v1/operations/ai/classification` | AI classification queue |
| `POST /api/v1/operations/ai/classification/override` | Save override |
| `GET /api/v1/operations/predictive` | Predictive analytics |
| `GET /api/v1/operations/ai/assistant-summary` | Ops assistant summary |
| `GET /api/v1/operations/ai/model-status` | ML model status |
| `GET /api/v1/operations/rca?incidentId=` | Root cause analysis |
| `GET /api/v1/operations/resources` | Teams / vehicles / dispatch |

Direct AI routes (optional): `GET/POST /api/v1/ai/**` — gateway uses `AI_SERVICE_URI` (default `http://localhost:8090`).

### Environment (local)

See `.env.example` for Docker variables. Local defaults are in each service `application.yml`:

- `AI_ENABLED=true`, `AI_SERVICE_URL=http://localhost:8090`

#### Gmail / Google App Password (email)

Both `auth-service` and `incident-service` load SMTP credentials from a **local properties file** (not Windows global env vars):

1. Copy `application-local.yml.example` to `application-local.yml` in each service:
   - `auth-service/src/main/resources/application-local.yml`
   - `incident-service/src/main/resources/application-local.yml`
2. Set `spring.mail.username`, `spring.mail.password`, and the `app.*.from` fields.
   - Use a [Google App Password](https://myaccount.google.com/apppasswords), **not** your regular Gmail password.
3. `application-local.yml` is gitignored — it stays on your machine only.
4. Run services normally: `mvn spring-boot:run` (no `load-env.ps1` needed).

To copy from existing Windows env vars once:

```powershell
cd backend
.\scripts\migrate-mail-to-local-yml.ps1
```

**Docker** still uses `backend/.env` for `MAIL_PASSWORD`.

---

## Docker deployment (optional)

From `backend/`:

```bash
docker compose up -d --build
```

Copy `.env.example` to `.env` and set `MAIL_PASSWORD` if you need email.

**Build note:** Run `python scripts/ensure_models.py` before `docker compose build` if you want trained models inside the AI image (`data/models/*.joblib`).

---

## Important

Manager role is merged into administrator in this backend model.
