require('dotenv').config();
const axios = require('axios');
const cheerio = require('cheerio');
const mongoose = require('mongoose');
const Article = require('./src/models/Article');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const db = mongoose.connection;
db.on('error', console.error.bind(console, '❌ MongoDB connection error:'));
db.once('open', () => {
  console.log('✅ Connected to MongoDB');
});

// Scrape BeyondChats blogs
async function scrapeBeyondChatsBlogs() {
  try {
    console.log('🔍 Scraping BeyondChats blogs...');
    
    const url = 'https://beyondchats.com/blogs/';
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    const articles = [];

    // Find all article cards/links - adjust selectors based on actual HTML structure
    // This is a generic approach, you may need to adjust selectors
    $('article, .blog-post, .post-item, a[href*="/blog"]').each((index, element) => {
      const $elem = $(element);
      
      // Try to extract title
      let title = $elem.find('h1, h2, h3, .title, .post-title').first().text().trim();
      if (!title) {
        title = $elem.find('a').first().text().trim();
      }
      
      // Try to extract URL
      let articleUrl = $elem.find('a').first().attr('href');
      if (!articleUrl && $elem.is('a')) {
        articleUrl = $elem.attr('href');
      }
      
      // Make URL absolute if it's relative
      if (articleUrl && !articleUrl.startsWith('http')) {
        articleUrl = `https://beyondchats.com${articleUrl}`;
      }
      
      // Try to extract excerpt/content
      let content = $elem.find('p, .excerpt, .description').first().text().trim();
      
      // Try to extract date
      let publishedDate = $elem.find('.date, time, .published').first().text().trim();
      
      if (title && articleUrl) {
        articles.push({
          title,
          content: content || 'Content to be fetched',
          sourceUrl: articleUrl,
          author: 'BeyondChats',
          publishedDate: publishedDate ? new Date(publishedDate) : null,
          isOriginal: true,
        });
      }
    });

    // Get last 5 articles (oldest from the last page)
    const oldestArticles = articles.slice(-5);
    
    console.log(`📄 Found ${oldestArticles.length} articles to scrape`);

    // Fetch full content for each article
    for (const article of oldestArticles) {
      try {
        console.log(`\n📖 Fetching: ${article.title}`);
        const articleResponse = await axios.get(article.sourceUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
        
        const $article = cheerio.load(articleResponse.data);
        
        // Extract main content - adjust selectors based on actual HTML
        let fullContent = '';
        $article('article p, .content p, .post-content p, .entry-content p').each((i, elem) => {
          fullContent += $article(elem).text().trim() + '\n\n';
        });
        
        if (fullContent) {
          article.content = fullContent.trim();
        }

        // Calculate metadata
        const wordCount = article.content.split(/\s+/).length;
        article.metadata = {
          wordCount,
          readingTime: Math.ceil(wordCount / 200), // Average reading speed
        };

        // Save to database
        const existingArticle = await Article.findOne({ sourceUrl: article.sourceUrl });
        
        if (!existingArticle) {
          const newArticle = await Article.create(article);
          console.log(`✅ Saved: ${newArticle.title}`);
        } else {
          console.log(`⏭️  Already exists: ${article.title}`);
        }

        // Be nice to the server - wait 1 second between requests
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Error fetching ${article.sourceUrl}:`, error.message);
      }
    }

    console.log('\n✅ Scraping completed!');
    
  } catch (error) {
    console.error('❌ Scraping error:', error.message);
  } finally {
    mongoose.connection.close();
    console.log('👋 Database connection closed');
  }
}
scrapeBeyondChatsBlogs();