# ResearchFlow

ResearchFlow is a web application for managing undergraduate Final Year Projects (FYPs). Students, supervisors and the FYP coordinator share one place for objectives, milestones, weekly updates, experiments, documents and feedback.

This version covers Sprints 1 to 3 of the project plan. AI document analysis and LLM summaries come in Sprint 4.

## Run it

You need [Node.js](https://nodejs.org) 24 or newer. The database is SQLite, which is built into Node.js, so there is nothing else to install.

```
npm install
npm run dev
```

Open http://localhost:5173. The API runs on port 4000. The database file and uploads are created in `server/data/`.

Create the first admin account, then sign in with it:

```
npm run create-admin -- "Your Name" you@example.com
```

Or start with demo data (empty database only, never on a real server):

```
npm run seed
```

Settings are optional in development. To change one, copy `server/.env.example` to `server/.env`.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the server and client tests |
| `npm run build` | Builds the client |
| `npm start` | Runs the server, which also serves the built client |

## Documentation

- [User guide: how to run and use the system, with demo logins](docs/guide/ResearchFlow_Guide.pdf)
- [Requirements, roles and workflow](docs/requirements.md)
- [Database and API design](docs/design.md)
- [Wireframes](docs/wireframes.md)
