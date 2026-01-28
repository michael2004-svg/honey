const mpesaService = require('../services/mpesa.service');
const db = require('../config/database');

class PaymentsController {
  /**
   * Initiate M-Pesa STK Push payment
   */
  async initiateMpesaPayment(req, res) {
    try {
      const { orderId, phoneNumber } = req.body;

      if (!orderId || !phoneNumber) {
        return res.status(400).json({
          success: false,
          message: 'Order ID and phone number are required',
        });
      }

      // Get order details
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

      // Check if order is already paid
      if (order.payment_status === 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Order is already paid',
        });
      }

      // Check if there's a pending transaction
      const existingTransaction = await db.query(
        `SELECT * FROM mpesa_transactions 
         WHERE order_id = $1 AND status = 'pending' 
         ORDER BY created_at DESC LIMIT 1`,
        [orderId]
      );

      if (existingTransaction.rows.length > 0) {
        const transaction = existingTransaction.rows[0];
        const timeSinceCreation = Date.now() - new Date(transaction.created_at).getTime();
        
        // If transaction is less than 2 minutes old, don't create a new one
        if (timeSinceCreation < 120000) {
          return res.status(400).json({
            success: false,
            message: 'A payment request is already pending. Please complete or wait for it to expire.',
            checkoutRequestId: transaction.checkout_request_id,
          });
        }
      }

      // Initiate STK Push
      const result = await mpesaService.initiateSTKPush(
        orderId,
        phoneNumber,
        order.total,
        order.order_number
      );

      res.json({
        success: true,
        message: 'Payment request sent. Please enter your M-Pesa PIN on your phone.',
        data: result,
      });
    } catch (error) {
      console.error('Initiate payment error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to initiate payment',
      });
    }
  }

  /**
   * M-Pesa callback endpoint (webhook)
   * This endpoint receives payment confirmations from Safaricom
   */
  async mpesaCallback(req, res) {
    try {
      console.log('M-Pesa Callback received:', JSON.stringify(req.body, null, 2));

      // Process the callback
      await mpesaService.handleCallback(req.body);

      // Always return success to Safaricom
      res.json({
        ResultCode: 0,
        ResultDesc: 'Success',
      });
    } catch (error) {
      console.error('Callback error:', error);
      
      // Still return success to Safaricom even if processing fails
      // We'll handle the error internally
      res.json({
        ResultCode: 0,
        ResultDesc: 'Success',
      });
    }
  }

  /**
   * Query payment status
   */
  async queryPaymentStatus(req, res) {
    try {
      const { checkoutRequestId } = req.params;

      // Get transaction from database
      const transactionResult = await db.query(
        `SELECT mt.*, o.order_number 
         FROM mpesa_transactions mt
         JOIN orders o ON o.id = mt.order_id
         WHERE mt.checkout_request_id = $1`,
        [checkoutRequestId]
      );

      if (transactionResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found',
        });
      }

      const transaction = transactionResult.rows[0];

      // If callback already received, return stored status
      if (transaction.callback_received) {
        return res.json({
          success: true,
          data: {
            status: transaction.status,
            mpesaReceiptNumber: transaction.mpesa_receipt_number,
            resultDesc: transaction.result_desc,
            orderNumber: transaction.order_number,
          },
        });
      }

      // Query M-Pesa API for status
      try {
        const mpesaStatus = await mpesaService.queryTransactionStatus(checkoutRequestId);
        
        res.json({
          success: true,
          data: {
            status: mpesaStatus.ResultCode === '0' ? 'success' : 'pending',
            resultCode: mpesaStatus.ResultCode,
            resultDesc: mpesaStatus.ResultDesc,
            orderNumber: transaction.order_number,
          },
        });
      } catch (mpesaError) {
        // If M-Pesa query fails, return database status
        res.json({
          success: true,
          data: {
            status: transaction.status,
            message: 'Payment is being processed',
            orderNumber: transaction.order_number,
          },
        });
      }
    } catch (error) {
      console.error('Query payment status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to query payment status',
      });
    }
  }

  /**
   * Get payment history for an order
   */
  async getOrderPaymentHistory(req, res) {
    try {
      const { orderId } = req.params;

      const result = await db.query(
        'SELECT * FROM mpesa_transactions WHERE order_id = $1 ORDER BY created_at DESC',
        [orderId]
      );

      res.json({
        success: true,
        data: result.rows,
      });
    } catch (error) {
      console.error('Get payment history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch payment history',
      });
    }
  }

  /**
   * Admin: Get all transactions with filters
   */
  async getAllTransactions(req, res) {
    try {
      const { status, limit = 50, offset = 0 } = req.query;

      let query = `
        SELECT mt.*, o.order_number, o.customer_name, o.total
        FROM mpesa_transactions mt
        JOIN orders o ON o.id = mt.order_id
        WHERE 1=1
      `;

      const params = [];
      let paramIndex = 1;

      if (status) {
        query += ` AND mt.status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
      }

      query += ` ORDER BY mt.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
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
      console.error('Get transactions error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transactions',
      });
    }
  }
}

module.exports = new PaymentsController();
