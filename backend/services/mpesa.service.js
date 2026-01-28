const axios = require('axios');
const db = require('../config/database');

class MpesaService {
  constructor() {
    this.consumerKey = process.env.MPESA_CONSUMER_KEY;
    this.consumerSecret = process.env.MPESA_CONSUMER_SECRET;
    this.passkey = process.env.MPESA_PASSKEY;
    this.shortcode = process.env.MPESA_SHORTCODE;
    this.environment = process.env.MPESA_ENVIRONMENT || 'sandbox';
    this.callbackUrl = process.env.MPESA_CALLBACK_URL;
    
    this.baseUrl = this.environment === 'sandbox' 
      ? 'https://sandbox.safaricom.co.ke' 
      : 'https://api.safaricom.co.ke';
  }

  /**
   * Get OAuth access token from Daraja API
   */
  async getAccessToken() {
    try {
      const auth = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
      
      const response = await axios.get(
        `${this.baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
        {
          headers: {
            Authorization: `Basic ${auth}`,
          },
        }
      );

      return response.data.access_token;
    } catch (error) {
      console.error('M-Pesa Auth Error:', error.response?.data || error.message);
      throw new Error('Failed to authenticate with M-Pesa');
    }
  }

  /**
   * Generate M-Pesa password for STK Push
   */
  generatePassword() {
    const timestamp = this.getTimestamp();
    const password = Buffer.from(`${this.shortcode}${this.passkey}${timestamp}`).toString('base64');
    return { password, timestamp };
  }

  /**
   * Get current timestamp in M-Pesa format (YYYYMMDDHHmmss)
   */
  getTimestamp() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}${month}${day}${hours}${minutes}${seconds}`;
  }

  /**
   * Format phone number to M-Pesa format (254XXXXXXXXX)
   */
  formatPhoneNumber(phone) {
    // Remove spaces, dashes, and plus signs
    let cleaned = phone.replace(/[\s\-+]/g, '');
    
    // If starts with 0, replace with 254
    if (cleaned.startsWith('0')) {
      cleaned = '254' + cleaned.substring(1);
    }
    
    // If doesn't start with 254, add it
    if (!cleaned.startsWith('254')) {
      cleaned = '254' + cleaned;
    }
    
    return cleaned;
  }

  /**
   * Initiate STK Push payment request
   */
  async initiateSTKPush(orderId, phoneNumber, amount, accountReference) {
    try {
      const accessToken = await this.getAccessToken();
      const { password, timestamp } = this.generatePassword();
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      const roundedAmount = Math.round(amount);

      const payload = {
        BusinessShortCode: this.shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: roundedAmount,
        PartyA: formattedPhone,
        PartyB: this.shortcode,
        PhoneNumber: formattedPhone,
        CallBackURL: this.callbackUrl,
        AccountReference: accountReference,
        TransactionDesc: `Payment for Order ${accountReference}`,
      };

      const response = await axios.post(
        `${this.baseUrl}/mpesa/stkpush/v1/processrequest`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      // Save transaction to database
      await this.saveTransaction(
        orderId,
        response.data.MerchantRequestID,
        response.data.CheckoutRequestID,
        formattedPhone,
        roundedAmount
      );

      return {
        success: true,
        merchantRequestId: response.data.MerchantRequestID,
        checkoutRequestId: response.data.CheckoutRequestID,
        responseCode: response.data.ResponseCode,
        responseDescription: response.data.ResponseDescription,
        customerMessage: response.data.CustomerMessage,
      };
    } catch (error) {
      console.error('STK Push Error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.errorMessage || 'Failed to initiate M-Pesa payment');
    }
  }

  /**
   * Save M-Pesa transaction to database
   */
  async saveTransaction(orderId, merchantRequestId, checkoutRequestId, phoneNumber, amount) {
    const query = `
      INSERT INTO mpesa_transactions 
      (order_id, merchant_request_id, checkout_request_id, phone_number, amount)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `;
    
    await db.query(query, [orderId, merchantRequestId, checkoutRequestId, phoneNumber, amount]);
  }

  /**
   * Handle M-Pesa callback and update order status
   */
  async handleCallback(callbackData) {
    try {
      const { Body } = callbackData;
      const { stkCallback } = Body;
      
      const checkoutRequestId = stkCallback.CheckoutRequestID;
      const resultCode = stkCallback.ResultCode;
      const resultDesc = stkCallback.ResultDesc;

      // Update transaction record
      const updateTransactionQuery = `
        UPDATE mpesa_transactions 
        SET 
          callback_received = true,
          callback_data = $1,
          status = $2,
          result_code = $3,
          result_desc = $4,
          updated_at = CURRENT_TIMESTAMP
        WHERE checkout_request_id = $5
        RETURNING order_id
      `;

      const status = resultCode === 0 ? 'success' : 'failed';
      const result = await db.query(updateTransactionQuery, [
        JSON.stringify(callbackData),
        status,
        resultCode.toString(),
        resultDesc,
        checkoutRequestId,
      ]);

      if (result.rows.length === 0) {
        console.error('Transaction not found for CheckoutRequestID:', checkoutRequestId);
        return { success: false, message: 'Transaction not found' };
      }

      const orderId = result.rows[0].order_id;

      if (resultCode === 0) {
        // Payment successful
        const callbackMetadata = stkCallback.CallbackMetadata?.Item || [];
        const mpesaReceiptNumber = callbackMetadata.find(
          (item) => item.Name === 'MpesaReceiptNumber'
        )?.Value;
        const transactionDate = callbackMetadata.find(
          (item) => item.Name === 'TransactionDate'
        )?.Value;

        // Update transaction with receipt details
        await db.query(
          `UPDATE mpesa_transactions 
           SET mpesa_receipt_number = $1, transaction_date = $2 
           WHERE checkout_request_id = $3`,
          [mpesaReceiptNumber, transactionDate ? new Date(String(transactionDate)) : null, checkoutRequestId]
        );

        // Update order status and deduct stock
        await this.processSuccessfulPayment(orderId);

        return { success: true, message: 'Payment processed successfully' };
      } else {
        // Payment failed
        await db.query(
          `UPDATE orders SET payment_status = 'failed', status = 'cancelled' WHERE id = $1`,
          [orderId]
        );

        return { success: false, message: resultDesc };
      }
    } catch (error) {
      console.error('Callback processing error:', error);
      throw error;
    }
  }

  /**
   * Process successful payment: update order and deduct stock
   */
  async processSuccessfulPayment(orderId) {
    await db.transaction(async (client) => {
      // Update order status
      await client.query(
        `UPDATE orders 
         SET payment_status = 'completed', status = 'processing', updated_at = CURRENT_TIMESTAMP 
         WHERE id = $1`,
        [orderId]
      );

      // Get order items
      const orderItemsResult = await client.query(
        `SELECT variant_id, quantity FROM order_items WHERE order_id = $1`,
        [orderId]
      );

      // Deduct stock for each item
      for (const item of orderItemsResult.rows) {
        await client.query(
          `UPDATE product_variants 
           SET stock_quantity = stock_quantity - $1 
           WHERE id = $2 AND stock_quantity >= $1`,
          [item.quantity, item.variant_id]
        );
      }
    });
  }

  /**
   * Query transaction status from M-Pesa
   */
  async queryTransactionStatus(checkoutRequestId) {
    try {
      const accessToken = await this.getAccessToken();
      const { password, timestamp } = this.generatePassword();

      const payload = {
        BusinessShortCode: this.shortcode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      };

      const response = await axios.post(
        `${this.baseUrl}/mpesa/stkpushquery/v1/query`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Transaction query error:', error.response?.data || error.message);
      throw new Error('Failed to query transaction status');
    }
  }
}

module.exports = new MpesaService();
