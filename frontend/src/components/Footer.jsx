import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Twitter, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-earth-900 text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* About */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-honey-400 to-honey-600 rounded-full flex items-center justify-center">
                <span className="text-xl">🍯</span>
              </div>
              <div className="text-xl font-display font-bold">Pure Honey</div>
            </div>
            <p className="text-earth-300 text-sm leading-relaxed">
              Kenya's finest pure honey, harvested with care from pristine highlands and delivered fresh to your doorstep.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-earth-300 hover:text-honey-400 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/products" className="text-earth-300 hover:text-honey-400 transition-colors">
                  Products
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-earth-300 hover:text-honey-400 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-earth-300 hover:text-honey-400 transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Customer Service</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/track-order" className="text-earth-300 hover:text-honey-400 transition-colors">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/shipping" className="text-earth-300 hover:text-honey-400 transition-colors">
                  Shipping Info
                </Link>
              </li>
              <li>
                <Link to="/returns" className="text-earth-300 hover:text-honey-400 transition-colors">
                  Returns
                </Link>
              </li>
              <li>
                <Link to="/faq" className="text-earth-300 hover:text-honey-400 transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Get In Touch</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-honey-400 flex-shrink-0 mt-0.5" />
                <span className="text-earth-300 text-sm">
                  Nairobi, Kenya
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-honey-400 flex-shrink-0" />
                <a href="tel:+254712345678" className="text-earth-300 text-sm hover:text-honey-400 transition-colors">
                  +254 712 345 678
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-honey-400 flex-shrink-0" />
                <a href="mailto:info@purehoney.co.ke" className="text-earth-300 text-sm hover:text-honey-400 transition-colors">
                  info@purehoney.co.ke
                </a>
              </li>
            </ul>

            {/* Social Media */}
            <div className="flex gap-3 mt-6">
              <a
                href="#"
                className="w-10 h-10 bg-earth-800 rounded-full flex items-center justify-center hover:bg-honey-500 transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="#"
                className="w-10 h-10 bg-earth-800 rounded-full flex items-center justify-center hover:bg-honey-500 transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="#"
                className="w-10 h-10 bg-earth-800 rounded-full flex items-center justify-center hover:bg-honey-500 transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-earth-800 pt-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-earth-400">
            <p>© 2026 Pure Honey Kenya. All rights reserved.</p>
            <div className="flex gap-6">
              <Link to="/privacy" className="hover:text-honey-400 transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-honey-400 transition-colors">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
