import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Heart, Award, Truck, Shield, Phone } from 'lucide-react';
import { productsAPI } from '../services/api';

const HomePage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      setProducts(response.data.data.slice(0, 4)); // Featured products
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative organic-bg min-h-[90vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 honeycomb-bg opacity-30"></div>
        
        <div className="container mx-auto px-4 py-20 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full text-honey-700 font-medium">
                <Sparkles className="w-4 h-4" />
                <span>Pure, Natural, Kenyan</span>
              </div>
              
              <h1 className="text-6xl lg:text-7xl font-bold leading-tight">
                Nature's Golden
                <span className="block text-honey-500 mt-2">Treasure</span>
              </h1>
              
              <p className="text-xl text-earth-700 leading-relaxed max-w-lg">
                Experience the authentic taste of Kenya's finest honey. Harvested with care from pristine highlands to your table.
              </p>
              
              <div className="flex flex-wrap gap-4">
                <Link to="/products" className="btn-primary">
                  Shop Collection
                </Link>
                <Link to="/about" className="btn-secondary">
                  Our Story
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-8">
                <div className="text-center">
                  <div className="text-3xl font-bold text-honey-600">100%</div>
                  <div className="text-sm text-earth-600">Pure Honey</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-honey-600">500+</div>
                  <div className="text-sm text-earth-600">Happy Customers</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-honey-600">4.9★</div>
                  <div className="text-sm text-earth-600">Average Rating</div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="relative z-10">
                <img
                  src="/img/honey.jpg" alt="Honey"
                  className="rounded-3xl shadow-2xl animate-float"
                />
              </div>
              <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-honey-300 rounded-full opacity-20 blur-3xl"></div>
              <div className="absolute -top-10 -right-10 w-64 h-64 bg-honey-400 rounded-full opacity-20 blur-3xl"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-5xl font-bold mb-4">Featured Collection</h2>
            <p className="text-xl text-earth-600 max-w-2xl mx-auto">
              Discover our premium selection of pure, natural honey harvested from Kenya's finest regions
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="spinner"></div>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {products.map((product) => (
                <Link
                  key={product.id}
                  to={`/products/${product.slug}`}
                  className="product-card group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl"
                >
                  <div className="relative overflow-hidden h-64 bg-earth-100">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="product-image w-full h-full object-cover transition-transform duration-500"
                    />
                    <div className="absolute top-4 right-4">
                      <span className="bg-honey-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                        {product.category}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    <h3 className="text-2xl font-semibold mb-2 group-hover:text-honey-600 transition-colors">
                      {product.name}
                    </h3>
                    <p className="text-earth-600 mb-4 line-clamp-2">
                      {product.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm text-earth-500">From</span>
                        <div className="text-2xl font-bold text-honey-600">
                          KSh {product.variants[0]?.price.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-honey-600 group-hover:translate-x-2 transition-transform">
                        →
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="text-center mt-12">
            <Link to="/products" className="btn-primary">
              View All Products
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-gradient-to-b from-honey-50 to-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-5xl font-bold mb-4">Why Choose Our Honey?</h2>
            <p className="text-xl text-earth-600">Natural goodness in every drop</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="glass-card rounded-2xl p-8 hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-honey-100 rounded-full flex items-center justify-center mb-6">
                <Heart className="w-8 h-8 text-honey-600" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">100% Pure & Natural</h3>
              <p className="text-earth-600">
                No additives, no preservatives. Just pure, raw honey straight from the hive to your home.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-8 hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-honey-100 rounded-full flex items-center justify-center mb-6">
                <Award className="w-8 h-8 text-honey-600" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Premium Quality</h3>
              <p className="text-earth-600">
                Carefully harvested from Kenya's pristine highlands, ensuring the highest quality in every jar.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-8 hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-honey-100 rounded-full flex items-center justify-center mb-6">
                <Truck className="w-8 h-8 text-honey-600" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Fast Delivery</h3>
              <p className="text-earth-600">
                Quick and reliable delivery across Kenya. Fresh honey delivered to your doorstep.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-8 hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-honey-100 rounded-full flex items-center justify-center mb-6">
                <Shield className="w-8 h-8 text-honey-600" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Quality Guarantee</h3>
              <p className="text-earth-600">
                We stand behind our products. 100% satisfaction guaranteed or your money back.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-8 hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-honey-100 rounded-full flex items-center justify-center mb-6">
                <Phone className="w-8 h-8 text-honey-600" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Dedicated Support</h3>
              <p className="text-earth-600">
                Our friendly team is here to help you choose the perfect honey for your needs.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-8 hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-honey-100 rounded-full flex items-center justify-center mb-6">
                <Sparkles className="w-8 h-8 text-honey-600" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Health Benefits</h3>
              <p className="text-earth-600">
                Rich in antioxidants, natural enzymes, and minerals for your wellness journey.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="py-16 bg-earth-900 text-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-honey-400 mb-2">5000+</div>
              <div className="text-earth-300">Jars Sold</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-honey-400 mb-2">100%</div>
              <div className="text-earth-300">Organic</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-honey-400 mb-2">24/7</div>
              <div className="text-earth-300">Customer Support</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-honey-400 mb-2">47</div>
              <div className="text-earth-300">Counties Served</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-honey-500 to-honey-600 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-5xl font-bold mb-6">Ready to Experience Pure Honey?</h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto opacity-90">
            Join thousands of satisfied customers enjoying Kenya's finest honey
          </p>
          <Link to="/products" className="inline-block bg-white text-honey-600 font-semibold py-4 px-10 rounded-full hover:bg-earth-50 transition-all duration-300 transform hover:scale-105 shadow-lg">
            Start Shopping Now
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
