const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(process.env.DB_PATH || './database.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
const initializeDatabase = () => {
    db.serialize(() => {
        // Users table
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                firstname TEXT NOT NULL,
                lastname TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                phone TEXT NOT NULL,
                password TEXT NOT NULL,
                newsletter BOOLEAN DEFAULT 0,
                loyalty_points INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Addresses table
        db.run(`
            CREATE TABLE IF NOT EXISTS addresses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                type TEXT NOT NULL,
                address TEXT NOT NULL,
                area TEXT NOT NULL,
                city TEXT NOT NULL,
                is_default BOOLEAN DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
        `);

        // Payment methods table
        db.run(`
            CREATE TABLE IF NOT EXISTS payment_methods (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                last4 TEXT NOT NULL,
                cardholder TEXT NOT NULL,
                expiry_month INTEGER NOT NULL,
                expiry_year INTEGER NOT NULL,
                is_default BOOLEAN DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
        `);

        // Orders table
        db.run(`
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                order_number TEXT UNIQUE NOT NULL,
                subtotal REAL NOT NULL,
                delivery_fee REAL NOT NULL,
                discount REAL DEFAULT 0,
                tax REAL NOT NULL,
                total REAL NOT NULL,
                order_type TEXT NOT NULL,
                payment_method TEXT NOT NULL,
                status TEXT DEFAULT 'confirmed',
                special_instructions TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                estimated_delivery DATETIME,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        `);

        // Order items table
        db.run(`
            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL,
                item_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                price REAL NOT NULL,
                quantity INTEGER NOT NULL,
                FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
            )
        `);

        // Order delivery info table
        db.run(`
            CREATE TABLE IF NOT EXISTS order_delivery_info (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL,
                fullname TEXT NOT NULL,
                phone TEXT NOT NULL,
                address TEXT NOT NULL,
                area TEXT NOT NULL,
                city TEXT NOT NULL,
                instructions TEXT,
                FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
            )
        `);

        // Order pickup info table
        db.run(`
            CREATE TABLE IF NOT EXISTS order_pickup_info (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL,
                pickup_time TEXT NOT NULL,
                phone TEXT NOT NULL,
                FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
            )
        `);

        // User preferences table
        db.run(`
            CREATE TABLE IF NOT EXISTS user_preferences (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                dietary_vegetarian BOOLEAN DEFAULT 0,
                dietary_vegan BOOLEAN DEFAULT 0,
                dietary_gluten_free BOOLEAN DEFAULT 0,
                dietary_halal BOOLEAN DEFAULT 0,
                dietary_kosher BOOLEAN DEFAULT 0,
                allergy_nuts BOOLEAN DEFAULT 0,
                allergy_dairy BOOLEAN DEFAULT 0,
                allergy_eggs BOOLEAN DEFAULT 0,
                allergy_seafood BOOLEAN DEFAULT 0,
                allergy_soy BOOLEAN DEFAULT 0,
                spice_level TEXT DEFAULT 'medium',
                notification_email BOOLEAN DEFAULT 1,
                notification_sms BOOLEAN DEFAULT 0,
                notification_promotional BOOLEAN DEFAULT 1,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
        `);

        // Menu items table
        db.run(`
            CREATE TABLE IF NOT EXISTS menu_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price REAL NOT NULL,
                description TEXT,
                image TEXT,
                calories INTEGER,
                rating REAL DEFAULT 0,
                reviews INTEGER DEFAULT 0,
                available BOOLEAN DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Insert sample menu items
        const sampleMenuItems = [
            { name: 'Greek Salad', category: 'salad', price: 12.99, description: 'Fresh vegetables with feta cheese', calories: 250, rating: 4.5, reviews: 124 },
            { name: 'Grilled Salmon', category: 'main', price: 24.99, description: 'Atlantic salmon with herbs', calories: 450, rating: 4.8, reviews: 89 },
            { name: 'Caesar Salad', category: 'salad', price: 10.99, description: 'Classic caesar with croutons', calories: 300, rating: 4.3, reviews: 156 },
            { name: 'Beef Steak', category: 'main', price: 28.99, description: 'Premium beef with sides', calories: 650, rating: 4.9, reviews: 203 },
            { name: 'Chocolate Cake', category: 'dessert', price: 8.99, description: 'Rich chocolate dessert', calories: 420, rating: 4.7, reviews: 178 },
            { name: 'Fresh Juice', category: 'beverage', price: 5.99, description: 'Freshly squeezed orange juice', calories: 120, rating: 4.4, reviews: 92 }
        ];

        // Check if menu items exist
        db.get("SELECT COUNT(*) as count FROM menu_items", (err, row) => {
            if (err) {
                console.error('Error checking menu items:', err);
                return;
            }
            
            if (row.count === 0) {
                const stmt = db.prepare(`
                    INSERT INTO menu_items (name, category, price, description, calories, rating, reviews) 
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `);
                
                sampleMenuItems.forEach(item => {
                    stmt.run(item.name, item.category, item.price, item.description, item.calories, item.rating, item.reviews);
                });
                
                stmt.finalize();
                console.log('Sample menu items inserted');
            }
        });

        console.log('Database initialized successfully');
    });
};

module.exports = { db, initializeDatabase };