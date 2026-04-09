const express = require('express');
const router  = express.Router();
const { Comment, Activity } = require('../models/Review');
const { protect, optionalAuth } = require('../middleware/auth');

// GET /api/comments?movie=:id  — list comments (with threaded replies)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { movie, parent = null, page = 1, limit = 20 } = req.query;
    if (!movie) return res.status(400).json({ message: 'movie query param required.' });

    const filter = { movie, parent: parent || null };

    const comments = await Comment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user', 'username avatar');

    // For top-level comments, also fetch reply counts
    const withReplyCounts = await Promise.all(comments.map(async c => {
      const obj = c.toJSON();
      if (!parent) {
        obj.replyCount = await Comment.countDocuments({ parent: c._id });
      }
      return obj;
    }));

    const total = await Comment.countDocuments(filter);
    res.json({ comments: withReplyCounts, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/comments — post a comment or reply
router.post('/', protect, async (req, res) => {
  try {
    const { movieId, text, parentId } = req.body;
    if (!movieId) return res.status(400).json({ message: 'movieId is required.' });
    if (!text || !text.trim()) return res.status(400).json({ message: 'Comment text is required.' });
    if (text.length > 1000)   return res.status(400).json({ message: 'Comment too long (max 1000 chars).' });

    const comment = await Comment.create({
      movie:  movieId,
      user:   req.user._id,
      text:   text.trim(),
      parent: parentId || null,
    });

    await comment.populate('user', 'username avatar');

    await Activity.create({ user: req.user._id, type: 'comment', movie: movieId, comment: comment._id });

    res.status(201).json({ comment });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/comments/:id/like
router.patch('/:id/like', protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: 'Comment not found.' });

    const idx = comment.likes.indexOf(req.user._id);
    if (idx === -1) comment.likes.push(req.user._id);
    else            comment.likes.splice(idx, 1);
    await comment.save();

    res.json({ liked: idx === -1, likeCount: comment.likes.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/comments/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: 'Comment not found.' });
    if (String(comment.user) !== String(req.user._id) && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorized.' });

    // Delete replies too
    await Comment.deleteMany({ parent: comment._id });
    await comment.deleteOne();

    res.json({ message: 'Comment deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
