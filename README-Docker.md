# Dockerizing EOD Report System

This project is configured to run fully isolated via `docker-compose.yml`.

## Prerequisites
- Docker
- Docker Compose v2

## Setup Instructions
1. Ensure you have your `.env` configured exactly as `.env.example` in the root of the project.
2. Build and start the containers in detached mode:
   ```bash
   docker compose up -d --build
   ```
3. Verify that the services are running:
   ```bash
   docker compose ps
   ```

## Services Overview
- **web**: The frontend React app (Vite) running behind an Nginx server on port `5173`. Access it at `http://localhost:5173`.
- **api**: The Node.js Express backend API, accessible inside the internal network, mapped to port `3001` on the host. Access it at `http://localhost:3001`.
- **mongodb**: Data store for EOD reports, mapped to port `27017`.
- **redis**: BullMQ message queue data store, mapped to port `6379`.

## Useful Commands
- **View API Logs**: `docker compose logs -f api`
- **View Web Logs**: `docker compose logs -f web`
- **Stop services**: `docker compose down`
- **Stop and wipe data** (removes volumes): `docker compose down -v`

## Production Configuration Notes
The application compiles TypeScript with `tsc` and aligns paths with `tsc-alias` before being served purely out of `/dist` as per production standards. The `.dockerignore` files keep the image sized down securely.
