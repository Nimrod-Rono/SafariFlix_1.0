# 🎬 SafariFlix 1.0

**Kenya's premier movie streaming platform** — stream, download, upload, and discuss authentic Kenyan cinema.

---

## Features

| Feature | Status |
|---------|--------|
| User registration & login (JWT) | ✅ |
| Browse by category (Local, Swahili, Kikuyu, Luo) | ✅ |
| Full-text movie search | ✅ |
| Movie detail pages with trailer embed | ✅ |
| YouTube API integration | ✅ |
| Video file upload (MP4, MKV, AVI, MOV) | ✅ |
| Movie poster upload | ✅ |
| Download movies | ✅ |
| User-generated content | ✅ |
| Star ratings & reviews | ✅ |
| Threaded comments | ✅ |
| Follow / unfollow users | ✅ |
| Activity feed | ✅ |
| Watchlist | ✅ |
| Mobile-responsive design | ✅ |
| Kenyan flag color scheme (Green, Black, Red, White) | ✅ |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend  | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth     | JWT (JSON Web Tokens) + bcryptjs |
| File Upload | Multer (local) |
| Video | YouTube embed + direct file upload |
| Security | Helmet, CORS, Rate limiting |

---

## Project Structure

```
SafariFlix 1.0/
├── public/              ← Frontend (HTML, CSS, JS)
│   ├── css/style.css    ← All styles
│   ├── js/app.js        ← All frontend logic
│   ├── index.html       ← Home page
│   ├── movie.html       ← Movie detail page
│   ├── profile.html     ← User profile page
│   ├── search.html      ← Search results
│   ├── login.html       ← Login
│   ├── register.html    ← Register
│   └── upload.html      ← Upload movie
├── models/
│   ├── User.js          ← User schema
│   ├── Movie.js         ← Movie schema
│   └── Review.js        ← Review + Comment + Activity schemas
├── routes/
│   ├── auth.js          ← Register, login, profile
│   ├── movies.js        ← CRUD + upload + download
│   ├── reviews.js       ← Ratings & reviews
│   ├── comments.js      ← Threaded comments
│   └── users.js         ← Follow, feed, watchlist
├── middleware/
│   └── auth.js          ← JWT protect / optional auth
├── scripts/
│   └── seed.js          ← Sample data seeder
├── uploads/
│   ├── posters/         ← Uploaded poster images
│   └── videos/          ← Uploaded video files
├── .env.example         ← Environment variables template
├── package.json
├── server.js            ← Express app entry point
└── README.md
```

---

## Quick Start

### Prerequisites
- Node.js ≥ 18
- MongoDB (local or [Atlas](https://www.mongodb.com/atlas))

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
```

### 3. (Optional) Seed sample data
```bash
npm run seed
```

### 4. Start the server
```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```

### 5. Open in browser
```
http://localhost:5000
```

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET  | `/api/auth/me` | Get current user (🔒) |
| PATCH| `/api/auth/me` | Update profile (🔒) |
| POST | `/api/auth/change-password` | Change password (🔒) |

### Movies
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/movies` | Browse / search movies |
| GET  | `/api/movies/featured` | Get featured movie |
| GET  | `/api/movies/:id` | Movie details |
| POST | `/api/movies` | Upload movie (🔒) |
| POST | `/api/movies/:id/video` | Upload video file (🔒) |
| PATCH| `/api/movies/:id` | Edit movie (🔒 owner) |
| DELETE| `/api/movies/:id` | Delete movie (🔒 owner) |
| GET  | `/api/movies/:id/download` | Download movie (🔒) |

### Reviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/reviews?movie=:id` | List reviews |
| POST | `/api/reviews` | Submit review (🔒) |
| PATCH| `/api/reviews/:id/like` | Like review (🔒) |
| DELETE| `/api/reviews/:id` | Delete review (🔒 owner) |

### Comments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/comments?movie=:id` | List comments |
| POST | `/api/comments` | Post comment (🔒) |
| PATCH| `/api/comments/:id/like` | Like comment (🔒) |
| DELETE| `/api/comments/:id` | Delete comment (🔒 owner) |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/users/:id` | Public profile |
| GET  | `/api/users/:id/movies` | User's movies |
| GET  | `/api/users/:id/activity` | User's activity |
| GET  | `/api/users/:id/feed` | Following feed (🔒) |
| POST | `/api/users/:id/follow` | Follow user (🔒) |
| DELETE| `/api/users/:id/follow` | Unfollow user (🔒) |
| POST | `/api/users/watchlist/:movieId` | Add to watchlist (🔒) |
| DELETE| `/api/users/watchlist/:movieId` | Remove from watchlist (🔒) |

🔒 = Requires `Authorization: Bearer <token>` header

---

## Sample Credentials (after `npm run seed`)

| Email | Password |
|-------|----------|
| james@safariflix.ke | Password123! |
| wanjiku@safariflix.ke | Password123! |
| amina@safariflix.ke | Password123! |
| kevo@safariflix.ke | Password123! |
| otieno@safariflix.ke | Password123! |

---

## Color Scheme

| Color | Hex | Usage |
|-------|-----|-------|
| 🟢 Primary Green | `#008000` | Buttons, accents, active states |
| ⚫ Black | `#000000` | Background, secondary |
| 🔴 Red | `#FF0000` | Danger, hot badges, accent |
| ⬜ White | `#ffffff` | Text, dividers |

Background uses a subtle Kenyan flag gradient (black/red/white/green/white/red/black).

---

## Deployment

### MongoDB Atlas
1. Create a free cluster at mongodb.com/atlas
2. Get your connection string
3. Set `MONGODB_URI` in `.env`

### Render / Railway / Heroku
1. Push to GitHub
2. Connect your repo
3. Set environment variables
4. Deploy — it just works!

---

Made with ❤ in Kenya 🇰🇪 | SafariFlix Team
