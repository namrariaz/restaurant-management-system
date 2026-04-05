const express = require('express');
const router = express.Router();
const { db } = require('../database/db');

// Get all menu items
router.get('/', (req, res) => {
    const { category } = req.query;
    
    let query = 'SELECT * FROM menu_items WHERE available = 1';
    const params = [];
    
    if (category && category !== 'all') {
        query += ' AND category = ?';
        params.push(category);
    }
    
    db.all(query, params, (err, items) => {
        if (err) {
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch menu items'
            });
        }
        
        res.json({
            success: true,
            data: items
        });
    });
});

// Search menu items
router.get('/search', (req, res) => {
    const { q } = req.query;
    
    if (!q) {
        return res.status(400).json({
            success: false,
            error: 'Search query is required'
        });
    }
    
    db.all(
        `SELECT * FROM menu_items 
         WHERE available = 1 
         AND (name LIKE ? OR description LIKE ?)`,
        [`%${q}%`, `%${q}%`],
        (err, items) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Search failed'
                });
            }
            
            res.json({
                success: true,
                data: items
            });
        }
    );
});

module.exports = router;