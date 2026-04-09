const express  = require('express');
const router   = express.Router();
const User     = require('../models/User');
const Movie    = require('../models/Movie');
const { Activity } = require('../models/Review');
const { protect, optionalAuth } = require('../middleware/auth');

// GET /api/users/:id — public profile
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('followers', 'username avatar')
      .populate('following', 'username avatar');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/:id/movies — movies uploaded by user
router.get('/:id/movies', async (req, res) => {
  try {
    const { page = 1, limit = 20, sort = '-createdAt' } = req.query;
    const movies = await Movie.find({ uploadedBy: req.params.id, visibility: 'public' })
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Movie.countDocuments({ uploadedBy: req.params.id, visibility: 'public' });
    res.json({ movies, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/:id/activity — public activity feed
router.get('/:id/activity', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const activity = await Activity.find({ user: req.params.id })
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('movie',  'title poster category')
      .populate('target', 'username avatar');
    res.json({ activity });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/:id/feed — activity from users this user follows
router.get('/:id/feed', protect, async (req, res) => {
  try {
    if (String(req.user._id) !== req.params.id)
      return res.status(403).json({ message: 'Not authorized.' });

    const { page = 1, limit = 30 } = req.query;
    const followingIds = req.user.following;

    const feed = await Activity.find({ user: { $in: followingIds } })
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user',   'username avatar')
      .populate('movie',  'title poster category')
      .populate('target', 'username avatar');

    res.json({ feed });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/users/:id/follow — follow a user
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === String(req.user._id))
      return res.status(400).json({ message: 'You cannot follow yourself.' });

    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found.' });

    const alreadyFollowing = req.user.following.includes(target._id);
    if (alreadyFollowing)
      return res.status(400).json({ message: 'Already following.' });

    await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: target._id } });
    await User.findByIdAndUpdate(target._id,   { $addToSet: { followers: req.user._id } });

    await Activity.create({ user: req.user._id, type: 'follow', target: target._id });

    res.json({ message: `Now following ${target.username}.`, followerCount: target.followers.length + 1 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/users/:id/follow — unfollow
router.delete('/:id/follow', protect, async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found.' });

    await User.findByIdAndUpdate(req.user._id, { $pull: { following: target._id } });
    await User.findByIdAndUpdate(target._id,   { $pull: { followers: req.user._id } });

    res.json({ message: `Unfollowed ${target.username}.`, followerCount: target.followers.length - 1 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/users/watchlist/:movieId — add to watchlist
router.post('/watchlist/:movieId', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { watchlist: req.params.movieId } });
    res.json({ message: 'Added to watchlist.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/users/watchlist/:movieId
router.delete('/watchlist/:movieId', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $pull: { watchlist: req.params.movieId } });
    res.json({ message: 'Removed from watchlist.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/me/watchlist
router.get('/me/watchlist', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('watchlist');
    res.json({ watchlist: user.watchlist });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
