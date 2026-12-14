# EcoSense — Sustainable Wireless Sensor Network Simulator

A full-stack software-based Wireless Sensor Network (WSN) simulation and analytics platform built with **FastAPI + Python** (reusing the original EcoSense simulation modules and SQLite database) and **React + Vite + Tailwind CSS + Recharts**.

> **Note:** EcoSense is a software simulation platform. All sensor readings, coordinates, and packet transmissions are generated in software—no physical sensors or live external APIs are connected.

## Project Structure

```
ecosense/
├── backend/
│   ├── main.py              # FastAPI REST API server
│   ├── requirements.txt     # Python dependencies
│   ├── simulation/          # Original EcoSense simulation modules
│   ├── database/            # Original SQLite alert history module
│   └── tests/               # Original Python unittest suite
├── frontend/
│   ├── package.json
│   ├── vite.config.js       # Proxies /api to http://127.0.0.1:8000
│   └── src/
│       ├── App.jsx
│       ├── services/api.js
│       ├── components/ui.jsx
│       └── pages/           # 12 dashboard & analysis pages
└── README.md
```

## Setup & Running Locally (Windows)

### 1. Start the Backend (FastAPI)

```powershell
cd "C:\Users\Adeesh rakesh jain\.gemini\antigravity\scratch\ecosense\backend"
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API documentation is available at `http://127.0.0.1:8000/docs`.

### 2. Start the Frontend (React + Vite)

Open a second terminal:

```powershell
cd "C:\Users\Adeesh rakesh jain\.gemini\antigravity\scratch\ecosense\frontend"
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Run Python Unit Tests

```powershell
cd "C:\Users\Adeesh rakesh jain\.gemini\antigravity\scratch\ecosense\backend"
python -m unittest discover -s tests -p "test*.py" -v
```
