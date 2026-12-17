# Heron Payables Frontend

React + TypeScript frontend for Heron Payables, with feature modules and shared components. This repository contains the frontend source only.

## Run the complete application

Use the [backend repository](https://github.com/Nainil1412/Heron-Payables-Backend), which is the Docker Compose orchestration and submission entrypoint. Its Compose setup builds this frontend from a pinned Git commit and runs nginx, two API replicas, background workers, MySQL, Redis, object storage and local email capture.

Follow the backend README setup, seed and test commands. The application opens at **http://localhost:8088**. The frontend container expects Compose services named `api1` and `api2` on port 3000; its nginx configuration routes API, health and live-event requests to those services.

## Frontend-only development

With Node 24 and npm installed:

```sh
npm ci
npm run typecheck
npm run build
npm run dev
```

Vite proxies `/api` to `http://localhost:3000`; start a compatible backend on that address for interactive development. For a complete Docker-only local setup, use the backend repository instead.

## Structure

- `src/app`: application shell and navigation.
- `src/features`: auth, dashboard, invoices, suppliers, rules, reports, exports, integrations, audit and settings.
- `src/shared/components`: reusable forms, fields, modal and feedback UI.
- `src/shared/api`, `hooks`, `utils`, `types`, `constants`: shared application logic.
- `src/styles`: application styles.
- `infra/nginx.conf`: production static serving and API/load-balancer configuration.

Shared forms use custom inline validation rather than browser pop-ups. The server independently validates requests. Sensitive bank details and API credentials are never persisted by the frontend.

## Tests and verification

This repository supports `npm run typecheck` and `npm run build` independently. Cross-application Playwright, unit, integration and scale checks are maintained in the backend orchestration repository so they exercise the complete system. See its verification report for recorded results and limitations.
