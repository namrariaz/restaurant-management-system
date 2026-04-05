const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { db } = require('../database/db');
const authMiddleware = require('../middleware/auth');

// Get user profile
router.get('/profile', authMiddleware, (req, res) => {
    db.get(
        `SELECT id, firstname, lastname, email, phone, loyalty_points, created_at 
         FROM users WHERE id = ?`,
        [req.userId],
        (err, user) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Database error'
                });
            }

            if (!user) {
                return res.status(404).json({
                    success: false,
                    error: 'User not found'
                });
            }

            // Get addresses
            db.all(
                'SELECT * FROM addresses WHERE user_id = ?',
                [req.userId],
                (err, addresses) => {
                    if (err) addresses = [];

                    // Get payment methods
                    db.all(
                        'SELECT id, last4, cardholder, is_default FROM payment_methods WHERE user_id = ?',
                        [req.userId],
                        (err, paymentMethods) => {
                            if (err) paymentMethods = [];

                            // Get preferences
                            db.get(
                                'SELECT * FROM user_preferences WHERE user_id = ?',
                                [req.userId],
                                (err, preferences) => {
                                    if (err) preferences = {};

                                    res.json({
                                        success: true,
                                        data: {
                                            ...user,
                                            addresses,
                                            paymentMethods,
                                            preferences
                                        }
                                    });
                                }
                            );
                        }
                    );
                }
            );
        }
    );
});

// Update user profile
router.put('/profile', authMiddleware, [
    body('firstname').optional().notEmpty().trim(),
    body('lastname').optional().notEmpty().trim(),
    body('email').optional().isEmail().normalizeEmail(),
    body('phone').optional().notEmpty().trim()
], (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    const { firstname, lastname, email, phone } = req.body;
    const updates = [];
    const values = [];

    if (firstname) {
        updates.push('firstname = ?');
        values.push(firstname);
    }
    if (lastname) {
        updates.push('lastname = ?');
        values.push(lastname);
    }
    if (email) {
        updates.push('email = ?');
        values.push(email);
    }
    if (phone) {
        updates.push('phone = ?');
        values.push(phone);
    }

    if (updates.length === 0) {
        return res.status(400).json({
            success: false,
            error: 'No fields to update'
        });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(req.userId);

    db.run(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values,
        (err) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Failed to update profile'
                });
            }

            res.json({
                success: true,
                message: 'Profile updated successfully'
            });
        }
    );
});

// Add address
router.post('/addresses', authMiddleware, [
    body('type').isIn(['home', 'work', 'other']),
    body('address').notEmpty().trim(),
    body('area').notEmpty().trim(),
    body('city').notEmpty().trim()
], (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    const { type, address, area, city } = req.body;

    // Check if this is the first address
    db.get(
        'SELECT COUNT(*) as count FROM addresses WHERE user_id = ?',
        [req.userId],
        (err, result) => {
            const isFirst = result.count === 0;

            db.run(
                `INSERT INTO addresses (user_id, type, address, area, city, is_default) 
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [req.userId, type, address, area, city, isFirst ? 1 : 0],
                function(err) {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            error: 'Failed to add address'
                        });
                    }

                    res.status(201).json({
                        success: true,
                        data: {
                            id: this.lastID,
                            type,
                            address,
                            area,
                            city,
                            is_default: isFirst
                        }
                    });
                }
            );
        }
    );
});

// Update address
router.put('/addresses/:id', authMiddleware, (req, res) => {
    const addressId = req.params.id;
    const { type, address, area, city, is_default } = req.body;

    // Build update query
    const updates = [];
    const values = [];

    if (type) {
        updates.push('type = ?');
        values.push(type);
    }
    if (address) {
        updates.push('address = ?');
        values.push(address);
    }
    if (area) {
        updates.push('area = ?');
        values.push(area);
    }
    if (city) {
        updates.push('city = ?');
        values.push(city);
    }

    if (is_default) {
        // Remove default from other addresses
        db.run(
            'UPDATE addresses SET is_default = 0 WHERE user_id = ?',
            [req.userId]
        );
        updates.push('is_default = 1');
    }

    values.push(addressId);
    values.push(req.userId);

    db.run(
        `UPDATE addresses SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
        values,
        (err) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Failed to update address'
                });
            }

            res.json({
                success: true,
                message: 'Address updated successfully'
            });
        }
    );
});

// Delete address
router.delete('/addresses/:id', authMiddleware, (req, res) => {
    db.run(
        'DELETE FROM addresses WHERE id = ? AND user_id = ?',
        [req.params.id, req.userId],
        (err) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Failed to delete address'
                });
            }

            res.json({
                success: true,
                message: 'Address deleted successfully'
            });
        }
    );
});

// Update preferences
router.put('/preferences', authMiddleware, (req, res) => {
    const {
        dietary,
        allergies,
        spice_level,
        notifications
    } = req.body;

    const updates = [];
    const values = [];

    // Dietary preferences
    if (dietary) {
        if (dietary.vegetarian !== undefined) {
            updates.push('dietary_vegetarian = ?');
            values.push(dietary.vegetarian ? 1 : 0);
        }
        if (dietary.vegan !== undefined) {
            updates.push('dietary_vegan = ?');
            values.push(dietary.vegan ? 1 : 0);
        }
        if (dietary.gluten_free !== undefined) {
            updates.push('dietary_gluten_free = ?');
            values.push(dietary.gluten_free ? 1 : 0);
        }
        if (dietary.halal !== undefined) {
            updates.push('dietary_halal = ?');
            values.push(dietary.halal ? 1 : 0);
        }
        if (dietary.kosher !== undefined) {
            updates.push('dietary_kosher = ?');
            values.push(dietary.kosher ? 1 : 0);
        }
    }

    // Allergies
    if (allergies) {
        if (allergies.nuts !== undefined) {
            updates.push('allergy_nuts = ?');
            values.push(allergies.nuts ? 1 : 0);
        }
        if (allergies.dairy !== undefined) {
            updates.push('allergy_dairy = ?');
            values.push(allergies.dairy ? 1 : 0);
        }
        if (allergies.eggs !== undefined) {
            updates.push('allergy_eggs = ?');
            values.push(allergies.eggs ? 1 : 0);
        }
        if (allergies.seafood !== undefined) {
            updates.push('allergy_seafood = ?');
            values.push(allergies.seafood ? 1 : 0);
        }
        if (allergies.soy !== undefined) {
            updates.push('allergy_soy = ?');
            values.push(allergies.soy ? 1 : 0);
        }
    }

    // Spice level
    if (spice_level) {
        updates.push('spice_level = ?');
        values.push(spice_level);
    }

    // Notifications
    if (notifications) {
        if (notifications.email !== undefined) {
            updates.push('notification_email = ?');
            values.push(notifications.email ? 1 : 0);
        }
        if (notifications.sms !== undefined) {
            updates.push('notification_sms = ?');
            values.push(notifications.sms ? 1 : 0);
        }
        if (notifications.promotional !== undefined) {
            updates.push('notification_promotional = ?');
            values.push(notifications.promotional ? 1 : 0);
        }
    }

    if (updates.length === 0) {
        return res.status(400).json({
            success: false,
            error: 'No preferences to update'
        });
    }

    values.push(req.userId);

    db.run(
        `UPDATE user_preferences SET ${updates.join(', ')} WHERE user_id = ?`,
        values,
        (err) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Failed to update preferences'
                });
            }

            res.json({
                success: true,
                message: 'Preferences updated successfully'
            });
        }
    );
});

// Change password
router.put('/change-password', authMiddleware, [
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 8 })
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    const { currentPassword, newPassword } = req.body;

    try {
        // Get current password hash
        db.get(
            'SELECT password FROM users WHERE id = ?',
            [req.userId],
            async (err, user) => {
                if (err || !user) {
                    return res.status(500).json({
                        success: false,
                        error: 'User not found'
                    });
                }

                // Verify current password
                const isMatch = await bcrypt.compare(currentPassword, user.password);
                if (!isMatch) {
                    return res.status(401).json({
                        success: false,
                        error: 'Current password is incorrect'
                    });
                }

                // Hash new password
                const hashedPassword = await bcrypt.hash(newPassword, 10);

                // Update password
                db.run(
                    'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    [hashedPassword, req.userId],
                    (err) => {
                        if (err) {
                            return res.status(500).json({
                                success: false,
                                error: 'Failed to update password'
                            });
                        }

                        res.json({
                            success: true,
                            message: 'Password changed successfully'
                        });
                    }
                );
            }
        );
    } catch (error) {
        console.error('Password change error:', error);
        res.status(500).json({
            success: false,
            error: 'Server error'
        });
    }
});

module.exports = router;