const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Article title is required'],
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Article content is required'],
    },
    sourceUrl: {
      type: String,
      required: [true, 'Source URL is required'],
      trim: true,
    },
    author: {
      type: String,
      default: 'Unknown',
      trim: true,
    },
    publishedDate: {
      type: Date,
      default: null,
    },
    scrapedDate: {
      type: Date,
      default: Date.now,
    },
    isOriginal: {
      type: Boolean,
      default: true,
    },
    optimizedVersion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      default: null,
    },
    originalArticle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      default: null,
    },
    references: [
      {
        title: String,
        url: String,
      },
    ],
    metadata: {
      wordCount: Number,
      readingTime: Number,
      category: String,
      tags: [String],
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
articleSchema.index({ title: 1 });
articleSchema.index({ isOriginal: 1 });
articleSchema.index({ createdAt: -1 });

// Virtual for article URL slug
articleSchema.virtual('slug').get(function () {
  return this.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
});

const Article = mongoose.model('Article', articleSchema);

module.exports = Article;