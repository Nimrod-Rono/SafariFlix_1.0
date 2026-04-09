// ── Review Model ──────────────────────────────
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  movie:  { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
  user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User',  required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  text:   { type: String, required: true, minlength: 10, maxlength: 2000 },
  likes:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, {
  timestamps: true,
});

// One review per user per movie
reviewSchema.index({ movie: 1, user: 1 }, { unique: true });

// After save, update movie's average rating
reviewSchema.post('save', async function () {
  const Movie = mongoose.model('Movie');
  const movie = await Movie.findById(this.movie);
  if (movie) await movie.updateRating();
});

reviewSchema.post('deleteOne', { document: true }, async function () {
  const Movie = mongoose.model('Movie');
  const movie = await Movie.findById(this.movie);
  if (movie) await movie.updateRating();
});

const Review = mongoose.model('Review', reviewSchema);


// ── Comment Model ─────────────────────────────
const commentSchema = new mongoose.Schema({
  movie:    { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
  user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User',  required: true },
  text:     { type: String, required: true, maxlength: 1000 },
  parent:   { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null }, // for threaded replies
  likes:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

commentSchema.virtual('likeCount').get(function () { return this.likes.length; });

const Comment = mongoose.model('Comment', commentSchema);


// ── Activity Model ────────────────────────────
const activitySchema = new mongoose.Schema({
  user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['upload', 'review', 'comment', 'follow', 'like', 'download'],
    required: true,
  },
  movie:   { type: mongoose.Schema.Types.ObjectId, ref: 'Movie',   default: null },
  target:  { type: mongoose.Schema.Types.ObjectId, ref: 'User',    default: null }, // e.g. followed user
  review:  { type: mongoose.Schema.Types.ObjectId, ref: 'Review',  default: null },
  comment: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
  meta:    { type: mongoose.Schema.Types.Mixed, default: {} },
}, {
  timestamps: true,
});

activitySchema.index({ user: 1, createdAt: -1 });

const Activity = mongoose.model('Activity', activitySchema);


module.exports = { Review, Comment, Activity };
