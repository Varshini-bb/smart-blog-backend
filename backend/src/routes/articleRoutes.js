const express = require('express');
const router = express.Router();
const {
  getAllArticles,
  getArticleById,
  createArticle,
  updateArticle,
  deleteArticle,
  getArticlePairs,
} = require('../controllers/articleController');

// Article routes
router.route('/').get(getAllArticles).post(createArticle);

router.route('/pairs').get(getArticlePairs);

router
  .route('/:id')
  .get(getArticleById)
  .put(updateArticle)
  .delete(deleteArticle);

module.exports = router;