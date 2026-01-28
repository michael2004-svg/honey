# 🍯 Honey E-Commerce Platform

A complete, production-ready e-commerce platform for selling honey products in Kenya, featuring M-Pesa STK Push payment integration, real-time stock management, and a premium user experience.

## 🌟 Features

### Customer Features
- **Premium UI/UX**: Mobile-first, nature-inspired design with organic aesthetics
- **Product Catalog**: Browse honey products with detailed information and health benefits
- **Smart Cart**: Real-time price calculations with delivery fee estimation
- **Guest Checkout**: No account required for quick purchases
- **M-Pesa Integration**: Secure STK Push payments via Safaricom Daraja API
- **Order Tracking**: Real-time order status updates
- **Responsive Design**: Optimized for all devices

### Admin Features
- **Dashboard**: Comprehensive analytics and statistics
- **Order Management**: Track and update order status (Pending → Paid → Processing → Dispatched → Delivered)
- **Inventory Control**: Real-time stock management
- **Payment Tracking**: Monitor M-Pesa transactions
- **Secure Authentication**: JWT-based admin access

### Technical Features
- **Secure Payment Flow**: Stock deduction only after successful payment
- **Database Transactions**: ACID-compliant operations
- **Rate Limiting**: API protection against abuse
- **Error Handling**: Comprehensive error management
- **Callback Verification**: Secure M-Pesa callback handling

## 🛠 Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 14+
- **Authentication**: JWT + bcrypt
- **Payment**: Safaricom Daraja API (M-Pesa)
- **Security**: Helmet, CORS, Rate Limiting

### Frontend
- **Framework**: React 18
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **HTTP Client**: Axios
- **State Management**: Context API
- **Icons**: Lucide React

## 📁 Project Structure

```
honey-ecommerce/
├── backend/
│   ├── config/
│   │   └── database.js          # PostgreSQL connection
│   ├── controllers/
│   │   ├── orders.controller.js
│   │   ├── payments.controller.js
│   │   └── products.controller.js
│   ├── middleware/
│   │   └── auth.js               # JWT authentication
│   ├── routes/
│   │   └── index.js              # API routes
│   ├── services/
│   │   └── mpesa.service.js      # M-Pesa integration
│   ├── .env.example
│   ├── package.json
│   └── server.js                 # Entry point
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   └── Footer.jsx
│   │   ├── context/
│   │   │   └── CartContext.js
│   │   ├── pages/
│   │   │   ├── HomePage.jsx
│   │   │   ├── ProductsPage.jsx
│   │   │   ├── ProductDetailPage.jsx
│   │   │   ├── CartPage.jsx
│   │   │   ├── CheckoutPage.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.js
│   │   └── index.css
│   ├── package.json
│   └── tailwind.config.js
└── database/
    └── schema.sql                # Database schema
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js 18 or higher
- PostgreSQL 14 or higher
- M-Pesa Daraja API credentials (Consumer Key, Consumer Secret, Passkey)

### 1. Database Setup

```bash
# Create database
createdb honey_ecommerce

# Run migrations
psql honey_ecommerce < database/schema.sql
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your credentials

# Start development server
npm run dev

# Start production server
npm start
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

## ⚙️ Configuration

### Backend Environment Variables

```env
# Server
NODE_ENV=development
PORT=5000
API_URL=http://localhost:5000

# Database
DATABASE_URL=postgresql://username:password@localhost:5432/honey_ecommerce

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# M-Pesa Daraja API
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=174379
MPESA_ENVIRONMENT=sandbox  # or production
MPESA_CALLBACK_URL=https://yourdomain.com/api/payments/mpesa/callback

# Frontend
FRONTEND_URL=http://localhost:3000

# Delivery
DELIVERY_FEE_NAIROBI=200
DELIVERY_FEE_OTHER=350
```

### Frontend Environment Variables

Create `.env` in the frontend directory:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

## 📡 API Documentation

### Public Endpoints

#### Products
```http
GET /api/products
GET /api/products/:slug
POST /api/products/check-stock
```

#### Orders
```http
POST /api/orders
GET /api/orders/:orderId
GET /api/orders/track/:orderNumber
```

#### Payments
```http
POST /api/payments/mpesa/initiate
POST /api/payments/mpesa/callback
GET /api/payments/status/:checkoutRequestId
GET /api/payments/order/:orderId/history
```

### Protected Endpoints (Admin)

#### Authentication
```http
POST /api/admin/login
GET /api/admin/me
POST /api/admin/change-password
```

#### Admin - Products
```http
POST /api/admin/products
PUT /api/admin/products/:variantId/stock
```

#### Admin - Orders
```http
GET /api/admin/orders
GET /api/admin/orders/stats
PUT /api/admin/orders/:orderId/status
```

#### Admin - Transactions
```http
GET /api/admin/transactions
```

### Example Request: Create Order

```javascript
POST /api/orders
Content-Type: application/json

{
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "0712345678",
  "deliveryAddress": "123 Main Street, Apt 4B",
  "deliveryCity": "Nairobi",
  "deliveryCounty": "Nairobi",
  "items": [
    {
      "variantId": "uuid-here",
      "quantity": 2
    }
  ],
  "notes": "Please call before delivery"
}
```

### Example Request: Initiate M-Pesa Payment

```javascript
POST /api/payments/mpesa/initiate
Content-Type: application/json

{
  "orderId": "order-uuid",
  "phoneNumber": "254712345678"
}
```

## 💳 M-Pesa Integration Flow

1. **Customer initiates checkout** → Order created with status "pending"
2. **STK Push request sent** → M-Pesa prompt appears on customer's phone
3. **Customer enters PIN** → Payment processed by Safaricom
4. **Callback received** → Backend validates and processes callback
5. **Payment confirmed** → Order status updated to "paid", stock deducted
6. **Order processed** → Status changed to "processing" → "dispatched" → "delivered"

### Callback Security
- Callbacks are verified against checkout request IDs
- Stock is only deducted after successful payment confirmation
- Failed payments are logged and orders are cancelled
- All callbacks return success to Safaricom to prevent retries

## 🔒 Security Features

- **JWT Authentication**: Secure admin access with token expiration
- **Password Hashing**: bcrypt with 10 rounds
- **SQL Injection Protection**: Parameterized queries
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS Configuration**: Restricted to frontend domain
- **Helmet.js**: Security headers
- **Input Validation**: Server-side validation for all inputs
- **Transaction Safety**: Database transactions for critical operations

## 📊 Database Schema

### Core Tables
- **products**: Product catalog
- **product_variants**: Size/price variations with stock
- **orders**: Customer orders
- **order_items**: Order line items
- **mpesa_transactions**: Payment records
- **admin_users**: Admin authentication
- **activity_logs**: Audit trail

### Key Relationships
- Products → Product Variants (1:Many)
- Orders → Order Items (1:Many)
- Orders → M-Pesa Transactions (1:Many)
- Order Items → Product Variants (Many:1)

## 🎨 Design System

### Color Palette
- **Honey**: Primary brand colors (#ee9419 - #f2ae3c)
- **Earth**: Neutral tones (#f7f6f4 - #3f3b35)
- **Semantic**: Success, Warning, Error, Info states

### Typography
- **Display**: Cormorant Garamond (headings)
- **Body**: Lora (paragraphs)
- **Sans**: Inter (UI elements)

### Components
- Glass morphism cards
- Organic blob backgrounds
- Honeycomb pattern textures
- Honey drip animations
- Floating elements

## 🚢 Deployment

### Backend Deployment (Railway/Heroku/DigitalOcean)

```bash
# Set environment variables in platform dashboard
# Ensure DATABASE_URL and M-Pesa credentials are set
# Deploy from Git repository
```

### Frontend Deployment (Vercel/Netlify)

```bash
# Build command
npm run build

# Output directory
build

# Environment variables
REACT_APP_API_URL=https://your-api-domain.com/api
```

### Database Deployment
- Use managed PostgreSQL (Railway, Supabase, AWS RDS)
- Run schema.sql to initialize
- Enable connection pooling
- Set up automated backups

### M-Pesa Production Setup
1. Get production credentials from Safaricom
2. Update MPESA_ENVIRONMENT=production
3. Configure production callback URL with SSL
4. Test with small transactions first
5. Monitor callback logs

## 📈 Performance Optimization

- Database indexes on frequently queried columns
- Connection pooling for PostgreSQL
- React.lazy for code splitting (future enhancement)
- Image optimization with CDN
- Gzip compression
- API rate limiting

## 🧪 Testing

```bash
# Backend tests (implement with Jest)
cd backend
npm test

# Frontend tests (implement with React Testing Library)
cd frontend
npm test
```

## 🐛 Troubleshooting

### M-Pesa Issues
- **STK Push not received**: Verify phone number format (254XXXXXXXXX)
- **Callback not working**: Ensure public HTTPS URL, check firewall
- **Payment timeout**: Check M-Pesa status endpoint, verify credentials

### Database Issues
- **Connection refused**: Check DATABASE_URL, PostgreSQL service
- **Migration errors**: Ensure clean database, check SQL syntax
- **Performance slow**: Add missing indexes, optimize queries

### Frontend Issues
- **API errors**: Verify REACT_APP_API_URL, check CORS configuration
- **Build failures**: Clear node_modules, reinstall dependencies
- **Styling issues**: Rebuild Tailwind, check CSS imports

## 📝 License

This project is proprietary. All rights reserved.

## 🤝 Support

For support, email support@purehoney.co.ke or contact the development team.

## 🗺 Roadmap

- [ ] Email notifications (order confirmation, dispatch)
- [ ] SMS notifications via Africa's Talking
- [ ] Customer accounts and order history
- [ ] Product reviews and ratings
- [ ] Loyalty program and discounts
- [ ] Advanced analytics dashboard
- [ ] Multi-currency support
- [ ] Bulk order management
- [ ] Export reports (PDF, Excel)

---

Built with ❤️ for Kenya's finest honey producers
