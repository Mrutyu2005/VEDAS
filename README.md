# VEDAS - Anomaly Detection System

![VEDAS Project](https://img.shields.io/badge/Project-VEDAS-blue.svg)
![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20Vite%20%7C%20Tailwind-61DAFB.svg)
![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python-009688.svg)
![Database](https://img.shields.io/badge/Database-SQLite-003B57.svg)

VEDAS is a full-stack anomaly detection system. It features a powerful Python backend using FastAPI for real-time predictions and a modern React dashboard for visualization and monitoring.

## 🚀 Features

*   **Real-time Anomaly Detection**: Process and analyze incoming data in real-time.
*   **Interactive Dashboard**: A beautiful, responsive React dashboard powered by Vite and Tailwind CSS.
*   **Alerting System**: Automated alerts when anomalies are detected.
*   **User Authentication**: Secure user login and authorization to protect the dashboard and APIs.
*   **Data Persistence**: Efficiently store and retrieve predictions using SQLite.

## 🛠️ Technology Stack

### Backend
*   **FastAPI**: High-performance asynchronous API framework.
*   **Python**: Core logic and machine learning predictions.
*   **SQLite**: Lightweight database for storing anomaly logs and user data.
*   **Uvicorn**: ASGI web server.

### Frontend
*   **React**: UI component library.
*   **Vite**: Next-generation frontend tooling.
*   **Tailwind CSS**: Utility-first CSS framework for rapid UI development.

## ⚙️ Installation & Setup

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18+)
*   [Python](https://www.python.org/) (v3.9+)

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/vedas.git
cd vedas
```

### 2. Backend Setup
Navigate to the backend directory and set up the Python environment.

```bash
cd backend
# Create a virtual environment
python -m venv venv

# Activate the virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run the backend server
uvicorn main:app --reload
```
*The backend will run at `http://127.0.0.1:8000`*

### 3. Frontend Setup
Open a new terminal window, navigate to the frontend directory, and start the Vite development server.

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```
*The frontend will run at the URL provided in the terminal (usually `http://127.0.0.1:5173`)*

## 📁 Project Structure

```
vedas/
├── backend/               # FastAPI Backend
│   ├── main.py            # Entry point for the FastAPI application
│   ├── auth.py            # User authentication logic
│   ├── database.py        # Database connection and queries
│   ├── predictor.py       # Anomaly detection logic
│   ├── alerts.py          # Alert management system
│   ├── schemas.py         # Pydantic models for API validation
│   ├── requirements.txt   # Python dependencies
│   └── .env               # Backend environment variables
│
└── frontend/              # React Frontend
    ├── src/               # React source files
    ├── public/            # Static assets
    ├── package.json       # Node dependencies and scripts
    ├── vite.config.js     # Vite configuration
    ├── tailwind.config.js # Tailwind CSS configuration
    └── .env               # Frontend environment variables
```

## 📝 Environment Variables

Make sure to configure your environment variables. 
*   **Backend (`backend/.env`)**: Define database connections, JWT secret keys, etc.
*   **Frontend (`frontend/.env`)**: Define the base API URL (e.g., `VITE_API_URL=http://localhost:8000`).

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.
