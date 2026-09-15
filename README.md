# QuizForge — MCQ Platform (MERN)

Modern, mobile-friendly MCQ quiz platform built with **MongoDB, Express, React, and Node.js**.

## Features

### User flow
1. Enter name
2. Choose a topic
3. Answer MCQs (progress, navigator, previous/next)
4. Submit all answers and see score instantly

### Admin dashboard
- Overview stats (attempts, questions, topics)
- Topic-wise average performance
- Search/filter attempts by name and topic
- Click an attempt for **question-wise answers** (selected vs correct)
- Add / delete MCQ questions

## Data model

| Collection | Purpose |
|---|---|
| `topics` | First-class topics (name, slug, description, active) |
| `questions` | Question text, `topicId`, and `correctAnswer` (Option ObjectId) |
| `options` | Option text + `questionId` reference |
| `attempts` | User submissions, scores, timestamps, and per-question answers |

Admin **Content Manager** (`/admin/content`) lets you create/edit/delete topics, then manage each topic’s questions, options, and correct answers.

## Setup

### 1. Server

```bash
cd server
npm install
```

Ensure `server/.env` contains:

```env
MONGODB_URI=your_mongodb_uri
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

Seed sample questions (JavaScript, React, MongoDB):

```bash
npm run seed
```

Start API:

```bash
npm run dev
```

### 2. Client

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

Admin routes (no login): `/admin` and `/admin/content`

## Scripts (repo root)

```bash
npm run install:all
npm run seed
npm run dev:server
npm run dev:client
```

## API overview

| Method | Path | Description |
|---|---|---|
| GET | `/api/topics` | List topics with question counts |
| GET | `/api/quiz/:topic` | Quiz questions + options (no correct answers) |
| POST | `/api/submit` | Grade and store attempt |
| GET | `/api/admin/stats` | Dashboard stats |
| GET | `/api/admin/attempts` | Attempt list |
| GET | `/api/admin/attempts/:id` | Question-wise breakdown |
| GET/POST/PUT/DELETE | `/api/admin/topics` | Manage topics |
| GET/POST/PUT/DELETE | `/api/admin/questions` | Manage MCQs |

## Notes

- Correct answers are **never sent** to the quiz client; grading happens on the server.
- UI is responsive for phones and tablets.
- SEO basics via `react-helmet-async` + semantic HTML meta tags.
