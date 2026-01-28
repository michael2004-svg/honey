const db = require('../config/database');
const { v4: uuidv4 } = require('crypto').randomUUID ? { v4: () => require('crypto').randomUUID() } : require('uuid');

class OrdersController {
  /**
   * Generate unique order number
   */
  generateOrderNumber() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `HNY-${timestamp}-${random}`;
  }

  /**
   * Calculate delivery fee based on city
   */
  calculateDeliveryFee(city) {
    const normalizedCity = city?.toLowerCase() || '';
    const nairobiCities = ['nairobi', 'nairobi city', 'nairobi county'];
    
    if (nairobiCities.some(nc => normalizedCity.includes(nc))) {
      return parseFloat(process.env.DELIVERY_FEE_NAIROBI || 200);
    }
    return parseFloat(process.env.DELIVERY_FEE_OTHER || 350);
  }

  /**
   * Create a new order
   */
  async createOrder(req, res) {
    try {
      const {
        customerName,
        customerEmail,
        customerPhone,
        deliveryAddress,
        deliveryCity,
        deliveryCounty,
        items, // Array of { variantId, quantity }
        notes,
      } = req.body;

      // Validation
      if (!customerName || !customerEmail || !customerPhone || !deliveryAddress || !items || items.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields',
        });
      }

      const orderNumber = this.generateOrderNumber();
      const deliveryFee = this.calculateDeliveryFee(deliveryCity);

      await db.transaction(async (client) => {
        // Verify stock and calculate totals
        let subtotal = 0;
        const orderItemsData = [];

        for (const item of items) {
          const variantResult = await client.query(
            `SELECT pv.*, p.name as product_name, p.id as product_id
             FROM product_variants pv
             JOIN products p ON p.id = pv.product_id
             WHERE pv.id = $1 AND p.is_active = true`,
            [item.variantId]
          );

          if (variantResult.rows.length === 0) {
            throw new Error(`Product variant ${item.variantId} not found`);
          }

          const variant = variantResult.rows[0];

          if (variant.stock_quantity < item.quantity) {
            throw new Error(
              `Insufficient stock for ${variant.product_name} (${variant.size}). Available: ${variant.stock_quantity}`
            );
          }

          const itemTotal = parseFloat(variant.price) * item.quantity;
          subtotal += itemTotal;

          orderItemsData.push({
            productId: variant.product_id,
            variantId: variant.id,
            productName: variant.product_name,
            variantSize: variant.size,
            quantity: item.quantity,
            unitPrice: variant.price,
            totalPrice: itemTotal,
          });
        }

        const total = subtotal + deliveryFee;

        // Create order
        const orderResult = await client.query(
          `INSERT INTO orders 
           (order_number, customer_name, customer_email, customer_phone, 
            delivery_address, delivery_city, delivery_county, 
            subtotal, delivery_fee, total, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           RETURNING *`,
          [
            orderNumber,
            customerName,
            customerEmail,
            customerPhone,
            deliveryAddress,
            deliveryCity,
            deliveryCounty,
            subtotal,
            deliveryFee,
            total,
            notes,
          ]
        );

        const order = orderResult.rows[0];

        // Create order items
        for (const itemData of orderItemsData) {
          await client.query(
            `INSERT INTO order_items 
             (order_id, product_id, variant_id, product_name, variant_size, quantity, unit_price, total_price)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              order.id,
              itemData.productId,
              itemData.variantId,
              itemData.productName,
              itemData.variantSize,
              itemData.quantity,
              itemData.unitPrice,
              itemData.totalPrice,
            ]
          );
        }

        res.status(201).json({
          success: true,
          message: 'Order created successfully',
          data: {
            orderId: order.id,
            orderNumber: order.order_number,
            total: order.total,
            deliveryFee: order.delivery_fee,
            subtotal: order.subtotal,
          },
        });
      });
    } catch (error) {
      console.error('Create order error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to create order',
      });
    }
  }

  /**
   * Get order by ID with items
   */
  async getOrderById(req, res) {
    try {
      const { orderId } = req.params;

      const orderResult = await db.query(
        'SELECT * FROM orders WHERE id = $1',
        [orderId]
      );

      if (orderResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Order not found',
        });
      }

      const order = orderResult.rows[0];

      const itemsResult = await db.query(
        'SELECT * FROM order_items WHERE order_id = $1',
        [orderId]
      );

      const transactionResult = await db.query(
        'SELECT * FROM mpesa_transactions WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1',
        [orderId]
      );

      res.json({
        success: true,
        data: {
          ...order,
          items: itemsResult.rows,
          payment: transactionResult.rows[0] || null,
        },
      });
    } catch (error) {
      console.error('Get order error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch order',
      });
    }
  }

  /**
   * Get order by order number (for customer tracking)
   */
  async getOrderByNumber(req, res) {
    try {
      const { orderNumber } = req.params;

      const orderResult = await db.query(
        'SELECT * FROM orders WHERE order_number = $1',
        [orderNumber]
      );

      if (orderResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Order not found',
        });
      }

      const order = orderResult.rows[0];

      const itemsResult = await db.query(
        `SELECT oi.*, p.image_url 
         FROM order_items oi
         LEFT JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = $1`,
        [order.id]
      );

      res.json({
        success: true,
        data: {
          ...order,
          items: itemsResult.rows,
        },
      });
    } catch (error) {
      console.error('Get order error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch order',
      });
    }
  }

  /**
   * Admin: Get all orders with filters
   */
  async getAllOrders(req, res) {
    try {
      const { status, paymentStatus, limit = 50, offset = 0 } = req.query;

      let query = `
        SELECT o.*, 
               COUNT(oi.id) as items_count,
               json_agg(
                 json_build_object(
                   'product_name', oi.product_name,
                   'variant_size', oi.variant_size,
                   'quantity', oi.quantity
                 )
               ) as items_summary
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE 1=1
      `;

      const params = [];
      let paramIndex = 1;

      if (status) {
        query += ` AND o.status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
      }

      if (paymentStatus) {
        query += ` AND o.payment_status = $${paramIndex}`;
        params.push(paymentStatus);
        paramIndex++;
      }

      query += ` GROUP BY o.id ORDER BY o.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(query, params);

      res.json({
        success: true,
        data: result.rows,
        pagination: {
          limit: parseInt(limit),
          offset: parseInt(offset),
        },
      });
    } catch (error) {
      console.error('Get orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch orders',
      });
    }
  }

  /**
   * Admin: Update order status
   */
  async updateOrderStatus(req, res) {
    try {
      const { orderId } = req.params;
      const { status } = req.body;

      const validStatuses = ['pending', 'paid', 'processing', 'dispatched', 'delivered', 'cancelled'];
      
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status',
        });
      }

      const result = await db.query(
        'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        [status, orderId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Order not found',
        });
      }

      res.json({
        success: true,
        message: 'Order status updated successfully',
        data: result.rows[0],
      });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update order status',
      });
    }
  }

  /**
   * Get order statistics (for admin dashboard)
   */
  async getOrderStats(req, res) {
    try {
      const statsQuery = `
        SELECT 
          COUNT(*) FILTER (WHERE status = 'pending') as pending_orders,
          COUNT(*) FILTER (WHERE status = 'processing') as processing_orders,
          COUNT(*) FILTER (WHERE status = 'dispatched') as dispatched_orders,
          COUNT(*) FILTER (WHERE status = 'delivered') as delivered_orders,
          COUNT(*) FILTER (WHERE payment_status = 'completed') as paid_orders,
          SUM(total) FILTER (WHERE payment_status = 'completed') as total_revenue,
          SUM(total) FILTER (WHERE payment_status = 'completed' AND created_at >= CURRENT_DATE - INTERVAL '30 days') as revenue_last_30_days,
          COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') as orders_last_7_days
        FROM orders
      `;

      const result = await db.query(statsQuery);

      res.json({
        success: true,
        data: result.rows[0],
      });
    } catch (error) {
      console.error('Get stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch statistics',
      });
    }
  }
}

module.exports = new OrdersController();
