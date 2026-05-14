# PowerGrid Backend Microservices

This backend uses Spring Boot microservices so failures in one service do not stop the entire system.

## Services

- `service-registry` (Eureka): service discovery
- `api-gateway`: single entry point for frontend
- `auth-service`: user registration/login and role handling
- `incident-service`: outage/incident reporting and tracking

## Architecture

Frontend -> API Gateway -> Microservices (Auth, Incident)  
Microservices register with Eureka (`service-registry`).

## Databases

Each service has its own PostgreSQL database:

- Auth DB: `powergrid_auth` (`localhost:5433`)
- Incident DB: `powergrid_incident` (`localhost:5434`)

This isolation improves resilience and avoids cross-service DB coupling.

## Option A: Run with Maven + Local PostgreSQL (No Docker)

Use pgAdmin to create these databases on your local PostgreSQL instance:

- `powergrid_auth`
- `powergrid_incident`

Default connection used by services:

- Host: `localhost`
- Port: `5432`
- Username: `postgres`
- Password: `postgres` (change in `application.yml` if different)

### Start services (4 terminals)

1) Service Registry

```bash
cd service-registry
mvn spring-boot:run
```

2) Auth Service

```bash
cd auth-service
mvn spring-boot:run
```

3) Incident Service

```bash
cd incident-service
mvn spring-boot:run
```

4) API Gateway

```bash
cd api-gateway
mvn spring-boot:run
```

### Verify quickly

- Eureka UI: `http://localhost:8761`
- Gateway health routes:
  - `http://localhost:8080/api/v1/auth/health`
  - `http://localhost:8080/api/v1/incidents/health`

## Option B: Run Full Stack with Docker

From `backend/`:

```bash
docker compose up -d --build
```

This starts:

- Service Registry: `http://localhost:8761`
- API Gateway: `http://localhost:8080`
- Auth Service: `http://localhost:8081`
- Incident Service: `http://localhost:8082`
- Auth PostgreSQL: `localhost:5433`
- Incident PostgreSQL: `localhost:5434`
- pgAdmin: `http://localhost:5050`

Stop everything:

```bash
docker compose down
```

Reset all DB volumes:

```bash
docker compose down -v
```

### pgAdmin Login

- Email: `admin@powergrid.local`
- Password: `admin123`

### pgAdmin Server Setup

Inside pgAdmin, add two servers:

1. Auth DB
   - Host: `auth-db`
   - Port: `5432`
   - Database: `powergrid_auth`
   - Username: `postgres`
   - Password: `postgres`

2. Incident DB
   - Host: `incident-db`
   - Port: `5432`
   - Database: `powergrid_incident`
   - Username: `postgres`
   - Password: `postgres`

## Option C: Run Databases only (Docker)

```bash
docker compose up -d auth-db incident-db pgadmin
```

If you prefer pgAdmin/manual setup without Dockerized apps, create both databases and run services via Maven.

## Run Order

1. Start `service-registry`
2. Start `auth-service` and `incident-service`
3. Start `api-gateway`

## API Access (through gateway)

- `http://localhost:8080/api/v1/auth/**`
- `http://localhost:8080/api/v1/incidents/**`

## Maven Run Commands

From each module folder:

```bash
mvn spring-boot:run
```

## Important

Manager role is merged into administrator in this backend model.
