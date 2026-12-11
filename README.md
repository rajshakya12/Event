# Event Management & Registration Platform (MERN)
Organizations create events, build landing pages and collect free registrations.

## Stack and why MongoDB
React (Vite), Tailwind, React Router, Axios; Node, Express, Mongoose, JWT, bcryptjs, Multer, Nodemailer.
MongoDB suits page sections, form fields and answers, whose shape differs per event.

## Setup (Node 20+, MongoDB)
    cd backend && cp .env.example .env   # edit values
    npm install && npm run seed && npm run dev
    cd ../frontend && npm install && npm run dev
Open http://localhost:5173. Test login: `demo@example.com` / `Demo@12345` (local only).

## Environment variables
See `backend/.env.example`. Without SMTP_HOST, emails are skipped and logged.

## Structure
`backend/`: config, models, controllers, routes, middleware, utils, uploads, server.js
`frontend/src/`: components, pages, services, App.jsx, main.jsx

## Database schema
- Organization: profile, unique email, hashed password
- Event → Organization: details, unique slug, capacity, registeredCount, status, closed
- LandingPage / RegistrationForm → Event (one each) and Organization
- TicketCategory → Event, Organization: quantity, sold
- Registration → Event, TicketCategory, Organization: unique regId, unique (event, email), answers

All have createdAt and updatedAt.

## API (prefix /api; response `{success, data | message}`)
| Method | Path | Auth |
|---|---|---|
| POST | /auth/register, /auth/login | no |
| GET | /auth/me, /dashboard | yes |
| POST | /upload, /events | yes |
| GET, PUT, DELETE | /events/:id | owner |
| PATCH | /events/:id/actions/(publish, unpublish, close, reopen, cancel) | owner |
| PUT | /events/:id/landing, /events/:id/form | owner |
| POST, PUT, DELETE | /events/:id/tickets[/:ticketId] | owner |
| GET | /events/:id/participants, /events/:id/export | owner |
| GET, POST | /public/:slug, /public/:slug/register | no |

## Features completed
All core modules (sections 3–11).

## Skipped
Bonus features, automated tests, rate limiting, live deployment, demo video, GitHub repository.

## Known issues
- Not yet installed or run; test the whole journey before submitting.
- Replaced or deleted images stay in uploads.
- Seat counters and the registration are not in one transaction; a server crash mid-request can leave a seat reserved.
- UI is deliberately plain.

## Assumptions
One registration per email per event. Name, email and phone are always required. Date filters use UTC days.
