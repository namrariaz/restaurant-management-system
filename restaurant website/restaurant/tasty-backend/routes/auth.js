const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { db } = require('../database/db');

// Register
router.post('/register', [
    body('firstname').notEmpty().trim(),
    body('lastname').notEmpty().trim(),
    body('email').isEmail().normalizeEmail(),
    body('phone').notEmpty().trim(),
    body('password').isLength({ min: 8 })
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    const { firstname, lastname, email, phone, password, newsletter } = req.body;

    try {
        // Check if user exists
        db.get('SELECT id FROM users WHERE email = ?', [email], async (err, user) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Database error'
                });
            }

            if (user) {
                return res.status(400).json({
                    success: false,
                    error: 'User already exists'
                });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert user
            db.run(
                `INSERT INTO users (firstname, lastname, email, phone, password, newsletter) 
                VALUES (?, ?, ?, ?, ?, ?)`,
                [firstname, lastname, email, phone, hashedPassword, newsletter ? 1 : 0],
                function(err) {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            error: 'Failed to create user'
                        });
                    }

                    const userId = this.lastID;

                    // Create default preferences
                    db.run(
                        'INSERT INTO user_preferences (user_id) VALUES (?)',
                        [userId],
                        (err) => {
                            if (err) console.error('Failed to create user preferences:', err);
                        }
                    );

                    // Generate token
                    const token = jwt.sign(
                        { userId: userId },
                        process.env.JWT_SECRET,
                        { expiresIn: '7d' }
                    );

                    res.status(201).json({
                        success: true,
                        data: {
                            user: {
                                id: userId,
                                firstname,
                                lastname,
                                email,
                                phone
                            },
                            token
                        }
                    });
                }
            );
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            error: 'Server error'
        });
    }
});

// Login
router.post('/login', [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    const { email, password } = req.body;

    try {
        db.get(
            'SELECT * FROM users WHERE email = ?',
            [email],
            async (err, user) => {
                if (err) {
                    return res.status(500).json({
                        success: false,
                        error: 'Database error'
                    });
                }

                if (!user) {
                    return res.status(401).json({
                        success: false,
                        error: 'Invalid credentials'
                    });
                }

                // Check password
                const isMatch = await bcrypt.compare(password, user.password);
                if (!isMatch) {
                    return res.status(401).json({
                        success: false,
                        error: 'Invalid credentials'
                    });
                }

                // Generate token
                const token = jwt.sign(
                    { userId: user.id },
                    process.env.JWT_SECRET,
                    { expiresIn: '7d' }
                );

                // Remove password from response
                delete user.password;

                res.json({
                    success: true,
                    data: {
                        user,
                        token
                    }
                });
            }
        );
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            error: 'Server error'
        });
    }
});

module.exports = router;