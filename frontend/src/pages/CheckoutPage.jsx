import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, CheckCircle, AlertCircle, Phone } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { ordersAPI, paymentsAPI } from '../services/api';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, getCartTotal, clearCart, getCartItems } = useCart();

  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    deliveryAddress: '',
    deliveryCity: '',
    deliveryCounty: '',
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [checkoutRequestId, setCheckoutRequestId] = useState(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState('details'); // details, payment, success

  const calculateDeliveryFee = (city) => {
    const normalizedCity = city?.toLowerCase() || '';
    return normalizedCity.includes('nairobi') ? 200 : 350;
  };

  const deliveryFee = calculateDeliveryFee(formData.deliveryCity);
  const subtotal = getCartTotal();
  const total = subtotal + deliveryFee;

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validateForm = () => {
    if (!formData.customerName || !formData.customerEmail || !formData.customerPhone ||
        !formData.deliveryAddress || !formData.deliveryCity) {
      setError('Please fill in all required fields');
      return false;
    }

    // Validate phone number (Kenya format)
    const phoneRegex = /^(?:254|\+254|0)?([17]\d{8})$/;
    if (!phoneRegex.test(formData.customerPhone.replace(/\s/g, ''))) {
      setError('Please enter a valid Kenyan phone number');
      return false;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.customerEmail)) {
      setError('Please enter a valid email address');
      return false;
    }

    return true;
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const orderData = {
        ...formData,
        items: getCartItems(),
      };

      const response = await ordersAPI.create(orderData);
      const createdOrderId = response.data.data.orderId;
      
      setOrderId(createdOrderId);
      setStep('payment');
    } catch (err) {
      console.error('Order creation error:', err);
      setError(err.response?.data?.message || 'Failed to create order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInitiatePayment = async () => {
    setPaymentLoading(true);
    setError('');

    try {
      const response = await paymentsAPI.initiateMpesa({
        orderId,
        phoneNumber: formData.customerPhone,
      });

      setCheckoutRequestId(response.data.data.checkoutRequestId);
      
      // Start polling for payment status
      pollPaymentStatus(response.data.data.checkoutRequestId);
    } catch (err) {
      console.error('Payment initiation error:', err);
      setError(err.response?.data?.message || 'Failed to initiate payment. Please try again.');
      setPaymentLoading(false);
    }
  };

  const pollPaymentStatus = async (requestId) => {
    let attempts = 0;
    const maxAttempts = 30; // Poll for up to 2.5 minutes
    
    const interval = setInterval(async () => {
      attempts++;

      try {
        const response = await paymentsAPI.queryStatus(requestId);
        const status = response.data.data.status;

        if (status === 'success') {
          clearInterval(interval);
          setPaymentLoading(false);
          setStep('success');
          clearCart();
        } else if (status === 'failed') {
          clearInterval(interval);
          setPaymentLoading(false);
          setError('Payment failed. Please try again or use a different number.');
        } else if (attempts >= maxAttempts) {
          clearInterval(interval);
          setPaymentLoading(false);
          setError('Payment verification timeout. Please check your order status.');
        }
      } catch (err) {
        if (attempts >= maxAttempts) {
          clearInterval(interval);
          setPaymentLoading(false);
          setError('Unable to verify payment. Please check your order status.');
        }
      }
    }, 5000); // Poll every 5 seconds
  };

  if (cart.length === 0 && step !== 'success') {
    navigate('/cart');
    return null;
  }

  return (
    <div className="min-h-screen bg-earth-50 py-12">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          {/* Progress Steps */}
          <div className="mb-12">
            <div className="flex items-center justify-center gap-4">
              <div className={`flex items-center gap-2 ${step === 'details' ? 'text-honey-600' : 'text-earth-400'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                  step === 'details' ? 'bg-honey-500 text-white' : 'bg-earth-200'
                }`}>
                  1
                </div>
                <span className="hidden sm:inline font-medium">Details</span>
              </div>
              <div className="w-12 h-0.5 bg-earth-200"></div>
              <div className={`flex items-center gap-2 ${step === 'payment' ? 'text-honey-600' : 'text-earth-400'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                  step === 'payment' ? 'bg-honey-500 text-white' : 'bg-earth-200'
                }`}>
                  2
                </div>
                <span className="hidden sm:inline font-medium">Payment</span>
              </div>
              <div className="w-12 h-0.5 bg-earth-200"></div>
              <div className={`flex items-center gap-2 ${step === 'success' ? 'text-honey-600' : 'text-earth-400'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                  step === 'success' ? 'bg-honey-500 text-white' : 'bg-earth-200'
                }`}>
                  3
                </div>
                <span className="hidden sm:inline font-medium">Complete</span>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {/* Step 1: Customer Details */}
          {step === 'details' && (
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <div className="bg-white rounded-2xl shadow-lg p-8">
                  <h2 className="text-3xl font-bold mb-6">Delivery Information</h2>

                  <form onSubmit={handleSubmitOrder} className="space-y-6">
                    <div>
                      <label className="block text-sm font-semibold mb-2">Full Name *</label>
                      <input
                        type="text"
                        name="customerName"
                        value={formData.customerName}
                        onChange={handleInputChange}
                        className="input-field"
                        required
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold mb-2">Email Address *</label>
                        <input
                          type="email"
                          name="customerEmail"
                          value={formData.customerEmail}
                          onChange={handleInputChange}
                          className="input-field"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold mb-2">Phone Number *</label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-earth-400" />
                          <input
                            type="tel"
                            name="customerPhone"
                            value={formData.customerPhone}
                            onChange={handleInputChange}
                            placeholder="07XX XXX XXX or 254XXX XXX XXX"
                            className="input-field pl-12"
                            required
                          />
                        </div>
                        <p className="text-xs text-earth-500 mt-1">
                          M-Pesa payment will be sent to this number
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold mb-2">Delivery Address *</label>
                      <input
                        type="text"
                        name="deliveryAddress"
                        value={formData.deliveryAddress}
                        onChange={handleInputChange}
                        placeholder="Street address, building, apartment"
                        className="input-field"
                        required
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold mb-2">City *</label>
                        <input
                          type="text"
                          name="deliveryCity"
                          value={formData.deliveryCity}
                          onChange={handleInputChange}
                          className="input-field"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold mb-2">County</label>
                        <input
                          type="text"
                          name="deliveryCounty"
                          value={formData.deliveryCounty}
                          onChange={handleInputChange}
                          className="input-field"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold mb-2">Order Notes (Optional)</label>
                      <textarea
                        name="notes"
                        value={formData.notes}
                        onChange={handleInputChange}
                        rows="3"
                        placeholder="Any special instructions for delivery"
                        className="input-field"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full btn-primary disabled:opacity-50"
                    >
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Creating Order...
                        </span>
                      ) : (
                        'Continue to Payment'
                      )}
                    </button>
                  </form>
                </div>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-8">
                  <h3 className="text-xl font-bold mb-4">Order Summary</h3>

                  <div className="space-y-3 mb-6">
                    {cart.map((item) => (
                      <div key={item.variant.id} className="flex gap-3">
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-sm">{item.product.name}</p>
                          <p className="text-xs text-earth-600">{item.variant.size} × {item.quantity}</p>
                          <p className="text-sm font-semibold text-honey-600">
                            KSh {(item.variant.price * item.quantity).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-earth-200 pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal</span>
                      <span className="font-semibold">KSh {subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Delivery Fee</span>
                      <span className="font-semibold">KSh {deliveryFee.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold pt-2 border-t border-earth-200">
                      <span>Total</span>
                      <span className="text-honey-600">KSh {total.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Payment */}
          {step === 'payment' && (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Phone className="w-10 h-10 text-green-600" />
                </div>

                <h2 className="text-3xl font-bold mb-4">M-Pesa Payment</h2>
                
                {!paymentLoading ? (
                  <>
                    <p className="text-earth-600 mb-6">
                      Click the button below to receive an M-Pesa payment request on your phone
                    </p>

                    <div className="bg-honey-50 rounded-xl p-6 mb-6">
                      <div className="text-sm text-earth-600 mb-2">Amount to Pay</div>
                      <div className="text-4xl font-bold text-honey-600">
                        KSh {total.toLocaleString()}
                      </div>
                      <div className="text-sm text-earth-600 mt-2">
                        to {formData.customerPhone}
                      </div>
                    </div>

                    <button
                      onClick={handleInitiatePayment}
                      className="btn-primary w-full max-w-md mx-auto"
                    >
                      Send Payment Request
                    </button>
                  </>
                ) : (
                  <>
                    <div className="mb-6">
                      <Loader2 className="w-16 h-16 text-honey-600 animate-spin mx-auto mb-4" />
                      <p className="text-xl font-semibold mb-2">Waiting for payment...</p>
                      <p className="text-earth-600">
                        Please enter your M-Pesa PIN on your phone to complete the payment
                      </p>
                    </div>

                    <div className="bg-blue-50 rounded-xl p-6 text-left">
                      <h3 className="font-semibold mb-3">Instructions:</h3>
                      <ol className="space-y-2 text-sm text-earth-700">
                        <li>1. Check your phone for the M-Pesa prompt</li>
                        <li>2. Enter your M-Pesa PIN</li>
                        <li>3. Wait for confirmation</li>
                        <li>4. Your order will be processed automatically</li>
                      </ol>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Success */}
          {step === 'success' && (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>

                <h2 className="text-3xl font-bold mb-4 text-green-600">Payment Successful!</h2>
                <p className="text-xl text-earth-600 mb-8">
                  Thank you for your order. Your honey is on its way!
                </p>

                <div className="bg-earth-50 rounded-xl p-6 mb-8">
                  <p className="text-sm text-earth-600 mb-2">Order Details</p>
                  <p className="text-earth-700">
                    We've sent a confirmation email to <strong>{formData.customerEmail}</strong>
                  </p>
                  <p className="text-sm text-earth-600 mt-4">
                    Delivery to: {formData.deliveryAddress}, {formData.deliveryCity}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button
                    onClick={() => navigate('/')}
                    className="btn-primary"
                  >
                    Continue Shopping
                  </button>
                  <button
                    onClick={() => navigate(`/track-order`)}
                    className="btn-secondary"
                  >
                    Track Order
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
