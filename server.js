require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

const app = express();


// ── SECURITY (FIXED CSP) ─────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://fonts.gstatic.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      mediaSrc: ["'self'", "blob:", "https:"],
      frameSrc: ["'self'", "https://www.youtube.com"],
      // 🔥 IMPORTANT FIX (prevents login/register failure)
      connectSrc: ["'self'", "http://localhost:7700", "*"],
    },
  },
}));


// ── MIDDLEWARE ───────────────────────────────────
app.use(cors({
  origin: '*',
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));


// ── RATE LIMIT ───────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { message: 'Too many requests. Try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Too many login attempts. Wait 15 minutes.' },
});

app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);


// ── STATIC FILES ─────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


// ── ROUTES ───────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/movies', require('./routes/movies'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/users', require('./routes/users'));


// ── HEALTH CHECK ─────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    app: 'SafariFlix',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});


// ── SPA FALLBACK ────────────────────────────────
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ message: 'API route not found' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


// ── GLOBAL ERROR HANDLER ────────────────────────
app.use((err, req, res, next) => {
  console.error('🔥 ERROR:', err);
  
  if (err.name === 'ValidationError') {
    const msgs = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ message: msgs.join('. ') });
  }
  
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ message: `${field} already exists` });
  }
  
  res.status(500).json({ message: err.message || 'Server error' });
});


// ── DATABASE CONNECTION (FIXED) ─────────────────
const PORT = process.env.PORT || 7700;
const MONGO = process.env.MONGODB_URI;

if (!MONGO) {
  console.error('❌ MONGODB_URI missing in .env');
  process.exit(1);
}

console.log('🔍 Connecting to MongoDB...');

mongoose.connect(MONGO, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log('✅ MongoDB connected');
    
    app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════╗
║   🎬 SafariFlix Server Running       ║
║   Port: ${PORT}                      ║
║   URL:  http://localhost:${PORT}     ║
╚══════════════════════════════════════╝
    `);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });


// ── GRACEFUL SHUTDOWN ──────────────────────────
process.on('SIGTERM', () => {
  console.log('Shutting down...');
  mongoose.connection.close(() => process.exit(0));
});


module.exports = app;