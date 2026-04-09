const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: {
    type: String,
    enum: ['local', 'swahili', 'kikuyu', 'luo'],
    required: true,
  },
  genre:    { type: String, default: '' },
  language: { type: String, default: '' },
  year:     { type: Number },
  duration: { type: Number }, // minutes
  director: { type: String, default: '' },
  tags:     [{ type: String }],

  // Media
  poster:    { type: String, default: '' },  // URL or path
  videoUrl:  { type: String, default: '' },  // uploaded file path or YouTube URL
  youtubeId: { type: String, default: '' },  // extracted YouTube video ID
  sourceType:{ type: String, enum: ['upload', 'youtube'], default: 'upload' },

  // Ownership
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // Stats
  views:     { type: Number, default: 0 },
  downloads: { type: Number, default: 0 },

  // Computed from reviews
  averageRating: { type: Number, default: 0 },
  reviewCount:   { type: Number, default: 0 },

  visibility: { type: String, enum: ['public', 'private', 'unlisted'], default: 'public' },
  isFeatured: { type: Boolean, default: false },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

// Full-text search index
movieSchema.index({ title: 'text', description: 'text', tags: 'text', genre: 'text' });

// Increment views
movieSchema.methods.incrementViews = function () {
  this.views += 1;
  return this.save();
};

// Recalculate average rating (called after review save/delete)
movieSchema.methods.updateRating = async function () {
  const Review = mongoose.model('Review');
  const stats  = await Review.aggregate([
    { $match: { movie: this._id } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  this.averageRating = stats.length ? Math.round(stats[0].avg * 10) / 10 : 0;
  this.reviewCount   = stats.length ? stats[0].count : 0;
  return this.save();
};

module.exports = mongoose.model('Movie', movieSchema);
