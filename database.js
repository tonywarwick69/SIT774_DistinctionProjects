const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');

// Create database file path
const dbPath = path.join(__dirname, 'quantumStore.sqlite');

// Create and connect to database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    process.exit(1);
  }
  console.log('Connected to SQLite database at:', dbPath);
});

// Initialize database with all tables and sample data
db.serialize(() => {
  console.log('\n=== Creating Tables ===');
  
  // Create Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating users table:', err.message);
    } else {
      console.log('✓ Users table created');
    }
  });

  // Create Products table
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      discount_price DECIMAL(10,2),
      description TEXT,
      image_url TEXT,
      stock_quantity INTEGER DEFAULT 0,
      rating DECIMAL(2,1) DEFAULT 0.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating products table:', err.message);
    } else {
      console.log('✓ Products table created');
    }
  });

  // Create Feedback table
  db.run(`
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      item_name TEXT,
      product_id INTEGER,
      date TEXT NOT NULL,
      rating INTEGER NOT NULL,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products (id)
    )
  `, (err) => {
    if (err) {
      console.error('Error creating feedback table:', err.message);
    } else {
      console.log('✓ Feedback table created');
    }
  });

  console.log('\n=== Inserting Sample Data ===');

  // Insert admin user
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.run(`
    INSERT OR REPLACE INTO users (id, username, password, role) 
    VALUES (1, ?, ?, ?)
  `, ['admin', hashedPassword, 'admin'], (err) => {
    if (err) {
      console.error('Error inserting admin user:', err.message);
    } else {
      console.log('✓ Admin user created (username: admin, password: admin123)');
    }
  });

  // Insert sample products
  const productsStmt = db.prepare(`
    INSERT OR REPLACE INTO products (id, name, category, price, discount_price, description, image_url, stock_quantity, rating)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const products = [
    [1, 'Intel Core i9-14900K', 'CPU', 599.99, 549.99, 'Ultra AI Powered Processor with 24 cores and 32 threads', '/images/intel-core-i9.png', 25, 4.8],
    [2, 'Viewsonic Monitor 24 Inches', 'Monitor', 2999.99, 2499.99, 'High Performance Monitor with 4K resolution and 144Hz refresh rate', '/images/view-sonic-24Inches.png', 15, 4.0],
    [3, 'NVIDIA RTX 5090 Graphics Card', 'VGA', 3999.99, 3499.99, 'Ultimate Gaming Graphics Card with Ray Tracing and DLSS 3.0', '/images/asus-tuf-rtx-5090.png', 8, 4.9],
    [4, 'MacBook Air M4', 'Laptop', 2999.99, 2499.99, 'Apple Silicon M4 chip with 16GB RAM and 512GB SSD', '/images/macbook-air-m4.jpg', 12, 4.5],
    [5, 'ASUS ROG Monitor 27 Inches 144Hz', 'Monitor', 449.99, 399.99, '27-inch Gaming Monitor with 144Hz refresh rate and G-Sync', '/images/quantum-gaming-pc.jpg', 20, 4.6],
    [6, 'RTX 4080 Gaming Graphics Card', 'VGA', 1199.99, 1099.99, 'High-end Gaming Graphics Card with excellent 4K performance', '/images/quantum-gaming-pc.jpg', 18, 4.4],
    [7, 'AMD Ryzen 9 7950X', 'CPU', 699.99, 649.99, '16-core 32-thread processor for extreme performance', '/images/quantum-gaming-pc.jpg', 15, 4.7],
    [8, 'Samsung 49" Odyssey G9', 'Monitor', 1499.99, 1299.99, 'Ultra-wide curved gaming monitor with 240Hz', '/images/quantum-gaming-pc.jpg', 10, 4.6],
    [9, 'Corsair Vengeance 32GB DDR5', 'RAM', 199.99, 179.99, 'High-speed DDR5 memory for gaming and productivity', '/images/quantum-gaming-pc.jpg', 50, 4.5],
    [10, 'Samsung 990 PRO 2TB SSD', 'Storage', 249.99, 229.99, 'PCIe 4.0 NVMe M.2 SSD with blazing fast speeds', '/images/quantum-gaming-pc.jpg', 30, 4.8]
  ];

  products.forEach(product => {
    productsStmt.run(product, (err) => {
      if (err) {
        console.error('Error inserting product:', err.message);
      }
    });
  });

  productsStmt.finalize((err) => {
    if (err) {
      console.error('Error finalizing products:', err.message);
    } else {
      console.log(`✓ ${products.length} products inserted`);
    }
  });

  // Insert sample feedback
  const feedbackStmt = db.prepare(`
    INSERT OR REPLACE INTO feedback (id, name, email, item_name, product_id, date, rating, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const feedbacks = [
    [1, 'John Smith', 'john.smith@email.com', null, 1, '2025-01-15', 5, 'Amazing processor! Handles all my gaming and video editing needs perfectly.', '2025-01-16T10:30:00.000Z'],
    [2, 'Sarah Johnson', 'sarah.j@email.com', null, 3, '2025-01-20', 5, 'Best graphics card I have ever owned. Ray tracing is mind-blowing!', '2025-01-21T14:20:00.000Z'],
    [3, 'Mike Wilson', 'mike.w@email.com', null, 2, '2025-01-18', 4, 'Great monitor but a bit pricey. Picture quality is excellent though.', '2025-01-19T09:15:00.000Z'],
    [4, 'Emily Brown', 'emily.b@email.com', null, 4, '2025-01-22', 5, 'M4 chip is incredibly fast. Battery life is outstanding!', '2025-01-23T16:45:00.000Z'],
    [5, 'David Lee', 'david.lee@email.com', null, 6, '2025-01-25', 4, 'Solid performance for 4K gaming. Runs cool and quiet.', '2025-01-26T11:00:00.000Z']
  ];

  feedbacks.forEach(feedback => {
    feedbackStmt.run(feedback, (err) => {
      if (err) {
        console.error('Error inserting feedback:', err.message);
      }
    });
  });

  feedbackStmt.finalize((err) => {
    if (err) {
      console.error('Error finalizing feedback:', err.message);
    } else {
      console.log(`✓ ${feedbacks.length} feedback entries inserted`);
    }

    // Verify data insertion
    console.log('\n=== Verification ===');
    
    db.get('SELECT COUNT(*) as count FROM users', [], (err, row) => {
      if (!err) console.log(`Users in database: ${row.count}`);
    });
    
    db.get('SELECT COUNT(*) as count FROM products', [], (err, row) => {
      if (!err) console.log(`Products in database: ${row.count}`);
    });
    
    db.get('SELECT COUNT(*) as count FROM feedback', [], (err, row) => {
      if (!err) {
        console.log(`Feedback entries in database: ${row.count}`);
        
        // Close database
        db.close((err) => {
          if (err) {
            console.error('Error closing database:', err.message);
          } else {
            console.log('\n✓ Database initialized successfully!');
            console.log('You can now start your server with: npm start');
          }
        });
      }
    });
  });
});