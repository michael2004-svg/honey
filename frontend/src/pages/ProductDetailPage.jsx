import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShoppingCart, Check, Minus, Plus, Package, Shield, Heart } from 'lucide-react';
import { productsAPI } from '../services/api';
import { useCart } from '../context/CartContext';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    loadProduct();
  }, [slug]);

  const loadProduct = async () => {
    try {
      const response = await productsAPI.getBySlug(slug);
      const productData = response.data.data;
      setProduct(productData);
      if (productData.variants && productData.variants.length > 0) {
        setSelectedVariant(productData.variants[0]);
      }
    } catch (error) {
      console.error('Error loading product:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!selectedVariant || selectedVariant.stock_quantity < quantity) {
      return;
    }

    addToCart(product, selectedVariant, quantity);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const incrementQuantity = () => {
    if (selectedVariant && quantity < selectedVariant.stock_quantity) {
      setQuantity(quantity + 1);
    }
  };

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-4">Product not found</h2>
          <button onClick={() => navigate('/products')} className="btn-primary">
            Back to Products
          </button>
        </div>
      </div>
    );
  }

  const isInStock = selectedVariant && selectedVariant.stock_quantity > 0;

  return (
    <div className="min-h-screen bg-earth-50">
      <div className="container mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Product Image */}
          <div className="relative">
            <div className="sticky top-8">
              <div className="relative rounded-3xl overflow-hidden bg-white shadow-2xl">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-auto"
                />
                <div className="absolute top-6 left-6">
                  <span className="bg-honey-500 text-white px-4 py-2 rounded-full text-sm font-semibold">
                    {product.category}
                  </span>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-3 gap-4 mt-6">
                <div className="glass-card rounded-xl p-4 text-center">
                  <Shield className="w-6 h-6 text-honey-600 mx-auto mb-2" />
                  <p className="text-xs text-earth-700 font-medium">100% Pure</p>
                </div>
                <div className="glass-card rounded-xl p-4 text-center">
                  <Package className="w-6 h-6 text-honey-600 mx-auto mb-2" />
                  <p className="text-xs text-earth-700 font-medium">Fast Delivery</p>
                </div>
                <div className="glass-card rounded-xl p-4 text-center">
                  <Heart className="w-6 h-6 text-honey-600 mx-auto mb-2" />
                  <p className="text-xs text-earth-700 font-medium">Natural</p>
                </div>
              </div>
            </div>
          </div>

          {/* Product Details */}
          <div className="space-y-6">
            <div>
              <h1 className="text-5xl font-bold mb-4">{product.name}</h1>
              {product.origin && (
                <p className="text-earth-600 flex items-center gap-2">
                  <span>📍</span>
                  <span>{product.origin}</span>
                </p>
              )}
            </div>

            <p className="text-xl text-earth-700 leading-relaxed">
              {product.description}
            </p>

            {/* Benefits */}
            {product.benefits && product.benefits.length > 0 && (
              <div className="bg-honey-50 rounded-2xl p-6">
                <h3 className="text-xl font-semibold mb-4">Health Benefits</h3>
                <ul className="space-y-2">
                  {product.benefits.map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-honey-600 mt-0.5 flex-shrink-0" />
                      <span className="text-earth-700">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Size Selection */}
            <div>
              <label className="block text-lg font-semibold mb-3">Select Size</label>
              <div className="grid grid-cols-3 gap-4">
                {product.variants.map((variant) => (
                  <button
                    key={variant.id}
                    onClick={() => {
                      setSelectedVariant(variant);
                      setQuantity(1);
                    }}
                    className={`relative p-4 rounded-xl border-2 transition-all ${
                      selectedVariant?.id === variant.id
                        ? 'border-honey-500 bg-honey-50'
                        : 'border-earth-200 hover:border-honey-300'
                    }`}
                  >
                    <div className="text-lg font-bold">{variant.size}</div>
                    <div className="text-sm text-earth-600">
                      KSh {variant.price.toLocaleString()}
                    </div>
                    {variant.stock_quantity <= 0 && (
                      <div className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-xl flex items-center justify-center">
                        <span className="text-red-600 text-sm font-semibold">Out of Stock</span>
                      </div>
                    )}
                    {variant.stock_quantity > 0 && variant.stock_quantity < 10 && (
                      <span className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                        {variant.stock_quantity} left
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Price and Stock */}
            {selectedVariant && (
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <div className="flex items-baseline gap-3 mb-2">
                  <span className="text-4xl font-bold text-honey-600">
                    KSh {(selectedVariant.price * quantity).toLocaleString()}
                  </span>
                  {quantity > 1 && (
                    <span className="text-earth-500">
                      (KSh {selectedVariant.price.toLocaleString()} each)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  {isInStock ? (
                    <>
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-green-600 font-medium">In Stock ({selectedVariant.stock_quantity} available)</span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                      <span className="text-red-600 font-medium">Out of Stock</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Quantity and Add to Cart */}
            <div className="space-y-4">
              <div>
                <label className="block text-lg font-semibold mb-3">Quantity</label>
                <div className="flex items-center gap-4">
                  <button
                    onClick={decrementQuantity}
                    disabled={quantity <= 1}
                    className="quantity-btn disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="text-2xl font-bold w-16 text-center">{quantity}</span>
                  <button
                    onClick={incrementQuantity}
                    disabled={!selectedVariant || quantity >= selectedVariant.stock_quantity}
                    className="quantity-btn disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={handleAddToCart}
                  disabled={!isInStock || addedToCart}
                  className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-xl font-semibold text-lg transition-all ${
                    addedToCart
                      ? 'bg-green-500 text-white'
                      : 'bg-gradient-to-r from-honey-500 to-honey-600 text-white hover:from-honey-600 hover:to-honey-700'
                  } disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl`}
                >
                  {addedToCart ? (
                    <>
                      <Check className="w-6 h-6" />
                      Added to Cart!
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-6 h-6" />
                      Add to Cart
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    handleAddToCart();
                    setTimeout(() => navigate('/cart'), 500);
                  }}
                  disabled={!isInStock}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Buy Now
                </button>
              </div>
            </div>

            {/* Additional Info */}
            <div className="border-t border-earth-200 pt-6 space-y-3 text-sm text-earth-600">
              <p><strong>SKU:</strong> {selectedVariant?.sku}</p>
              <p><strong>Category:</strong> {product.category}</p>
              <p><strong>Origin:</strong> {product.origin || 'Kenya'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
