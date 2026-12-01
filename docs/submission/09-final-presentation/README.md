# Final project presentation

[View the PDF](DeadlineDesk_Final_Presentation.pdf) · [PowerPoint](DeadlineDesk_Final_Presentation.pptx) · [Deck source](https://github.com/aryanorastar/ucs503p-202627-deadlinedesk/blob/master/scripts/deck/deck.html)

Evaluation: **1 December 2026, 8:00 AM, Lab 105**. The presentation follows the required order: Introduction, Background, Problem Statement, Your Solution, Results. The rail at the foot of each slide shows the current section.

The 18 slides cover the implemented application, its interface, eight UML types, schedule, 36 passing automated cases and the demonstration setup. The public application is hosted as a container on Railway; see the [current live demo instructions](../../live-demo.md) for the address and the local fallback.

The deck uses the application's own typefaces, colours, ledger rows and stamps. It is written as one HTML page and rendered by `scripts/build_final_presentation.mjs`, so the PowerPoint holds one picture per slide: change the HTML and rebuild to edit a slide. Slides 7, 15 and 16 redraw the component diagram, the deployment diagram and the Gantt chart in the deck's style; the draw.io files remain their source.

## Slide previews

### 1. DeadlineDesk

Introduction

![Slide 1: DeadlineDesk](slides/slide-01.png)

Sources: README.md, project-report-final/main.tex. The cover repeats the application's sign-in page: the wordmark and the date stamp that code/static/js/stamp.js draws with WebGL. Introduce the campus deadline problem and both implemented workflows. Evaluation is 1 December 2026, 8:00 AM, Lab 105.

### 2. Two workflows, one account

Introduction

![Slide 2: Two workflows, one account](slides/slide-02.png)

Sources: code/core/views.py, models.py; README.md. The sample rows are the seeded demo records. Reminder means a persisted log row. It does not mean an email was delivered.

### 3. Campus deadline work

Background

![Slide 3: Campus deadline work](slides/slide-03.png)

Source: project-proposal/main.tex. These are the project motivation and intended user responsibilities, not measured campus-wide survey results.

### 4. Implementation stack

Background

![Slide 4: Implementation stack](slides/slide-04.png)

Sources: requirements.txt, code/deadlinedesk/settings.py, code/core/templates, code/static, Dockerfile. Python is the language; Django is the web framework. It is one server-rendered application: no separate frontend app and no API. The ORM hides SQLite, so moving to PostgreSQL is a settings change.

### 5. Deadline decisions need enforceable rules

Problem Statement

![Slide 5: Deadline decisions need enforceable rules](slides/slide-05.png)

Sources: docs/srs.md; final requirements in project-report-final/main.tex. Explain that a list of deadlines alone cannot answer acceptance or readiness questions. The three stamps are the application's own status marks.

### 6. Roles and access boundaries

Your Solution

![Slide 6: Roles and access boundaries](slides/slide-06.png)

Sources: code/core/decorators.py (role_required); code/core/views.py, including _check_submission_access. Only the submitting student and the assignment owner can open a submission. Final changes restrict TA ownership and current-user audit feeds.

### 7. Application architecture

Your Solution

![Slide 7: Application architecture](slides/slide-07.png)

Source: docs/uml/06-component/diagram.drawio, redrawn here in the deck's style with the same seven components and the same six connectors. The draw.io file stays the editable source. No external email or plagiarism service is implemented.

### 8. Placement readiness

Your Solution

![Slide 8: Placement readiness](slides/slide-08.png)

Sources: code/core/views.py round_publish, round_detail, checklist_toggle; models.py effective_status. The checklist items shown are the seeded demo items. A checklist toggle is reversible and is not retry idempotency.

### 9. Academic submission and grading

Your Solution

![Slide 9: Academic submission and grading](slides/slide-09.png)

Sources: code/core/views.py assignment_submit, submission_review, submission_grade; forms.py. Allowed extensions are pdf, txt, md, docx, zip, py, java, cpp and js, with a 5 MiB ceiling. Rejected uploads create no Submission row; accepted files receive an explicit late status and a similarity stub score.

### 10. Sign-in and student dashboard

Your Solution

![Slide 10: Sign-in and student dashboard](slides/slide-10.png)

Sources: docs/ui/sign-in.png and docs/ui/student-dashboard.png, captured on 30 November 2026 from the running application with synthetic data. code/static/js/stamp.js draws the stamp with WebGL from a lathe mesh and a small shader, with no 3D library. The countdown applies the server time carried by the page to the device clock. No model, URL, permission or form field changed in the interface update.

### 11. Statuses stamped on the page

Your Solution

![Slide 11: Statuses stamped on the page](slides/slide-11.png)

Sources: docs/ui/round-ready.png and docs/ui/submission-received.png, captured on 30 November 2026 with synthetic data. The stamp animation plays once, when a status has just become true; on a later visit the status is simply shown. Pages work without JavaScript, without WebGL and with reduced motion.

### 12. Late-policy decisions

Your Solution

![Slide 12: Late-policy decisions](slides/slide-12.png)

Source: code/core/services.py evaluate_lateness; code/core/tests/test_late_policy.py. Exact due time is accepted (submitted_at <= due_at). The grace boundary is inclusive and carries no penalty. Unknown late policy raises ValueError for a late timestamp.

### 13. Data relationships and state

Your Solution

![Slide 13: Data relationships and state](slides/slide-13.png)

Sources: code/core/models.py and docs/uml/05-state-machine/diagram.drawio. Unique constraints: one ChecklistCompletion per item and student, one Submission per assignment and student. Grade is one-to-one with Submission. A graded record remains graded when start-review is pressed again; the owner can revise a grade.

### 14. Eight UML views

Your Solution

![Slide 14: Eight UML views](slides/slide-14.png)

Source: docs/uml/README.md. Eight distinct UML types appear in separate docs folders, each with its editable draw.io source. DFDs, ER diagrams and the Gantt chart are supporting material outside this count.

### 15. Demonstration deployment

Your Solution

![Slide 15: Demonstration deployment](slides/slide-15.png)

Source: docs/uml/07-deployment/diagram.drawio, redrawn here in the deck's style with the same five nodes and four connectors; scripts/run_demo.py; Dockerfile. Since 30 November the repository Dockerfile runs as a container on Railway with a persistent /data volume for SQLite and uploads. Until then a temporary HTTPS tunnel reached a local Gunicorn process; its address did not survive the host sleeping, and local Gunicorn remains the fallback. GitHub Pages serves documentation separately.

### 16. Project schedule

Your Solution

![Slide 16: Project schedule](slides/slide-16.png)

Source: docs/gantt-chart/gantt-chart.drawio, redrawn here in the deck's style with the same six dated milestones. The original W3-4 proposal phase is reconstructed. W4-7 journals and dated October and November revisions supply the evidence. December 1 is the scheduled evaluation milestone.

### 17. 36 automated cases pass

Results

![Slide 17: 36 automated cases pass](slides/slide-17.png)

Sources: docs/test-cases/results.json, code/core/tests/test_late_policy.py, code/core/tests/test_workflows.py, docs/final-verification.md. The suite passed locally and in GitHub Actions on each merged commit. It includes repeatable demo seeding without duplicate reminders. Passing cases verify the stated assertions. They do not establish complete security, load or concurrency coverage.

### 18. Live workflows verified

Results

![Slide 18: Live workflows verified](slides/slide-18.png)

Sources: docs/final-verification.md, scripts/run_demo.py, seed_demo.py and docs/live-demo.md. Public HTTPS browser checks on 25 November verified invalid-login feedback; Student checklist readiness and a real .py file upload; owner TA review, invalid 101/100 grade rejection and published 92/100 plus feedback; the Student sees the persisted grade after signing in again. Placement Admin created a company and draft round, saw required-item publication rejection, then published after adding the item and saw Open plus the T-24h reminder. Placement Admin submission access returned 403. On 30 November a scripted walkthrough of all three roles passed 56 checks on a local server after the interface update; the hosted address was exercised by hand. Accounts are synthetic fixtures.
