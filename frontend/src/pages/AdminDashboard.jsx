import React, { useEffect, useState } from 'react';
import { 
  Package, 
  ShoppingCart, 
  DollarSign, 
  TrendingUp, 
  Plus, 
  X,
  Upload,
  Trash2,
  Edit
} from 'lucide-react';
import { ordersAPI, productsAPI } from '../services/api';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showEditProduct, setShowEditProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Product form state
  const [newProduct, setNewProduct] = useState({
    name: '',
    slug: '',
    description: '',
    image_url: '',
    base_price: '',
    category: 'raw',
    benefits: '',
    origin: '',
    variants: [
      { size: '250g', price: '', stock_quantity: '', sku: '' },
      { size: '500g', price: '', stock_quantity: '', sku: '' },
      { size: '1kg', price: '', stock_quantity: '', sku: '' },
    ]
  });

  const [formErrors, setFormErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsRes, ordersRes, productsRes] = await Promise.all([
        ordersAPI.getStats(),
        ordersAPI.getAll({ limit: 10 }),
        productsAPI.getAll(),
      ]);

      setStats(statsRes.data.data);
      setOrders(ordersRes.data.data);
      setProducts(productsRes.data.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await ordersAPI.updateStatus(orderId, newStatus);
      loadDashboardData();
    } catch (error) {
      console.error('Error updating order:', error);
    }
  };

  const handleUpdateStock = async (variantId, quantity, operation) => {
    try {
      await productsAPI.updateStock(variantId, { quantity, operation });
      loadDashboardData();
    } catch (error) {
      console.error('Error updating stock:', error);
    }
  };

  // Auto-generate slug from name
  const handleNameChange = (name) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    
    setNewProduct({ ...newProduct, name, slug });
  };

  // Auto-calculate variant prices based on base price
  const handleBasePriceChange = (basePrice) => {
    const price = parseFloat(basePrice) || 0;
    const updatedVariants = newProduct.variants.map(variant => {
      if (variant.size === '250g') {
        return { ...variant, price: Math.round(price * 0.4) };
      } else if (variant.size === '500g') {
        return { ...variant, price: Math.round(price * 0.7) };
      } else if (variant.size === '1kg') {
        return { ...variant, price: Math.round(price) };
      }
      return variant;
    });

    setNewProduct({ ...newProduct, base_price: basePrice, variants: updatedVariants });
  };

  // Auto-generate SKU
  const generateSKU = (slug, size) => {
    const prefix = slug.substring(0, 3).toUpperCase();
    const sizeCode = size.replace(/[^0-9]/g, '');
    return `HNY-${prefix}-${sizeCode}`;
  };

  // Update variant
  const updateVariant = (index, field, value) => {
    const updatedVariants = [...newProduct.variants];
    updatedVariants[index][field] = value;
    
    // Auto-generate SKU when size changes
    if (field === 'size' && newProduct.slug) {
      updatedVariants[index].sku = generateSKU(newProduct.slug, value);
    }
    
    setNewProduct({ ...newProduct, variants: updatedVariants });
  };

  // Add new variant
  const addVariant = () => {
    setNewProduct({
      ...newProduct,
      variants: [...newProduct.variants, { size: '', price: '', stock_quantity: '', sku: '' }]
    });
  };

  // Remove variant
  const removeVariant = (index) => {
    const updatedVariants = newProduct.variants.filter((_, i) => i !== index);
    setNewProduct({ ...newProduct, variants: updatedVariants });
  };

  // Validate form
  const validateForm = () => {
    const errors = {};
    
    if (!newProduct.name.trim()) errors.name = 'Product name is required';
    if (!newProduct.slug.trim()) errors.slug = 'Slug is required';
    if (!newProduct.description.trim()) errors.description = 'Description is required';
    if (!newProduct.image_url.trim()) errors.image_url = 'Image URL is required';
    if (!newProduct.base_price || parseFloat(newProduct.base_price) <= 0) {
      errors.base_price = 'Valid base price is required';
    }
    
    // Validate variants
    newProduct.variants.forEach((variant, index) => {
      if (!variant.size.trim()) errors[`variant_${index}_size`] = 'Size is required';
      if (!variant.price || parseFloat(variant.price) <= 0) {
        errors[`variant_${index}_price`] = 'Valid price is required';
      }
      if (!variant.stock_quantity || parseInt(variant.stock_quantity) < 0) {
        errors[`variant_${index}_stock`] = 'Valid stock quantity is required';
      }
      if (!variant.sku.trim()) errors[`variant_${index}_sku`] = 'SKU is required';
    });
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit new product
  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setSubmitLoading(true);
    setFormErrors({});
    setSuccessMessage('');
    
    try {
      const productData = {
        ...newProduct,
        benefits: newProduct.benefits.split(',').map(b => b.trim()).filter(b => b),
        base_price: parseFloat(newProduct.base_price),
        variants: newProduct.variants.map(v => ({
          size: v.size,
          price: parseFloat(v.price),
          stock_quantity: parseInt(v.stock_quantity),
          sku: v.sku
        }))
      };
      
      await productsAPI.create(productData);
      
      // Success
      setSuccessMessage('Product added successfully!');
      setShowAddProduct(false);
      loadDashboardData();
      
      // Reset form
      setNewProduct({
        name: '',
        slug: '',
        description: '',
        image_url: '',
        base_price: '',
        category: 'raw',
        benefits: '',
        origin: '',
        variants: [
          { size: '250g', price: '', stock_quantity: '', sku: '' },
          { size: '500g', price: '', stock_quantity: '', sku: '' },
          { size: '1kg', price: '', stock_quantity: '', sku: '' },
        ]
      });
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(''), 3000);
      
    } catch (error) {
      console.error('Error creating product:', error);
      setFormErrors({ 
        submit: error.response?.data?.message || 'Failed to create product. Please try again.' 
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-earth-50">
      {/* Header */}
      <div className="bg-earth-900 text-white py-8">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold">Admin Dashboard</h1>
              <p className="text-earth-300 mt-2">Manage your honey e-commerce platform</p>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem('adminToken');
                localStorage.removeItem('adminUser');
                window.location.href = '/admin';
              }}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="container mx-auto px-4 pt-4">
          <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg flex items-center justify-between">
            <span>{successMessage}</span>
            <button onClick={() => setSuccessMessage('')}>
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-sm text-earth-500">Total Orders</span>
            </div>
            <div className="text-3xl font-bold">{stats?.pending_orders + stats?.processing_orders + stats?.delivered_orders || 0}</div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-sm text-earth-500">Total Revenue</span>
            </div>
            <div className="text-3xl font-bold">KSh {(stats?.total_revenue || 0).toLocaleString()}</div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-purple-600" />
              </div>
              <span className="text-sm text-earth-500">Processing</span>
            </div>
            <div className="text-3xl font-bold">{stats?.processing_orders || 0}</div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-honey-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-honey-600" />
              </div>
              <span className="text-sm text-earth-500">30 Days Revenue</span>
            </div>
            <div className="text-3xl font-bold">KSh {(stats?.revenue_last_30_days || 0).toLocaleString()}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-lg mb-6">
          <div className="flex border-b border-earth-200">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-6 py-4 font-semibold transition-colors ${
                activeTab === 'overview'
                  ? 'text-honey-600 border-b-2 border-honey-600'
                  : 'text-earth-600 hover:text-honey-600'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-6 py-4 font-semibold transition-colors ${
                activeTab === 'orders'
                  ? 'text-honey-600 border-b-2 border-honey-600'
                  : 'text-earth-600 hover:text-honey-600'
              }`}
            >
              Orders
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`px-6 py-4 font-semibold transition-colors ${
                activeTab === 'products'
                  ? 'text-honey-600 border-b-2 border-honey-600'
                  : 'text-earth-600 hover:text-honey-600'
              }`}
            >
              Products
            </button>
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Quick Stats</h2>
                
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="bg-earth-50 rounded-lg p-4">
                    <div className="text-sm text-earth-600 mb-1">Pending Orders</div>
                    <div className="text-2xl font-bold text-yellow-600">{stats?.pending_orders || 0}</div>
                  </div>
                  <div className="bg-earth-50 rounded-lg p-4">
                    <div className="text-sm text-earth-600 mb-1">Dispatched Orders</div>
                    <div className="text-2xl font-bold text-blue-600">{stats?.dispatched_orders || 0}</div>
                  </div>
                  <div className="bg-earth-50 rounded-lg p-4">
                    <div className="text-sm text-earth-600 mb-1">Delivered Orders</div>
                    <div className="text-2xl font-bold text-green-600">{stats?.delivered_orders || 0}</div>
                  </div>
                </div>

                <div className="bg-honey-50 rounded-lg p-6">
                  <h3 className="font-semibold mb-2">Recent Activity</h3>
                  <p className="text-earth-600">
                    {stats?.orders_last_7_days || 0} orders in the last 7 days
                  </p>
                </div>
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === 'orders' && (
              <div>
                <h2 className="text-2xl font-bold mb-6">Recent Orders</h2>
                
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-earth-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Order #</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Customer</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Items</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Total</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-earth-100">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-earth-50">
                          <td className="px-4 py-3 font-medium">{order.order_number}</td>
                          <td className="px-4 py-3">{order.customer_name}</td>
                          <td className="px-4 py-3">{order.items_count}</td>
                          <td className="px-4 py-3">KSh {parseFloat(order.total).toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                              order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                              order.status === 'dispatched' ? 'bg-blue-100 text-blue-800' :
                              order.status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={order.status}
                              onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                              className="text-sm border border-earth-200 rounded px-2 py-1"
                            >
                              <option value="pending">Pending</option>
                              <option value="processing">Processing</option>
                              <option value="dispatched">Dispatched</option>
                              <option value="delivered">Delivered</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Products Tab */}
            {activeTab === 'products' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Product Inventory</h2>
                  <button
                    onClick={() => setShowAddProduct(true)}
                    className="bg-gradient-to-r from-honey-500 to-honey-600 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 hover:from-honey-600 hover:to-honey-700 transition-all shadow-lg"
                  >
                    <Plus className="w-5 h-5" />
                    Add New Product
                  </button>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                  {products.map((product) => (
                    <div key={product.id} className="border border-earth-200 rounded-lg p-4">
                      <div className="flex gap-4">
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-24 h-24 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-2">{product.name}</h3>
                          <span className="inline-block px-2 py-1 bg-honey-100 text-honey-700 rounded text-xs mb-2">
                            {product.category}
                          </span>
                          <div className="space-y-2">
                            {product.variants.map((variant) => (
                              <div key={variant.id} className="flex items-center justify-between text-sm">
                                <span className="text-earth-600">
                                  {variant.size}: <span className="font-semibold">{variant.stock_quantity}</span> in stock
                                </span>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleUpdateStock(variant.id, 10, 'add')}
                                    className="px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 text-xs font-semibold"
                                  >
                                    +10
                                  </button>
                                  <button
                                    onClick={() => handleUpdateStock(variant.id, 5, 'add')}
                                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-xs font-semibold"
                                  >
                                    +5
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full my-8">
            <div className="sticky top-0 bg-gradient-to-r from-honey-500 to-honey-600 text-white p-6 rounded-t-2xl flex justify-between items-center">
              <h2 className="text-2xl font-bold">Add New Product</h2>
              <button
                onClick={() => {
                  setShowAddProduct(false);
                  setFormErrors({});
                }}
                className="hover:bg-white/20 p-2 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
              {formErrors.submit && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
                  {formErrors.submit}
                </div>
              )}

              <div className="space-y-6">
                {/* Basic Information */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-earth-800">Basic Information</h3>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-2 text-earth-700">
                        Product Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={newProduct.name}
                        onChange={(e) => handleNameChange(e.target.value)}
                        className={`w-full border-2 rounded-lg px-4 py-3 focus:outline-none focus:border-honey-500 transition-colors ${
                          formErrors.name ? 'border-red-500' : 'border-earth-200'
                        }`}
                        placeholder="e.g., Wild Forest Honey"
                      />
                      {formErrors.name && <p className="text-red-500 text-sm mt-1">{formErrors.name}</p>}
                    </div>

                    <div>
                      <label className="block font-semibold mb-2 text-earth-700">
                        Slug (URL) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={newProduct.slug}
                        onChange={(e) => setNewProduct({ ...newProduct, slug: e.target.value })}
                        className={`w-full border-2 rounded-lg px-4 py-3 focus:outline-none focus:border-honey-500 transition-colors ${
                          formErrors.slug ? 'border-red-500' : 'border-earth-200'
                        }`}
                        placeholder="auto-generated"
                      />
                      {formErrors.slug && <p className="text-red-500 text-sm mt-1">{formErrors.slug}</p>}
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block font-semibold mb-2 text-earth-700">
                      Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={newProduct.description}
                      onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                      rows="3"
                      className={`w-full border-2 rounded-lg px-4 py-3 focus:outline-none focus:border-honey-500 transition-colors ${
                        formErrors.description ? 'border-red-500' : 'border-earth-200'
                      }`}
                      placeholder="Describe your honey product..."
                    />
                    {formErrors.description && <p className="text-red-500 text-sm mt-1">{formErrors.description}</p>}
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 mt-4">
                    <div>
                      <label className="block font-semibold mb-2 text-earth-700">
                        Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={newProduct.category}
                        onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                        className="w-full border-2 border-earth-200 rounded-lg px-4 py-3 focus:outline-none focus:border-honey-500 transition-colors"
                      >
                        <option value="raw">Raw</option>
                        <option value="organic">Organic</option>
                        <option value="flavored">Flavored</option>
                        <option value="medicinal">Medicinal</option>
                        <option value="floral">Floral</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-2 text-earth-700">
                        Base Price (1kg) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={newProduct.base_price}
                        onChange={(e) => handleBasePriceChange(e.target.value)}
                        className={`w-full border-2 rounded-lg px-4 py-3 focus:outline-none focus:border-honey-500 transition-colors ${
                          formErrors.base_price ? 'border-red-500' : 'border-earth-200'
                        }`}
                        placeholder="1200"
                        step="0.01"
                      />
                      {formErrors.base_price && <p className="text-red-500 text-sm mt-1">{formErrors.base_price}</p>}
                      <p className="text-xs text-earth-500 mt-1">Variants will auto-calculate</p>
                    </div>

                    <div>
                      <label className="block font-semibold mb-2 text-earth-700">Origin</label>
                      <input
                        type="text"
                        value={newProduct.origin}
                        onChange={(e) => setNewProduct({ ...newProduct, origin: e.target.value })}
                        className="w-full border-2 border-earth-200 rounded-lg px-4 py-3 focus:outline-none focus:border-honey-500 transition-colors"
                        placeholder="e.g., Mt. Kenya"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block font-semibold mb-2 text-earth-700">
                      Image URL <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="url"
                      value={newProduct.image_url}
                      onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                      className={`w-full border-2 rounded-lg px-4 py-3 focus:outline-none focus:border-honey-500 transition-colors ${
                        formErrors.image_url ? 'border-red-500' : 'border-earth-200'
                      }`}
                      placeholder="https://images.unsplash.com/..."
                    />
                    {formErrors.image_url && <p className="text-red-500 text-sm mt-1">{formErrors.image_url}</p>}
                    {newProduct.image_url && (
                      <img 
                        src={newProduct.image_url} 
                        alt="Preview" 
                        className="mt-2 h-32 w-32 object-cover rounded-lg"
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    )}
                  </div>

                  <div className="mt-4">
                    <label className="block font-semibold mb-2 text-earth-700">
                      Health Benefits (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={newProduct.benefits}
                      onChange={(e) => setNewProduct({ ...newProduct, benefits: e.target.value })}
                      className="w-full border-2 border-earth-200 rounded-lg px-4 py-3 focus:outline-none focus:border-honey-500 transition-colors"
                      placeholder="Rich in antioxidants, Boosts immunity, Natural energy"
                    />
                    <p className="text-xs text-earth-500 mt-1">Separate benefits with commas</p>
                  </div>
                </div>

                {/* Product Variants */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-earth-800">Product Variants (Sizes)</h3>
                    <button
                      type="button"
                      onClick={addVariant}
                      className="text-honey-600 hover:text-honey-700 font-semibold text-sm flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      Add Variant
                    </button>
                  </div>

                  <div className="space-y-4">
                    {newProduct.variants.map((variant, index) => (
                      <div key={index} className="bg-earth-50 p-4 rounded-lg">
                        <div className="flex justify-between items-start mb-3">
                          <span className="font-semibold text-earth-700">Variant {index + 1}</span>
                          {newProduct.variants.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeVariant(index)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <div className="grid md:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-sm font-semibold mb-1 text-earth-700">
                              Size <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={variant.size}
                              onChange={(e) => updateVariant(index, 'size', e.target.value)}
                              className={`w-full border-2 rounded px-3 py-2 text-sm focus:outline-none focus:border-honey-500 ${
                                formErrors[`variant_${index}_size`] ? 'border-red-500' : 'border-earth-200'
                              }`}
                              placeholder="e.g., 250g"
                            />
                            {formErrors[`variant_${index}_size`] && (
                              <p className="text-red-500 text-xs mt-1">{formErrors[`variant_${index}_size`]}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-semibold mb-1 text-earth-700">
                              Price (KSh) <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="number"
                              value={variant.price}
                              onChange={(e) => updateVariant(index, 'price', e.target.value)}
                              className={`w-full border-2 rounded px-3 py-2 text-sm focus:outline-none focus:border-honey-500 ${
                                formErrors[`variant_${index}_price`] ? 'border-red-500' : 'border-earth-200'
                              }`}
                              placeholder="560"
                              step="0.01"
                            />
                            {formErrors[`variant_${index}_price`] && (
                              <p className="text-red-500 text-xs mt-1">{formErrors[`variant_${index}_price`]}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-semibold mb-1 text-earth-700">
                              Stock <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="number"
                              value={variant.stock_quantity}
                              onChange={(e) => updateVariant(index, 'stock_quantity', e.target.value)}
                              className={`w-full border-2 rounded px-3 py-2 text-sm focus:outline-none focus:border-honey-500 ${
                                formErrors[`variant_${index}_stock`] ? 'border-red-500' : 'border-earth-200'
                              }`}
                              placeholder="50"
                            />
                            {formErrors[`variant_${index}_stock`] && (
                              <p className="text-red-500 text-xs mt-1">{formErrors[`variant_${index}_stock`]}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-semibold mb-1 text-earth-700">
                              SKU <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={variant.sku}
                              onChange={(e) => updateVariant(index, 'sku', e.target.value)}
                              className={`w-full border-2 rounded px-3 py-2 text-sm focus:outline-none focus:border-honey-500 ${
                                formErrors[`variant_${index}_sku`] ? 'border-red-500' : 'border-earth-200'
                              }`}
                              placeholder="HNY-WIL-250"
                            />
                            {formErrors[`variant_${index}_sku`] && (
                              <p className="text-red-500 text-xs mt-1">{formErrors[`variant_${index}_sku`]}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-4 mt-8 pt-6 border-t border-earth-200 sticky bottom-0 bg-white">
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="flex-1 bg-gradient-to-r from-honey-500 to-honey-600 text-white font-semibold py-3 rounded-lg hover:from-honey-600 hover:to-honey-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                >
                  {submitLoading ? 'Adding Product...' : 'Add Product'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddProduct(false);
                    setFormErrors({});
                  }}
                  className="flex-1 bg-earth-200 text-earth-700 font-semibold py-3 rounded-lg hover:bg-earth-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;