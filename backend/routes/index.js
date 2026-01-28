const express = require('express');
const productsController = require('../controllers/products.controller');
const ordersController = require('../controllers/orders.controller');
const paymentsController = require('../controllers/payments.controller');
const { authMiddleware, AdminController } = require('../middleware/auth');

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

// ==================== PUBLIC ROUTES ====================

// Products
router.get('/products', productsController.getAllProducts.bind(productsController));
router.get('/products/:slug', productsController.getProductBySlug.bind(productsController));
router.post('/products/check-stock', productsController.checkStock.bind(productsController));

// Orders
router.post('/orders', ordersController.createOrder.bind(ordersController));
router.get('/orders/track/:orderNumber', ordersController.getOrderByNumber.bind(ordersController));
router.get('/orders/:orderId', ordersController.getOrderById.bind(ordersController));

// Payments
router.post('/payments/mpesa/initiate', paymentsController.initiateMpesaPayment.bind(paymentsController));
router.post('/payments/mpesa/callback', paymentsController.mpesaCallback.bind(paymentsController));
router.get('/payments/status/:checkoutRequestId', paymentsController.queryPaymentStatus.bind(paymentsController));
router.get('/payments/order/:orderId/history', paymentsController.getOrderPaymentHistory.bind(paymentsController));

// Admin Auth
router.post('/admin/login', AdminController.login.bind(AdminController));

// ==================== PROTECTED ADMIN ROUTES ====================

// Admin User Management
router.get('/admin/me', authMiddleware, AdminController.getCurrentUser.bind(AdminController));
router.post('/admin/change-password', authMiddleware, AdminController.changePassword.bind(AdminController));
router.post('/admin/users', authMiddleware, AdminController.createAdminUser.bind(AdminController));

// Admin - Products Management
router.post('/admin/products', authMiddleware, productsController.createProduct.bind(productsController));
router.put('/admin/products/:variantId/stock', authMiddleware, productsController.updateStock.bind(productsController));

// Admin - Orders Management (IMPORTANT: stats route must come before :orderId route)
router.get('/admin/orders/stats', authMiddleware, ordersController.getOrderStats.bind(ordersController));
router.get('/admin/orders', authMiddleware, ordersController.getAllOrders.bind(ordersController));
router.put('/admin/orders/:orderId/status', authMiddleware, ordersController.updateOrderStatus.bind(ordersController));

// Admin - Payments Management
router.get('/admin/transactions', authMiddleware, paymentsController.getAllTransactions.bind(paymentsController));

module.exports = router;