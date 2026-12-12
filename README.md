# EV Bike Showroom AI

A full-stack EV motorcycle and scooter showroom with inventory, comparison, test rides,
customer enquiries, JWT authentication, an admin dashboard and a database-grounded AI assistant.

## Stack

- React 19, Vite, Tailwind CSS
- React Router, Lucide icons, Recharts
- FastAPI, SQLAlchemy, Pydantic
- SQLite local fallback; MySQL-ready configuration
- Optional OpenAI-compatible LLM integration

## Configuration

Copy `.env.example` to `.env` and configure MySQL if available. If `DATABASE_URL` or
`MYSQL_CONFIGURED=1` is not set, the backend uses `ev_showroom.db` and creates seed data.
No existing MySQL data is deleted or reset.

## Run

```powershell
Set-Location "D:\Python\EV_Bike_Showroom_AI"
& ".\.venv\Scripts\python.exe" -m pip install -r backend\requirements.txt
& ".\.venv\Scripts\python.exe" -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

```powershell
Set-Location "D:\Python\EV_Bike_Showroom_AI\frontend"
npm install
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`.

## Docker Deployment

Docker is not currently available in this Windows environment. The Docker deployment files
have been created and are ready for Docker Desktop or Docker Engine:

```powershell
Set-Location "D:\Python\EV_Bike_Showroom_AI"
docker compose up --build -d
docker compose ps
docker compose logs -f backend
```

Open `http://localhost:8080`. The frontend proxy forwards `/api`, `/docs` and
`/openapi.json` to the backend container.

Services:

- Frontend: port `8080`
- Backend: internal port `8000`
- MySQL: host port `3308`, database `ev_showroom`
- Persistent MySQL volume: `ev_bike_showroom_ai_mysql_data`

Before deployment, replace the default JWT secret and MySQL passwords in
`docker-compose.yml`. Set `OPENAI_API_KEY`, `OPENAI_MODEL`, and `OPENAI_BASE_URL`
for optional LLM responses.

Stop without deleting database data:

```powershell
docker compose down
```

To remove the MySQL volume, explicit Docker volume removal is required and is not
performed by this project.

## Demo admin

- Email: `admin@evshowroom.ai`
- Password: `Admin@123`

## API

Interactive docs: `http://127.0.0.1:8000/docs`
