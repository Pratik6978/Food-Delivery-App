# Deployment

## Free public demo on Render

1. Sign in to [Render](https://dashboard.render.com/) using GitHub.
2. Choose **New → Blueprint**, connect `Pratik6978/Food-Delivery-App`, and select the `main` branch.
3. Review the resources from `render.yaml` and click **Apply**. Render builds the services and creates the database.
4. When the `food-delivery-web` service is live, open its `onrender.com` URL from the Render dashboard and share that link. No domain purchase is needed.

The restaurant service seeds the demo restaurants on startup when the restaurant table is empty. This is a public demo configuration: the OTP is returned by the API instead of being sent by email/SMS, and payments are simulated. Do not use real personal, payment, or other sensitive data. Free Render web services sleep after 15 minutes without traffic and can take about a minute to wake. The free instance-hour allowance is shared across the workspace (750 hours per month). Free PostgreSQL is limited to 1 GB and expires 30 days after creation; export anything you need before it expires.

## Run with Docker Compose

The project can also run as a Docker Compose stack on a Linux VM or any host with Docker Compose. The browser-facing app is served by Nginx; backend APIs and PostgreSQL remain on the private Compose network.

1. Copy `.env.example` to `.env`.
2. Set a unique PostgreSQL password and a cryptographically random `JWT_SECRET` of at least 32 characters.
3. Set `APP_PORT` to the host port to serve the frontend on. Use `80` on a VM or a free local port such as `3000`.
4. Configure SMTP and/or Twilio variables if email/SMS verification is required. Keep `OTP_DEMO_CODE_IN_RESPONSE=false` for a public deployment.

```sh
docker compose up --build -d
docker compose ps
```

Open `http://<host>:<APP_PORT>`. Follow logs with `docker compose logs -f`. Persistent PostgreSQL data is stored in the `postgres_data` volume.

Before exposing a VM publicly, terminate TLS with a trusted reverse proxy or cloud load balancer, restrict inbound access to the frontend port, and arrange regular PostgreSQL backups. Payments currently use the app's sandbox/demo flow, not a live payment gateway.
