const express = require('express');
const session = require('express-session');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcrypt');

const app = express();
const port = 3000;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));
app.use('/images', express.static(path.join(__dirname, 'images')));
app.set('view engine', 'ejs');
app.set('views', './views');

// Session configuration
app.use(session({
  secret: 'quantum-computer-store-secret-key-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // Set to true in production with HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Database connection
const dbPath = path.join(__dirname, 'quantumStore.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    process.exit(1);
  } else {
    console.log('Connected to SQLite database.');
  }
});

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (req.session.user) {
    next();
  } else {
    res.redirect('/login');
  }
};

const requireAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') {
    next();
  } else {
    res.status(403).render('error', { 
      message: 'Access denied. Admin privileges required.',
      user: req.session.user 
    });
  }
};

// Routes

// Home page (public)
app.get('/', (req, res) => {


  db.all(`
    SELECT p.*, 
           COUNT(f.id) as feedback_count,
           AVG(f.rating) as avg_rating
    FROM products p
    LEFT JOIN feedback f ON p.id = f.product_id
    GROUP BY p.id
    ORDER BY p.created_at DESC
    LIMIT 8
  `, [], (err, products) => {
    if (err) {
      console.error('Error fetching products:', err.message);
      products = [];
    }
    
    res.render('index', {
      user: req.session.user,
      products: products,
      companyName: 'Quantum Computer',
      address: '75 Pigdons Rd, Waurn Ponds VIC 3216'
    });
  });
});

// Login routes
app.get('/login', (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  res.render('login', { error: null });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      console.error('Database error:', err.message);
      return res.render('login', { error: 'Database error occurred' });
    }
    
    if (!user) {
      return res.render('login', { error: 'Invalid username or password' });
    }
    
    if (bcrypt.compareSync(password, user.password)) {
      req.session.user = {
        id: user.id,
        username: user.username,
        role: user.role
      };
      res.redirect('/dashboard');
    } else {
      res.render('login', { error: 'Invalid username or password' });
    }
  });
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// Dashboard (protected)
app.get('/dashboard', requireAuth, (req, res) => {
  const queries = {
    products: 'SELECT COUNT(*) as count FROM products',
    feedback: 'SELECT COUNT(*) as count FROM feedback',
    avgRating: 'SELECT AVG(rating) as avg FROM feedback',
    recentFeedback: 'SELECT f.*, p.name as product_name FROM feedback f LEFT JOIN products p ON f.product_id = p.id ORDER BY f.created_at DESC LIMIT 5'
  };
  
  let stats = {};
  let completed = 0;
  const total = Object.keys(queries).length;
  
  Object.keys(queries).forEach(key => {
    db.all(queries[key], [], (err, result) => {
      if (!err) {
        if (key === 'recentFeedback') {
          stats[key] = result;
        } else if (key === 'avgRating') {
          stats[key] = result[0].avg ? parseFloat(result[0].avg).toFixed(1) : 0;
        } else {
          stats[key] = result[0].count;
        }
      }
      
      completed++;
      if (completed === total) {
        res.render('dashboard', {
          user: req.session.user,
          stats: stats,
          companyName: 'Quantum Computer'
        });
      }
    });
  });
});

// Products management
app.get('/products', requireAuth, (req, res) => {
  const search = req.query.search || '';
  const category = req.query.category || '';
  
  let query = 'SELECT * FROM products WHERE 1=1';
  let params = [];
  
  if (search) {
    query += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  
  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  
  query += ' ORDER BY name';
  
  db.all(query, params, (err, products) => {
    if (err) {
      console.error('Error fetching products:', err.message);
      products = [];
    }
    
    // Get categories for filter
    db.all('SELECT DISTINCT category FROM products ORDER BY category', [], (err, categories) => {
      res.render('products', {
        user: req.session.user,
        products: products,
        categories: categories || [],
        search: search,
        selectedCategory: category,
        companyName: 'Quantum Computer'
      });
    });
  });
});

// Add/Edit product (admin only)
app.get('/products/add', requireAdmin, (req, res) => {
  res.render('product-form', {
    user: req.session.user,
    product: null,
    action: 'add',
    companyName: 'Quantum Computer'
  });
});

app.get('/products/edit/:id', requireAdmin, (req, res) => {
  const productId = req.params.id;
  
  db.get('SELECT * FROM products WHERE id = ?', [productId], (err, product) => {
    if (err || !product) {
      return res.redirect('/products');
    }
    
    res.render('product-form', {
      user: req.session.user,
      product: product,
      action: 'edit',
      companyName: 'Quantum Computer'
    });
  });
});

// API endpoint to get product by ID
app.get('/api/product/:id', (req, res) => {
  const productId = req.params.id;
  
  db.get('SELECT * FROM products WHERE id = ?', [productId], (err, product) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Return product data formatted for cart
    res.json({
      id: product.id,
      name: product.name,
      price: product.discount_price || product.price,
      image_url: product.image_url,
      category: product.category,
      stock_quantity: product.stock_quantity
    });
  });
});

// Product detail route
app.get('/product/:id', (req, res) => {
  const productId = req.params.id;
  
  db.get('SELECT * FROM products WHERE id = ?', [productId], (err, product) => {
    if (err) {
      console.error('Error fetching product:', err.message);
      return res.redirect('/products');
    }
    
    if (!product) {
      return res.status(404).render('error', {
        message: 'Product not found',
        user: req.session.user,
        companyName: 'Quantum Computer',
        address: '75 Pigdons Rd, Waurn Ponds VIC 3216'
      });
    }
    
    res.render('productDetails', {
      user: req.session.user,
      product: product,
      companyName: 'Quantum Computer',
      address: '75 Pigdons Rd, Waurn Ponds VIC 3216'
    });
  });
});
app.post('/products/save', requireAdmin, (req, res) => {
  const { id, name, category, price, discount_price, description, image_url, stock_quantity } = req.body;
  
  if (id) {
    // Update existing product
    db.run(`
      UPDATE products 
      SET name=?, category=?, price=?, discount_price=?, description=?, image_url=?, stock_quantity=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `, [name, category, price, discount_price, description, image_url, stock_quantity, id], (err) => {
      if (err) {
        console.error('Error updating product:', err.message);
      }
      res.redirect('/products');
    });
  } else {
    // Add new product
    db.run(`
      INSERT INTO products (name, category, price, discount_price, description, image_url, stock_quantity)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [name, category, price, discount_price, description, image_url, stock_quantity], (err) => {
      if (err) {
        console.error('Error adding product:', err.message);
      }
      res.redirect('/products');
    });
  }
});

// Delete product (admin only)
app.post('/products/delete/:id', requireAdmin, (req, res) => {
  const productId = req.params.id;
  
  db.run('DELETE FROM products WHERE id = ?', [productId], (err) => {
    if (err) {
      console.error('Error deleting product:', err.message);
    }
    res.redirect('/products');
  });
});

// Feedback routes
app.get('/feedback', (req, res) => {
  // Get products for dropdown
  db.all('SELECT id, name FROM products ORDER BY name', [], (err, products) => {
    res.render('feedback', {
      user: req.session.user,
      products: products || [],
      companyName: 'Quantum Computer',
      address: '75 Pigdons Rd, Waurn Ponds VIC 3216'
    });
  });
});

app.post('/feedback/submit', (req, res) => {
  const { name, email, product_id, item_name, date, rating, message } = req.body;
  
  const now = new Date().toISOString();
  
  db.run(`
    INSERT INTO feedback (name, email, product_id, item_name, date, rating, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [name, email, product_id || null, item_name, date, parseInt(rating), message, now], function(err) {
    if (err) {
      console.error('Error inserting feedback:', err.message);
      return res.status(500).send('Error storing feedback');
    }
    
    // Get all feedback with average rating
    db.all(`
      SELECT f.*, p.name as product_name 
      FROM feedback f 
      LEFT JOIN products p ON f.product_id = p.id 
      ORDER BY f.created_at DESC
    `, [], (err, feedbacks) => {
      if (err) {
        console.error('Error retrieving feedback:', err.message);
        feedbacks = [];
      }
      
      let avgRating = null;
      if (feedbacks.length > 0) {
        const sum = feedbacks.reduce((acc, feedback) => acc + feedback.rating, 0);
        avgRating = (sum / feedbacks.length).toFixed(1);
      }
      
      res.render('feedback-success', {
        user: req.session.user,
        feedbacks: feedbacks,
        avgRating: avgRating,
        companyName: 'Quantum Computer',
        address: '75 Pigdons Rd, Waurn Ponds VIC 3216'
      });
    });
  });
});

// View all feedback (protected)
app.get('/feedback/all', requireAuth, (req, res) => {
  db.all(`
    SELECT f.*, p.name as product_name 
    FROM feedback f 
    LEFT JOIN products p ON f.product_id = p.id 
    ORDER BY f.created_at DESC
  `, [], (err, feedbacks) => {
    if (err) {
      console.error('Error retrieving feedback:', err.message);
      feedbacks = [];
    }
    
    // Get rating counts for summary
    db.all(`
      SELECT rating, COUNT(*) as count
      FROM feedback 
      GROUP BY rating 
      ORDER BY rating DESC
    `, [], (err, ratingCounts) => {
      if (err) {
        console.error('Error retrieving rating counts:', err.message);
        ratingCounts = [];
      }
      
      const counts = {};
      ratingCounts.forEach(row => {
        counts[row.rating] = row.count;
      });
      
      res.render('feedback-list', {
        user: req.session.user,
        feedbacks: feedbacks,
        ratingCounts: counts,
        companyName: 'Quantum Computer',
        address: '75 Pigdons Rd, Waurn Ponds VIC 3216'
      });
    });
  });
});

// API endpoints for AJAX requests
app.get('/api/products', (req, res) => {
  const search = req.query.search || '';
  
  let query = 'SELECT * FROM products';
  let params = [];
  
  if (search) {
    query += ' WHERE name LIKE ? OR category LIKE ? OR description LIKE ?';
    params = [`%${search}%`, `%${search}%`, `%${search}%`];
  }
  
  db.all(query, params, (err, products) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ products: products, });
    }
  });
});

// Error handling
app.use((req, res) => {
  res.status(404).render('error', { 
    message: 'Page not found',
    user: req.session.user 
  });
});



// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed.');
    }
    process.exit(0);
  });
});

app.listen(port, () => {
  console.log(`Quantum Computer Store running at http://localhost:${port}`);
  console.log('Default login: username="admin", password="admin123"');
});