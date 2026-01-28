import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';

const CartPage = () => {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, getCartTotal, getCartCount } = useCart();

  const DELIVERY_FEE_NAIROBI = 200;
  const DELIVERY_FEE_OTHER = 350;
  const deliveryFee = DELIVERY_FEE_NAIROBI; // Default, will be calculated at checkout

  const subtotal = getCartTotal();
  const total = subtotal + deliveryFee;

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-earth-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <ShoppingBag className="w-24 h-24 text-earth-300 mx-auto mb-6" />
          <h2 className="text-3xl font-bold mb-4">Your cart is empty</h2>
          <p className="text-earth-600 mb-8">
            Looks like you haven't added any honey to your cart yet
          </p>
          <Link to="/products" className="btn-primary">
            Start Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-earth-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-honey-500 to-honey-600 text-white py-16">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl font-bold mb-2">Shopping Cart</h1>
          <p className="text-lg opacity-90">{getCartCount()} items in your cart</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => (
              <div
                key={item.variant.id}
                className="bg-white rounded-2xl shadow-lg p-6 flex gap-6 hover:shadow-xl transition-shadow"
              >
                {/* Product Image */}
                <Link
                  to={`/products/${item.product.slug}`}
                  className="flex-shrink-0"
                >
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="w-32 h-32 object-cover rounded-xl"
                  />
                </Link>

                {/* Product Details */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <Link
                      to={`/products/${item.product.slug}`}
                      className="text-xl font-semibold hover:text-honey-600 transition-colors"
                    >
                      {item.product.name}
                    </Link>
                    <p className="text-earth-600 mt-1">Size: {item.variant.size}</p>
                    <p className="text-sm text-earth-500 mt-1">
                      SKU: {item.variant.sku}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    {/* Quantity Controls */}
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => updateQuantity(item.variant.id, item.quantity - 1)}
                        className="quantity-btn"
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-semibold text-lg w-8 text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.variant.id, item.quantity + 1)}
                        className="quantity-btn"
                        disabled={item.quantity >= item.variant.stock_quantity}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Price */}
                    <div className="text-right">
                      <div className="text-2xl font-bold text-honey-600">
                        KSh {(item.variant.price * item.quantity).toLocaleString()}
                      </div>
                      <div className="text-sm text-earth-500">
                        KSh {item.variant.price.toLocaleString()} each
                      </div>
                    </div>
                  </div>

                  {/* Stock Warning */}
                  {item.quantity >= item.variant.stock_quantity && (
                    <p className="text-sm text-red-600 mt-2">
                      Maximum available quantity
                    </p>
                  )}
                </div>

                {/* Remove Button */}
                <button
                  onClick={() => removeFromCart(item.variant.id)}
                  className="flex-shrink-0 p-2 hover:bg-red-50 rounded-lg transition-colors group"
                  title="Remove from cart"
                >
                  <Trash2 className="w-5 h-5 text-earth-400 group-hover:text-red-600 transition-colors" />
                </button>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-8">
              <h2 className="text-2xl font-bold mb-6">Order Summary</h2>

              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-earth-600">
                  <span>Subtotal ({getCartCount()} items)</span>
                  <span className="font-semibold">KSh {subtotal.toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-earth-600">
                  <span>Delivery Fee</span>
                  <span className="font-semibold">KSh {deliveryFee.toLocaleString()}</span>
                </div>

                <div className="border-t border-earth-200 pt-4">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xl font-semibold">Total</span>
                    <span className="text-3xl font-bold text-honey-600">
                      KSh {total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => navigate('/checkout')}
                className="w-full btn-primary flex items-center justify-center gap-2"
              >
                Proceed to Checkout
                <ArrowRight className="w-5 h-5" />
              </button>

              <Link
                to="/products"
                className="block text-center mt-4 text-honey-600 hover:underline"
              >
                Continue Shopping
              </Link>

              {/* Delivery Info */}
              <div className="mt-6 p-4 bg-honey-50 rounded-xl">
                <h3 className="font-semibold mb-2 text-sm">Delivery Information</h3>
                <ul className="text-sm text-earth-600 space-y-1">
                  <li>• Nairobi: KSh 200</li>
                  <li>• Other Counties: KSh 350</li>
                  <li>• Delivery within 2-5 business days</li>
                </ul>
              </div>

              {/* Trust Badges */}
              <div className="mt-6 grid grid-cols-2 gap-3 text-center text-xs">
                <div className="p-3 bg-earth-50 rounded-lg">
                  <div className="font-semibold mb-1">🔒 Secure</div>
                  <div className="text-earth-600">M-Pesa Payment</div>
                </div>
                <div className="p-3 bg-earth-50 rounded-lg">
                  <div className="font-semibold mb-1">📦 Fast</div>
                  <div className="text-earth-600">Delivery</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
