# Deployment diagram

Demo deployment topology. The application runs under Gunicorn with debug disabled. A temporary HTTPS tunnel exposes the synthetic demo. GitHub Pages hosts documentation separately. The tunnel requires the host to remain running.

Since 30 November 2026 the public demo runs as a container on Railway, built from the repository Dockerfile with a persistent `/data` volume. This diagram still shows the earlier tunnel topology: it has not been redrawn, because draw.io Desktop was not available to re-export it.

[Editable draw.io source](diagram.drawio) · [PDF](diagram.pdf) · [PNG](diagram.png)

![Deployment diagram](diagram.png)

[All eight UML types](../README.md)
