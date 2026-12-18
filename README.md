# Shatoronj

Shatoronj (শতরঞ্জ) is a free, open-source, bilingual chess web application. It supports local two-player games, play against Stockfish, and real-time online games with matchmaking, clocks, draw offers, resignations, and persistent account progress.

## Features

- Local chess board for two players
- Computer play powered by the Stockfish WASM/JavaScript engine
- Real-time online play with Socket.IO
- Guest play and account-based play
- Matchmaking for multiple bullet, blitz, and rapid time controls
- Game clocks, draw offers, resignations, and spectator support
- Registration, login, logout, account settings, and password reset
- English and Bengali interface languages
- PostgreSQL-backed users, ratings, games, moves, chat, puzzles, and lesson progress
- Glicko-2 rating support
- Responsive light and dark themes

## Tech Stack

- **Client:** React, TypeScript, Vite, Tailwind CSS, chess.js, React Chessboard, Socket.IO Client, Stockfish
- **Server:** Node.js, Express, Socket.IO, Prisma, PostgreSQL
- **Shared:** TypeScript types and chess/time-control utilities
- **Tests:** Vitest
- **Development:** npm workspaces, concurrently

## Project Structure

```text
.
├── client/          # React/Vite web application
├── server/          # Express, Socket.IO, and Prisma backend
├── shared/          # Shared types and utilities
├── docker-compose.yml
└── package.json     # Workspace scripts
```

## Prerequisites

- Node.js 20 or newer
- npm
- Docker and Docker Compose, or a local PostgreSQL 16 instance

## Quick Start

1. Start PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create the environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Update `.env` when needed. The default values match Docker Compose:

   ```dotenv
   PORT=4000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   DATABASE_URL=postgresql://shatoronj:shatoronj_dev@localhost:5432/shatoronj?schema=public
   JWT_ACCESS_SECRET=replace-with-strong-access-secret
   JWT_REFRESH_SECRET=replace-with-strong-refresh-secret
   ```

5. Generate the Prisma client and apply migrations:

   ```bash
   npm --workspace=server run db:generate
   npm --workspace=server run db:migrate
   ```

6. Start the client and server:

   ```bash
   npm run dev
   ```

The application will be available at:

- Web client: http://localhost:5173
- API and Socket.IO server: http://localhost:4000
- Health check: http://localhost:4000/api/health

## Environment Variables

| Variable             | Description                                       | Default                        |
| -------------------- | ------------------------------------------------- | ------------------------------ |
| `PORT`               | Backend HTTP server port                          | `4000`                         |
| `NODE_ENV`           | Runtime environment                               | `development`                  |
| `CLIENT_URL`         | Allowed client origin for HTTP and Socket.IO CORS | `http://localhost:5173`        |
| `DATABASE_URL`       | PostgreSQL connection string                      | Docker Compose development URL |
| `JWT_ACCESS_SECRET`  | Secret used to sign short-lived access tokens     | Development fallback           |
| `JWT_REFRESH_SECRET` | Secret used to sign refresh tokens                | Development fallback           |

Use strong, unique JWT secrets in production.

## Available Commands

Run all workspaces:

| Command                | Description                                     |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | Start the client and server in development mode |
| `npm run build`        | Build the shared package, server, and client    |
| `npm run lint`         | Run ESLint                                      |
| `npm run format`       | Format the repository with Prettier             |
| `npm run format:check` | Check repository formatting                     |

Database commands:

| Command                                  | Description                                |
| ---------------------------------------- | ------------------------------------------ |
| `npm --workspace=server run db:generate` | Generate the Prisma client                 |
| `npm --workspace=server run db:migrate`  | Create and apply a development migration   |
| `npm --workspace=server run db:deploy`   | Apply migrations in a deployed environment |
| `npm --workspace=server run db:studio`   | Open Prisma Studio                         |

Tests:

```bash
npm --workspace=server run test
npm --workspace=client run test
```

## Password Reset Development

Password reset links are not sent through an email provider yet. In development, requesting a reset prints the reset URL to the server console.

## Production Build

```bash
npm run build
npm --workspace=server run db:deploy
npm --workspace=server run start
```

Set `NODE_ENV=production`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_URL` to deployment-specific values before starting the server.

## License

This project is licensed under the GNU General Public License v3.0 or later. See `package.json` for license metadata.
