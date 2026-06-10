cd "C:\Users\vizib\OneDrive\Documents\AI-Powered-Power-Outage-Incident-Reporting-System\backend\service-registry"
mvn spring-boot:run

cd "C:\Users\vizib\OneDrive\Documents\AI-Powered-Power-Outage-Incident-Reporting-System\backend\api-gateway"
mvn spring-boot:run

cd "C:\Users\vizib\OneDrive\Documents\AI-Powered-Power-Outage-Incident-Reporting-System\backend\auth-service"
$env:AUTH_DB_HOST="localhost"
$env:AUTH_DB_PORT="5432"
$env:AUTH_DB_NAME="powergrid_auth"
$env:AUTH_DB_USERNAME="postgres"
$env:AUTH_DB_PASSWORD="12345"
mvn spring-boot:run

cd "C:\Users\vizib\OneDrive\Documents\AI-Powered-Power-Outage-Incident-Reporting-System\backend\incident-service"
$env:INCIDENT_DB_HOST="localhost"
$env:INCIDENT_DB_PORT="5432"
$env:INCIDENT_DB_NAME="powergrid_incident"
$env:INCIDENT_DB_USERNAME="postgres"
$env:INCIDENT_DB_PASSWORD="12345"
mvn spring-boot:run



cd "C:\Users\vizib\OneDrive\Documents\AI-Powered-Power-Outage-Incident-Reporting-System\backend\ai-service"
python -m uvicorn app.main:app --reload --port 8090

cd "C:\Users\vizib\OneDrive\Documents\AI-Powered-Power-Outage-Incident-Reporting-System\PowerGrid-FRONTEND"
npm run dev




$env:MAIL_ENABLED="true"
$env:MAIL_HOST="smtp.gmail.com"
$env:MAIL_PORT="587"
$env:MAIL_USERNAME="vizibyose@gmail.com"
$env:MAIL_PASSWORD="ryqyjmtoqlhvkibv"
$env:MAIL_FROM="vizibyose@gmail.com"
$env:MAIL_FROM_NAME="PowerGrid"
$env:AUTH_USERS_ENDPOINT="http://localhost:8080/api/v1/auth/users"
mvn spring-boot:run