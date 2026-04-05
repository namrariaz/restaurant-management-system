const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { db } = require('../database/db');
const authMiddleware = require('../middleware/auth');

// Create order
router.post('/', authMiddleware, [
    body('items').isArray().notEmpty(),
    body('orderType').isIn(['delivery', 'pickup']),
    body('paymentMethod').isIn(['card', 'cash', 'wallet'])
], (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    const {
        items,
        subtotal,
        deliveryFee,
        discount,
        tax,
        total,
        orderType,
        paymentMethod,
        specialInstructions,
        deliveryAddress,
        pickupInfo
    } = req.body;

    const orderNumber = 'ORD' + Date.now();
    const estimatedDelivery = new Date(Date.now() + 45 * 60000).toISOString();

    db.serialize(() => {
        db.run('BEGIN TRANSACTION');

        // Insert order
        db.run(
            `INSERT INTO orders (
                user_id, order_number, subtotal, delivery_fee, discount, tax, total,
                order_type, payment_method, special_instructions, estimated_delivery
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.userId, orderNumber, subtotal, deliveryFee, discount, tax, total,
                orderType, paymentMethod, specialInstructions, estimatedDelivery
            ],
            function(err) {
                if (err) {
                    db.run('ROLLBACK');
                    return res.status(500).json({
                        success: false,
                        error: 'Failed to create order'
                    });
                }

                const orderId = this.lastID;

                // Insert order items
                const itemStmt = db.prepare(
                    `INSERT INTO order_items (order_id, item_id, name, price, quantity) 
                     VALUES (?, ?, ?, ?, ?)`
                );

                items.forEach(item => {
                    itemStmt.run(orderId, item.id, item.name, item.price, item.quantity);
                });

                itemStmt.finalize();

                // Insert delivery or pickup info
                if (orderType === 'delivery' && deliveryAddress) {
                    db.run(
                        `INSERT INTO order_delivery_info 
                         (order_id, fullname, phone, address, area, city, instructions)
                         VALUES (?, ?, ?, ?, ?, ?, ?)`,
                        [
                            orderId,
                            deliveryAddress.fullname,
                            deliveryAddress.phone,
                            deliveryAddress.address,
                            deliveryAddress.area,
                            deliveryAddress.city,
                            deliveryAddress.instructions
                        ]
                    );
                } else if (orderType === 'pickup' && pickupInfo) {
                    db.run(
                        `INSERT INTO order_pickup_info (order_id, pickup_time, phone)
                         VALUES (?, ?, ?)`,
                        [orderId, pickupInfo.time, pickupInfo.phone]
                    );
                }

                // Update user loyalty points
                const loyaltyPoints = Math.floor(total);
                db.run(
                    `UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?`,
                    [loyaltyPoints, req.userId]
                );

                db.run('COMMIT');

                res.status(201).json({
                    success: true,
                    data: {
                        id: orderNumber,
                        orderId: orderId,
                        status: 'confirmed',
                        estimatedDelivery: estimatedDelivery,
                        total: total
                    }
                });
            }
        );
    });
});

// Get user orders
router.get('/', authMiddleware, (req, res) => {
    db.all(
        `SELECT o.*, COUNT(oi.id) as item_count
         FROM orders o
         LEFT JOIN order_items oi ON o.id = oi.order_id
         WHERE o.user_id = ?
         GROUP BY o.id
         ORDER BY o.created_at DESC`,
        [req.userId],
        (err, orders) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Failed to fetch orders'
                });
            }

            // Get items for each order
            const orderPromises = orders.map(order => {
                return new Promise((resolve, reject) => {
                    db.all(
                        'SELECT * FROM order_items WHERE order_id = ?',
                        [order.id],
                        (err, items) => {
                            if (err) {
                                reject(err);
                            } else {
                                order.items = items;
                                order.id = order.order_number; // Use order number as ID for frontend
                                resolve(order);
                            }
                        }
                    );
                });
            });

            Promise.all(orderPromises)
                .then(ordersWithItems => {
                    res.json({
                        success: true,
                        data: ordersWithItems
                    });
                })
                .catch(error => {
                    res.status(500).json({
                        success: false,
                        error: 'Failed to fetch order items'
                    });
                });
        }
    );
});

// Get order details
router.get('/:orderNumber', authMiddleware, (req, res) => {
    const orderNumber = req.params.orderNumber;

    db.get(
        'SELECT * FROM orders WHERE order_number = ? AND user_id = ?',
        [orderNumber, req.userId],
        (err, order) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: 'Database error'
                });
            }

            if (!order) {
                return res.status(404).json({
                    success: false,
                    error: 'Order not found'
                });
            }

            // Get order items
            db.all(
                'SELECT * FROM order_items WHERE order_id = ?',
                [order.id],
                (err, items) => {
                    if (err) items = [];

                    // Get delivery or pickup info
                    if (order.order_type === 'delivery') {
                        db.get(
                            'SELECT * FROM order_delivery_info WHERE order_id = ?',
                            [order.id],
                            (err, deliveryInfo) => {
                                order.deliveryAddress = deliveryInfo;
                                order.items = items;
                                order.id = order.order_number;

                                res.json({
                                    success: true,
                                    data: order
                                });
                            }
                        );
                    } else {
                        db.get(
                            'SELECT * FROM order_pickup_info WHERE order_id = ?',
                            [order.id],
                            (err, pickupInfo) => {
                                order.pickupInfo = pickupInfo;
                                order.items = items;
                                order.id = order.order_number;

                                res.json({
                                    success: true,
                                    data: order
                                });
                            }
                        );
                    }
                }
            );
        }
    );
});

// Cancel order
router.put('/:orderNumber/cancel', authMiddleware, (req, res) => {
    const orderNumber = req.params.orderNumber;

    db.get(
        'SELECT * FROM orders WHERE order_number = ? AND user_id = ?',
        [orderNumber, req.userId],
        (err, order) => {
            if (err || !order) {
                return res.status(404).json({
                    success: false,
                    error: 'Order not found'
                });
            }

            if (order.status !== 'confirmed' && order.status !== 'preparing') {
                return res.status(400).json({
                    success: false,
                    error: 'Order cannot be cancelled'
                });
            }

            db.run(
                'UPDATE orders SET status = ? WHERE id = ?',
                ['cancelled', order.id],
                (err) => {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            error: 'Failed to cancel order'
                        });
                    }

                    res.json({
                        success: true,
                        message: 'Order cancelled successfully'
                    });
                }
            );
        }
    );
});

module.exports = router;