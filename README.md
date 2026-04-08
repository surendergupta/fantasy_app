# 🏆 FantasyPro - Fantasy Sports Application

FantasyPro is a full-stack, microservices-inspired fantasy sports platform. It enables users to register, manage a digital wallet, build virtual sports teams within budget constraints, enter contests, and compete on real-time leaderboards powered by live match data.

## 🚀 Tech Stack

**Frontend:**
- React.js
- WebSockets (Socket.io-client) for real-time alerts
- Cypress for End-to-End (E2E) Testing

**Backend:**
- Node.js & Express.js
- **PostgreSQL**: Relational data (Users, Teams, Contests, Transactions)
- **MongoDB**: Unstructured data (Player catalog, external API data caching)
- **Redis**: High-performance real-time leaderboards (Sorted Sets)
- **Socket.io**: Real-time push notifications
- Jest & Supertest for Unit Testing

**DevOps & Infrastructure:**
- Docker & Docker Compose
- GitHub Actions (Automated CI pipelines for Backend and Frontend)

---

## 📋 Prerequisites

Make sure you have the following installed on your machine:
- [Node.js](https://nodejs.org/) (v18 or higher)
- [Docker & Docker Desktop](https://www.docker.com/)
- [Git](https://git-scm.com/)

---

## 🛠️ Quick Start (Recommended)

The easiest way to run the entire backend stack (PostgreSQL, MongoDB, Redis, and the Node.js API) is using Docker Compose.

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd fantasy_app
   ```

2. **Spin up the infrastructure and API:**
   ```bash
   docker-compose up --build -d
   ```
   *This will start the databases, initialize the PostgreSQL schema via `init.sql`, and start the backend API on `http://localhost:3000`.*

3. **Start the React Frontend:**
   *(Assuming your React app is initialized in the same folder or a `frontend` subfolder)*
   ```bash
   npm install
   npm start
   ```
   *Your frontend should now be running locally and automatically communicating with the Dockerized backend!*

---

## 💻 Manual Local Setup

If you prefer to run the Node.js API locally outside of Docker (for easier debugging), follow these steps:

### 1. Start the Databases
Run only the database containers:
```bash
docker-compose up postgres mongodb redis -d
```

### 2. Install Backend Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory (or rely on the defaults provided in the code):
```env
PORT=3000
JWT_SECRET=super_secret_jwt_key_for_fantasy_app
POSTGRES_USER=fantasy_admin
POSTGRES_PASSWORD=secretpassword
POSTGRES_DB=fantasy_sports
POSTGRES_HOST=localhost
MONGO_URL=mongodb://mongo_admin:secretpassword@localhost:27017
REDIS_URL=redis://localhost:6379
```

### 4. Run the Backend Server
```bash
npm run dev
```

---

## 🧪 Testing

### Backend Unit Tests (Jest)
The backend features a robust unit testing suite mocking external database dependencies.
```bash
npm test
```

### Frontend E2E Tests (Cypress)
Ensure your React application is running (e.g., on port 3000), then launch the Cypress test runner:
```bash
npm install cypress --save-dev
npx cypress open
```
Select **E2E Testing** to watch the automated browser run through the registration, wallet management, and team-building flows.

---

## ⚙️ CI/CD Pipelines
This repository includes GitHub Actions workflows (`.github/workflows/`):
- **Backend CI**: Runs `npm test` on all PRs and pushes to `main`.
- **Frontend CI**: Spins up the React app and executes Cypress E2E tests headlessly to ensure UI stability.