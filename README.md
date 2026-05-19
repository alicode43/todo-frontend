# Todo Frontend Integration Guide

This Next.js frontend connects to a backend Todo API at `http://localhost:8000/api/v1`.
It handles user login, registration, profile display, and todo CRUD operations through direct backend API calls.

## How This Works

### Frontend structure
- `app/page.tsx` is the dashboard home page.
- `app/login/page.tsx` is the login page.
- `app/register/page.tsx` is the registration page.
- `app/components/TodoManager.tsx` contains the todo list UI, including create/edit/delete, filtering, search, and pagination.
- `lib/api.ts` stores the backend API base URL and access token helper.

### Authentication flow
- Users register or login through the frontend forms.
- The app sends requests directly to the backend endpoints:
  - `POST /auth/register`
  - `POST /auth/login`
- Requests include `credentials: "include"` so the browser can receive and send cookies for refresh tokens.
- The backend should return an access token in the response body and a refresh cookie via `Set-Cookie`.
- The frontend stores the access token in local storage via `setAccessToken(...)`.
- Protected profile and todo requests use the stored access token in the `Authorization` header.

### Todo flow
- The dashboard fetches the authenticated user profile from the backend.
- The todo manager calls backend todo endpoints:
  - `GET /todos`
  - `POST /todos`
  - `PUT /todos/:id`
  - `DELETE /todos/:id`
- The UI supports:
  - creating todos
  - editing todos
  - deleting todos
  - toggling completion status
  - filtering by all/active/completed
  - searching by title or description
  - pagination

### Important details
- The frontend must be served over HTTP from `npm run dev`; the app will not work correctly when opened as `file://`.
- The backend must support CORS and credentials:
  - `Access-Control-Allow-Origin` should match the frontend origin.
  - `Access-Control-Allow-Credentials: true`
  - `Content-Type` must be allowed if using JSON.
- The backend API URL is configured via `NEXT_PUBLIC_API_URL` or defaults to `http://localhost:8000/api/v1`.

## Quick start

```bash
cd R:/apan kaam/todo/frontend/todo-frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser and use the login/register pages.

## Notes
- If registration or login fail with `TypeError: Failed to fetch`, it usually means the frontend cannot reach the backend or browser CORS/credentials are blocked.
- Verify the backend is running and that the browser console/network tab shows the request and response details.
