# Architecture and Design

## Architectural view

DeadlineDesk uses Django's layered monolith pattern. The final submission preserves the Week 7 workflow baseline and adds ownership/privacy guards and deployment tooling.

```text
Browser
  -> URL router and role-protected views
      -> Forms and application services
          -> Domain models and policy decisions
              -> Django ORM
                  -> SQLite database and local media
```

This shape keeps deployment simple while preserving boundaries that can later support PostgreSQL, background workers, or an API frontend.

![Final component architecture](uml/06-component/diagram.png)

![Demo deployment topology](uml/07-deployment/diagram.png)

The [public application demo](live-demo.md) runs separately from the GitHub Pages documentation. Gunicorn serves Django with debug disabled; WhiteNoise serves collected static files, and since 30 November 2026 the public demo is a container on Railway built from the repository Dockerfile. SQLite and private media live on its attached volume. The deployment diagram above shows the earlier setup, a temporary HTTPS tunnel to a local Gunicorn process, which remains the fallback.

## Component responsibilities

| Component | Responsibility |
|---|---|
| Templates and CSS | Role-specific pages, forms, messages, responsive layout, light/dark tokens |
| Views and decorators | Authentication, authorization, request orchestration, transactions |
| Forms | Server validation for times, policy configuration, uploads, and grades |
| Services | Pure late-policy decision and transparent similarity stub |
| Models | Users, roles, placement/academic entities, constraints, audit log |
| Management command | Deterministic local demo accounts and sample data |
| Test suite | Black-box policy boundaries, authorization, and workflow integration |

## Primary use cases

### Placement Track

```text
Placement Admin -> Create company -> Create draft round
                -> Add required checklist items -> Publish
                -> Persist T-24h reminder log

Student -> Open published round -> Complete each required item
        -> System reports "Ready to apply"
```

### Academic Dropbox

```text
TA -> Publish assignment and late policy
Student -> Upload file
System -> Timestamp -> Evaluate policy -> Similarity stub -> Persist submission
TA -> Start review -> Publish score and feedback
Student -> View late outcome and grade
```

## State models

### Placement round

```text
draft -> published -> open -> closed -> archived
```

`open` and `closed` are calculated from the published round's timestamps. Draft and archived remain explicit states.

### Submission

```text
submitted -> under_review -> graded
```

Late outcome is an orthogonal attribute: `on_time`, `grace`, or `penalty`. A rejected attempt creates no submission.

## Domain model

| Entity | Important relationships / constraints |
|---|---|
| User | Role is Student, TA, or Placement Admin |
| Company | Created by Placement Admin; has many rounds |
| PlacementRound | Belongs to Company; has checklist items and reminder logs |
| ChecklistItem | Required/optional and ordered within a round |
| ChecklistCompletion | Unique for one Student and one ChecklistItem |
| ReminderLog | Belongs to a round; scheduled/sent status |
| Assignment | Created by TA; due time and one late-policy configuration |
| Submission | Unique for one Student and one Assignment; owns uploaded file |
| Grade | One-to-one with Submission |
| AuditLog | Actor plus action and generic entity reference |

## Design diagrams

Editable draw.io sources and their PDF/PNG exports live in `project-proposal/figures/`, and the submission pages show them inline:

- [Use-case diagram](submission/03-use-case-diagrams/README.md)
- [Data-flow diagrams, Levels 0 and 1](submission/04-data-flow-diagrams/README.md)
- [Gantt chart, activity diagrams, ER model, class diagram and sequence diagrams](submission/07-planning-and-model-diagrams/README.md)

`make diagrams` re-exports every PDF and PNG from the `.drawio` sources. See [Repository structure](repository-structure.md#diagram-sources-and-exports) for the full workflow.

## Design decisions

### Django and server-rendered pages

Django was selected because the prototype needs secure sessions, role guards, forms, file uploads, persistence, migrations, and tests more than it needs frontend framework complexity. Server rendering reduces integration risk for the Week 7 demonstration.

### SQLite now, PostgreSQL later

SQLite makes setup deterministic for evaluators. The application uses the ORM and avoids SQLite-specific queries, so later migration to PostgreSQL is straightforward.

### Similarity as an explicit stub

The system reads each file as UTF-8 and ignores bytes it cannot decode, then computes the maximum Jaccard overlap of lowercase tokens (three or more letters, digits or underscores) against earlier submissions to the same assignment. An empty token set scores 0. Because undecodable bytes are skipped rather than rejected, a binary file such as a PDF can still produce a small non-zero score, so the number is only meaningful for text files. The UI explicitly warns that this is not a plagiarism verdict.

### Reminder database-first design

Publishing stores the intended T-24h delivery record. A future background worker can consume scheduled rows and send email without changing the placement workflow.

## Security controls and known gaps

Implemented controls: password hashing, CSRF, session authentication, route-level authorization, server validation, upload size/type limits, unique database constraints, and transactional publish/grade flows.

Final ownership checks restrict TA assignment lists, rosters, pending submissions, review, grading and academic file access to assignments created by that TA. A Student can view/download only their own submission, and Placement Admin cannot access private academic submissions. Dashboard activity is scoped to its current user. Checklist changes require the round's effective status to be open. These guards are covered by the [final test catalogue](test-cases/README.md).

The final demo runner supplies a random runtime secret when none is configured and disables debug mode. Settings reject debug-disabled startup without an explicit secret. The ordinary development defaults remain available for local development, so a permanent host must configure its environment deliberately.

Remaining gaps: no malware scanning, no rate limiting, no email verification or reminder delivery, no managed object storage, no institutional course/section model and no concurrency qualification on PostgreSQL. Assignment-owner checks are implemented; course-section membership is future work. The temporary single-host demo is not a durable production service.

## Final artifact workflow

The [eight UML types](uml/README.md) each have their own folder under `docs/uml/`, with editable draw.io source and PDF/PNG exports. Detailed Week 7 diagrams remain in `project-proposal/figures/`. Final use-case, class and activity revisions have their own sources to document the new guards; the unchanged submission sequence is shared through relative symlinks. State, component, deployment and package sources live in their final UML folders. DFD and ER diagrams remain supporting material outside the count of eight UML types.

`scripts/export_diagrams.py` exports both baseline and final sources without rewriting them. The preparation script creates missing final sources once and leaves existing editable sources intact. The [final report](submission/08-final-report/README.md) embeds all eight UML types, the [final Gantt chart](gantt-chart/README.md) and the [test cases](test-cases/README.md). See the [submission checklist](FINAL_SUBMISSION_CHECKLIST.md) and [verification record](final-verification.md) for completion evidence.
