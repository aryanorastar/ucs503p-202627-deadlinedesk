# Deployment diagram

Demo deployment topology since 30 November 2026. The evaluator's browser reaches the Railway HTTPS edge, which forwards to a Docker container built from the repository Dockerfile. The container runs Gunicorn with debug disabled; SQLite and private uploads live on a persistent `/data` volume. GitHub Pages hosts documentation separately. A local Gunicorn process behind a temporary tunnel was the earlier setup and remains the fallback.

[Editable draw.io source](diagram.drawio) · [PDF](diagram.pdf) · [PNG](diagram.png)

![Deployment diagram](diagram.png)

[All eight UML types](../README.md)
