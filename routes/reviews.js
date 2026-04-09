const express = require('express');
const router  = express.Router();
const { Review, Activity } = require('../models/Review');
const Movie   = require('../models/Movie');
const { protect, optionalAuth } = require('../middleware/auth');

// GET /api/reviews?movie=:id  — list reviews for a movie
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { movie, user, page = 1, limit = 10, sort = '-createdAt' } = req.query;
    const filter = {};
    if (movie) filter.movie = movie;
    if (user)  filter.user  = user;

    const reviews = await Review.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user', 'username avatar');

    const total = await Review.countDocuments(filter);
    res.json({ reviews, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/reviews — create or update own review
router.post('/', protect, async (req, res) => {
  try {
    const { movieId, rating, text } = req.body;
    if (!movieId) return res.status(400).json({ message: 'movieId is required.' });
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be 1–5.' });
    if (!text || text.trim().length < 10)    return res.status(400).json({ message: 'Review must be at least 10 characters.' });

    const movie = await Movie.findById(movieId);
    if (!movie) return res.status(404).json({ message: 'Movie not found.' });

    // Upsert: update if exists, else create
    const review = await Review.findOneAndUpdate(
      { movie: movieId, user: req.user._id },
      { rating, text: text.trim() },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate('user', 'username avatar');

    await movie.updateRating();

    await Activity.create({ user: req.user._id, type: 'review', movie: movie._id, review: review._id });

    res.status(201).json({ review });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/reviews/:id/like — toggle like
router.patch('/:id/like', protect, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found.' });

    const idx = review.likes.indexOf(req.user._id);
    if (idx === -1) review.likes.push(req.user._id);
    else            review.likes.splice(idx, 1);
    await review.save();

    res.json({ liked: idx === -1, likeCount: review.likes.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/reviews/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorized.' });

    const movie = await Movie.findById(review.movie);
    await review.deleteOne();
    if (movie) await movie.updateRating();

    res.json({ message: 'Review deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
