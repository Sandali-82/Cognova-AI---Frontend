# Cognova AI - Frontend

[![Frontend CI](https://github.com/Sandali-82/Cognova-AI---Frontend/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/Sandali-82/Cognova-AI---Frontend/actions/workflows/frontend-ci.yml)

*Notes In. Knowledge Out.*

Frontend application for Cognova AI - an AI-powered study assistant.

**Live demo:** https://cognova-ai-frontend.onrender.com

> The backend runs on a free Render instance, so the first request after a period of inactivity can take up to a minute while the service wakes up.

## Features

- Google OAuth and email/password login with email verification
- Upload and organize study notes/PDFs
- AI-generated summaries (rendered as Markdown)
- AI-generated quizzes with instant scoring and feedback
- Chat with your documents using RAG (Retrieval-Augmented Generation)
- Analytics dashboard tracking quiz performance and weak topics
- Dark theme UI with toast notifications and client-side validation

## Tech Stack

- React (Vite)
- Tailwind CSS
- React Router
- Axios
- Recharts
- react-markdown, react-hot-toast
- Testing: Vitest, React Testing Library
- CI/CD: GitHub Actions, deployed on Render (static site)

## Local Setup

1. Clone the repository

2. Install dependencies

        npm install

3. Start the development server

        npm run dev

4. By default the app expects the backend API at http://127.0.0.1:8000. To use a different backend, create a .env file in the project root:

        VITE_API_URL=https://your-backend-url

## Running Tests

    npx vitest run

## Deployment

- Deployed as a Render static site (build command `npm install && npm run build`, publish directory `dist`).
- Set the `VITE_API_URL` environment variable to the backend URL, and add a rewrite rule from `/*` to `/index.html` so client-side routes work on refresh.
- A GitHub Actions workflow runs lint, tests, and a production build on every push, then triggers the Render deploy.

## Backend

This frontend connects to the Cognova AI backend, available separately at:
https://github.com/Sandali-82/Cognova-AI---Backend