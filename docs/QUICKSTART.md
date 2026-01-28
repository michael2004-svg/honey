# ⚡ Quick Start Guide

Get the Honey E-Commerce platform running locally in under 10 minutes.

## Prerequisites

Install these before starting:
- [Node.js 18+](https://nodejs.org/)
- [PostgreSQL 14+](https://www.postgresql.org/download/)
- [Git](https://git-scm.com/)

## 🏃 Quick Setup

### 1. Clone & Install (2 minutes)

```bash
# Clone repository
git clone <your-repo-url> honey-ecommerce
cd honey-ecommerce

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Database Setup (2 minutes)

```bash
# Create database
createdb honey_ecommerce

# Run migrations
psql honey_ecommerce < ../database/schema.sql

# Verify tables were created
psql honey_ecommerce -c "\dt"
```

You should see: products, product_variants, orders, order_items, mpesa_transactions, admin_users, activity_logs

### 3. Configure Backend (2 minutes)

```bash
cd backend

# Copy environment template
cp .env.example .env

# Edit .env with your settings
nano .env
```

**Minimum required configuration:**
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://your_username:your_password@localhost:5432/honey_ecommerce
JWT_SECRET=any-random-string-here
FRONTEND_URL=http://localhost:3000

# M-Pesa Sandbox (for testing)
MPESA_CONSUMER_KEY=get-from-daraja
MPESA_CONSUMER_SECRET=get-from-daraja
MPESA_PASSKEY=get-from-daraja
MPESA_SHORTCODE=174379
MPESA_ENVIRONMENT=sandbox
MPESA_CALLBACK_URL=http://localhost:5000/api/payments/mpesa/callback
```

**Get M-Pesa Sandbox Credentials:**
1. Go to [Safaricom Daraja Portal](https://developer.safaricom.co.ke/)
2. Sign up / Login
3. Create a new app
4. Get Consumer Key, Consumer Secret, and Passkey

### 4. Configure Frontend (1 minute)

```bash
cd ../frontend

# Create environment file
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env
```

### 5. Start Development Servers (1 minute)

Open two terminal windows:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

You should see:
```
🍯 HONEY E-COMMERCE API SERVER RUNNING 🍯
Port: 5000
Environment: development
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```

Browser should open automatically at http://localhost:3000

## 🎉 You're Done!

The application is now running:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Health**: http://localhost:5000/api/health

## 🧪 Test the Application

### 1. Browse Products
- Visit http://localhost:3000
- Click "Shop Collection"
- Browse honey products

### 2. Add to Cart
- Click on any product
- Select size and quantity
- Click "Add to Cart"
- View cart in top right

### 3. Test Checkout (Without Payment)
- Go to cart
- Click "Proceed to Checkout"
- Fill in customer details
- Click "Continue to Payment"

**Note:** For M-Pesa testing, you'll need a valid phone number registered with M-Pesa sandbox.

### 4. Access Admin Dashboard
First, create an admin user:

```bash
psql honey_ecommerce

INSERT INTO admin_users (username, email, password_hash, full_name, role)
VALUES (
  'admin',
  'admin@test.com',
  '$2b$10$rKzKqGxJxGxJxGxJxGxJxOhK8qGxJxGxJxGxJxGxJxGxJxGxJxGxJ',
  'Test Admin',
  'super_admin'
);
```

**Default credentials:**
- Username: `admin`
- Password: `admin123`

**⚠️ CHANGE THIS IN PRODUCTION!**

Access admin at: http://localhost:3000/admin (after implementing admin login page)

## 📝 Sample Data

The database schema includes sample products:
- Raw Wild Honey
- Acacia Honey
- Manuka Honey
- Forest Honey

Each with 3 size variants (250g, 500g, 1kg)

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check PostgreSQL is running
pg_isready

# Check database exists
psql -l | grep honey_ecommerce

# Check environment variables
cat backend/.env
```

### Frontend won't start
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install

# Check API URL
cat frontend/.env
```

### Can't connect to database
```bash
# Update DATABASE_URL in backend/.env
# Format: postgresql://username:password@localhost:5432/honey_ecommerce

# Get your PostgreSQL username
whoami

# Test connection
psql honey_ecommerce -c "SELECT 1"
```

### M-Pesa errors
- Ensure you're using sandbox credentials
- Phone number must be in format: 254XXXXXXXXX
- Callback URL must be publicly accessible (use ngrok for local testing)

## 🔧 Development Tips

### Hot Reload
- Backend: Uses nodemon, changes reload automatically
- Frontend: Uses React dev server, hot reload enabled

### Database Reset
```bash
# Drop and recreate database
dropdb honey_ecommerce
createdb honey_ecommerce
psql honey_ecommerce < database/schema.sql
```

### View Logs
```bash
# Backend logs
# Visible in terminal running npm run dev

# Database queries
# Set DEBUG=true in .env for query logging
```

### API Testing
Use Postman, Insomnia, or curl:

```bash
# Get all products
curl http://localhost:5000/api/products

# Get health status
curl http://localhost:5000/api/health

# Create order (POST with JSON body)
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"customerName":"Test User","customerEmail":"test@test.com",...}'
```

## 📚 Next Steps

1. **Explore the Code**
   - `backend/controllers/` - Business logic
   - `backend/services/mpesa.service.js` - Payment integration
   - `frontend/src/pages/` - React components

2. **Customize Design**
   - Edit `frontend/src/index.css` for global styles
   - Modify `frontend/tailwind.config.js` for theme colors

3. **Add Features**
   - Email notifications
   - Order tracking page
   - Product reviews
   - Admin dashboard enhancements

4. **Deploy to Production**
   - See `docs/DEPLOYMENT.md` for full guide
   - Get production M-Pesa credentials
   - Set up domain and SSL

## 🆘 Need Help?

- **Documentation**: Check `README.md`
- **Deployment**: See `docs/DEPLOYMENT.md`
- **API Reference**: See `README.md` API section
- **Database Schema**: See `database/schema.sql`

## 🎯 Common Tasks

### Add a new product
```sql
-- Via SQL
psql honey_ecommerce

INSERT INTO products (name, slug, description, image_url, base_price, category, benefits, origin)
VALUES (
  'Wildflower Honey',
  'wildflower-honey',
  'Sweet honey from diverse wildflowers',
  'https://example.com/image.jpg',
  1400.00,
  'floral',
  ARRAY['Rich in minerals', 'Natural sweetener'],
  'Nairobi Region'
);

-- Add variants
INSERT INTO product_variants (product_id, size, price, stock_quantity, sku)
VALUES 
  ((SELECT id FROM products WHERE slug = 'wildflower-honey'), '250g', 560, 50, 'HNY-WLD-250'),
  ((SELECT id FROM products WHERE slug = 'wildflower-honey'), '500g', 980, 40, 'HNY-WLD-500'),
  ((SELECT id FROM products WHERE slug = 'wildflower-honey'), '1kg', 1400, 30, 'HNY-WLD-1KG');
```

### Update stock
```sql
-- Add 10 units
UPDATE product_variants 
SET stock_quantity = stock_quantity + 10 
WHERE sku = 'HNY-RAW-500';

-- Set to specific amount
UPDATE product_variants 
SET stock_quantity = 100 
WHERE sku = 'HNY-RAW-500';
```

### View recent orders
```sql
SELECT 
  order_number, 
  customer_name, 
  total, 
  status, 
  created_at 
FROM orders 
ORDER BY created_at DESC 
LIMIT 10;
```

---

**Happy Coding! 🍯**
