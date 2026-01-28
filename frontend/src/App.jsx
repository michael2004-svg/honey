import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { CartProvider } from './context/CartContext';

// Components
import Header from './components/Header';
import Footer from './components/Footer';

// Pages
import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';

// Layout wrapper that conditionally shows Header/Footer
const Layout = ({ children }) => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    // Admin pages: no header/footer
    return <>{children}</>;
  }

  // Public pages: with header/footer
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
};

function App() {
  return (
    <CartProvider>
      <Router>
        <Layout>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            
            {/* Placeholder routes */}
            <Route path="/about" element={
              <div className="container mx-auto px-4 py-20 text-center">
                <h1 className="text-4xl font-bold">About Us</h1>
                <p className="mt-4">Coming soon...</p>
              </div>
            } />
            <Route path="/contact" element={
              <div className="container mx-auto px-4 py-20 text-center">
                <h1 className="text-4xl font-bold">Contact Us</h1>
                <p className="mt-4">Coming soon...</p>
              </div>
            } />
            <Route path="/track-order" element={
              <div className="container mx-auto px-4 py-20 text-center">
                <h1 className="text-4xl font-bold">Track Order</h1>
                <p className="mt-4">Coming soon...</p>
              </div>
            } />

            {/* Admin Routes */}
            <Route path="/admin" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
          </Routes>
        </Layout>
      </Router>
    </CartProvider>
  );
}

export default App;