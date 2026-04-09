const express  = require('express');
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const router   = express.Router();
const Movie    = require('../models/Movie');
const { Activity } = require('../models/Review');
const { protect, optionalAuth } = require('../middleware/auth');

// ── Multer setup ───────────────────────────────
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads/videos')),
  filename:    (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});
const posterStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads/posters')),
  filename:    (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const videoFilter = (req, file, cb) => {
  const ok = /video\/(mp4|webm|x-msvideo|quicktime|x-matroska)/.test(file.mimetype);
  cb(ok ? null : new Error('Only video files are allowed.'), ok);
};
const imageFilter = (req, file, cb) => {
  const ok = /image\/(jpeg|png|webp|gif)/.test(file.mimetype);
  cb(ok ? null : new Error('Only image files are allowed.'), ok);
};

const uploadVideo  = multer({ storage: videoStorage,  fileFilter: videoFilter, limits: { fileSize: 2 * 1024 * 1024 * 1024 } }); // 2 GB
const uploadPoster = multer({ storage: posterStorage, fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } }); // 5 MB

// ── Helper: extract YouTube ID ─────────────────
function extractYouTubeId(url) {
  const rx = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/;
  const m  = url.match(rx);
  return m ? m[1] : null;
}

// ── GET /api/movies  — browse / search ─────────
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { q, category, genre, sort = 'newest', page = 1, limit = 20 } = req.query;
    const filter = { visibility: 'public' };

    if (q)        filter.$text = { $search: q };
    if (category) filter.category = category;
    if (genre)    filter.genre = { $regex: genre, $options: 'i' };

    const sortMap = {
      newest:   { createdAt: -1 },
      trending: { views: -1 },
      rating:   { averageRating: -1 },
      views:    { views: -1 },
    };

    const movies = await Movie.find(filter)
      .sort(sortMap[sort] || sortMap.newest)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('uploadedBy', 'username avatar');

    const total = await Movie.countDocuments(filter);
    res.json({ movies, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/movies/featured ───────────────────
router.get('/featured', async (req, res) => {
  try {
    const featured = await Movie.findOne({ isFeatured: true, visibility: 'public' })
      .populate('uploadedBy', 'username avatar');
    if (!featured) {
      const movie = await Movie.findOne({ visibility: 'public' }).sort({ averageRating: -1 });
      return res.json({ movie });
    }
    res.json({ movie: featured });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/movies/:id ────────────────────────
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id)
      .populate('uploadedBy', 'username avatar bio followers');
    if (!movie) return res.status(404).json({ message: 'Movie not found.' });

    // Increment view count (but not for the uploader's own views)
    if (!req.user || String(req.user._id) !== String(movie.uploadedBy._id)) {
      await movie.incrementViews();
    }
    res.json({ movie });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/movies  — upload new movie ───────
router.post('/', protect, uploadPoster.single('poster'), async (req, res) => {
  try {
    const { title, description, category, genre, language, year, duration, director, tags, sourceType, youtubeUrl, visibility } = req.body;

    if (!title)    return res.status(400).json({ message: 'Title is required.' });
    if (!category) return res.status(400).json({ message: 'Category is required.' });

    const data = {
      title, description, category, genre, language,
      year: year ? parseInt(year) : undefined,
      duration: duration ? parseInt(duration) : undefined,
      director,
      tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      uploadedBy: req.user._id,
      visibility: visibility || 'public',
    };

    if (req.file) {
      data.poster = `/uploads/posters/${req.file.filename}`;
    }

    if (sourceType === 'youtube' && youtubeUrl) {
      const ytId = extractYouTubeId(youtubeUrl);
      if (!ytId) return res.status(400).json({ message: 'Invalid YouTube URL.' });
      data.youtubeId  = ytId;
      data.videoUrl   = youtubeUrl;
      data.sourceType = 'youtube';
    } else {
      data.sourceType = 'upload';
    }

    const movie = await Movie.create(data);

    // Log activity
    await Activity.create({ user: req.user._id, type: 'upload', movie: movie._id });

    res.status(201).json({ movie });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── POST /api/movies/:id/video  — upload video file
router.post('/:id/video', protect, uploadVideo.single('video'), async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Movie not found.' });
    if (String(movie.uploadedBy) !== String(req.user._id))
      return res.status(403).json({ message: 'Not authorized.' });

    movie.videoUrl   = `/uploads/videos/${req.file.filename}`;
    movie.sourceType = 'upload';
    await movie.save();
    res.json({ movie });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── PATCH /api/movies/:id ──────────────────────
router.patch('/:id', protect, async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Movie not found.' });
    if (String(movie.uploadedBy) !== String(req.user._id) && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorized.' });

    const allowed = ['title', 'description', 'genre', 'language', 'year', 'duration', 'director', 'tags', 'visibility', 'isFeatured'];
    allowed.forEach(f => { if (req.body[f] !== undefined) movie[f] = req.body[f]; });
    await movie.save();
    res.json({ movie });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── DELETE /api/movies/:id ─────────────────────
router.delete('/:id', protect, async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Movie not found.' });
    if (String(movie.uploadedBy) !== String(req.user._id) && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorized.' });

    // Delete video file from disk
    if (movie.sourceType === 'upload' && movie.videoUrl) {
      const filePath = path.join(__dirname, '..', movie.videoUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await movie.deleteOne();
    res.json({ message: 'Movie deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/movies/:id/download ──────────────
router.get('/:id/download', protect, async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Movie not found.' });

    movie.downloads += 1;
    await movie.save();

    await Activity.create({ user: req.user._id, type: 'download', movie: movie._id });

    if (movie.sourceType === 'youtube') {
      return res.json({
        url: `https://www.youtube.com/watch?v=${movie.youtubeId}`,
        filename: `${movie.title}.mp4`,
        type: 'youtube',
        message: 'Open YouTube to download this video.',
      });
    }

    const filePath = path.join(__dirname, '..', movie.videoUrl);
    if (!fs.existsSync(filePath))
      return res.status(404).json({ message: 'Video file not found on server.' });

    res.download(filePath, `${movie.title}.mp4`);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
