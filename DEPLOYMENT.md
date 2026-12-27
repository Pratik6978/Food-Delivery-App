# Deployment

The project can run as a Docker Compose stack on a Linux VM or any host with Docker Compose. The browser-facing app is served by Nginx; backend APIs and PostgreSQL remain on the private Compose network.

## Configure

1. Copy `.env.example` to `.env`.
2. Set a unique PostgreSQL password and a cryptographically random `JWT_SECRET` of at least 32 characters.
3. Set `APP_PORT` to the host port to serve the frontend on. Use `80` on a VM or a free local port such as `3000`.
4. Configure SMTP and/or Twilio variables if email/SMS verification is required. Keep `OTP_DEMO_CODE_IN_RESPONSE=false` for a public deployment.

## Start and verify

```sh
docker compose up --build -d
docker compose ps
```

Open `http://<host>:<APP_PORT>`. Follow logs with `docker compose logs -f`. Persistent PostgreSQL data is stored in the `postgres_data` volume.

Before exposing a VM publicly, terminate TLS with a trusted reverse proxy or cloud load balancer, restrict inbound access to the frontend port, and arrange regular PostgreSQL backups. Payments currently use the app's sandbox/demo flow, not a live payment gateway.
