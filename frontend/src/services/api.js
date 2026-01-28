import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('adminToken');
      window.location.href = '/admin/login';
    }
    return Promise.reject(error);
  }
);

// Products API
export const productsAPI = {
  getAll: () => api.get('/products'),
  getBySlug: (slug) => api.get(`/products/${slug}`),
  checkStock: (items) => api.post('/products/check-stock', { items }),
  create: (data) => api.post('/admin/products', data),
  updateStock: (variantId, data) => api.put(`/admin/products/${variantId}/stock`, data),
};

// Orders API
export const ordersAPI = {
  create: (data) => api.post('/orders', data),
  getById: (orderId) => api.get(`/orders/${orderId}`),
  trackByNumber: (orderNumber) => api.get(`/orders/track/${orderNumber}`),
  getAll: (params) => api.get('/admin/orders', { params }),
  getStats: () => api.get('/admin/orders/stats'),
  updateStatus: (orderId, status) => api.put(`/admin/orders/${orderId}/status`, { status }),
};

// Payments API
export const paymentsAPI = {
  initiateMpesa: (data) => api.post('/payments/mpesa/initiate', data),
  queryStatus: (checkoutRequestId) => api.get(`/payments/status/${checkoutRequestId}`),
  getOrderHistory: (orderId) => api.get(`/payments/order/${orderId}/history`),
  getAllTransactions: (params) => api.get('/admin/transactions', { params }),
};

// Admin API
export const adminAPI = {
  login: (credentials) => api.post('/admin/login', credentials),
  getCurrentUser: () => api.get('/admin/me'),
  changePassword: (data) => api.post('/admin/change-password', data),
  createUser: (data) => api.post('/admin/users', data),
};

export default api;
