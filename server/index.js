const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const axios = require('axios');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database setup
const db = new sqlite3.Database('./database.sqlite', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initDatabase();
  }
});

// Initialize database tables
function initDatabase() {
  db.run(`CREATE TABLE IF NOT EXISTS search_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT NOT NULL,
    repo_name TEXT NOT NULL,
    description TEXT,
    owner TEXT NOT NULL,
    stars INTEGER DEFAULT 0,
    language TEXT,
    url TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
}

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Search GitHub repositories
app.post('/api/search', async (req, res) => {
  try {
    const { keyword } = req.body;
    
    if (!keyword || keyword.trim() === '') {
      return res.status(400).json({ error: 'Keyword is required' });
    }

    // Fetch data from GitHub API
    const response = await axios.get(`https://api.github.com/search/repositories`, {
      params: {
        q: keyword,
        sort: 'stars',
        order: 'desc',
        per_page: 20
      },
      headers: {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'api-webapp'
      }
    });

    const repositories = response.data.items;
    
    // Store results in database
    const stmt = db.prepare(`
      INSERT INTO search_results (keyword, repo_name, description, owner, stars, language, url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    repositories.forEach(repo => {
      stmt.run([
        keyword,
        repo.name,
        repo.description || '',
        repo.owner.login,
        repo.stargazers_count,
        repo.language || 'Unknown',
        repo.html_url
      ]);
    });

    stmt.finalize();

    res.json({
      success: true,
      count: repositories.length,
      data: repositories
    });

  } catch (error) {
    console.error('Error searching repositories:', error.message);
    
    if (error.response?.status === 403) {
      res.status(429).json({ 
        error: 'Rate limit exceeded. Please try again later.',
        details: 'GitHub API rate limit reached'
      });
    } else {
      res.status(500).json({ 
        error: 'Failed to search repositories',
        details: error.message
      });
    }
  }
});

// Get all stored results
app.get('/api/results', (req, res) => {
  const { page = 1, limit = 10, keyword } = req.query;
  const offset = (page - 1) * limit;
  
  let query = `
    SELECT * FROM search_results 
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `;
  
  let params = [limit, offset];
  
  if (keyword) {
    query = `
      SELECT * FROM search_results 
      WHERE keyword LIKE ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;
    params = [`%${keyword}%`, limit, offset];
  }

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching results:', err);
      return res.status(500).json({ error: 'Failed to fetch results' });
    }
    
    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM search_results';
    let countParams = [];
    
    if (keyword) {
      countQuery = 'SELECT COUNT(*) as total FROM search_results WHERE keyword LIKE ?';
      countParams = [`%${keyword}%`];
    }
    
    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        console.error('Error counting results:', err);
        return res.status(500).json({ error: 'Failed to count results' });
      }
      
      res.json({
        data: rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      });
    });
  });
});

// Get unique keywords
app.get('/api/keywords', (req, res) => {
  db.all('SELECT DISTINCT keyword FROM search_results ORDER BY keyword', (err, rows) => {
    if (err) {
      console.error('Error fetching keywords:', err);
      return res.status(500).json({ error: 'Failed to fetch keywords' });
    }
    
    res.json({
      keywords: rows.map(row => row.keyword)
    });
  });
});

// Delete a result
app.delete('/api/results/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM search_results WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting result:', err);
      return res.status(500).json({ error: 'Failed to delete result' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Result not found' });
    }
    
    res.json({ success: true, message: 'Result deleted successfully' });
  });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
