# 🚀 Production Deployment Guide

## Pre-Deployment Checklist

### 1. M-Pesa Production Setup
- [ ] Register business with Safaricom
- [ ] Apply for Daraja API production credentials
- [ ] Get production Consumer Key and Secret
- [ ] Obtain production Passkey
- [ ] Note your production Till/Paybill number
- [ ] Test in sandbox environment first

### 2. Domain & SSL
- [ ] Purchase domain name (e.g., purehoney.co.ke)
- [ ] Set up DNS records
- [ ] Obtain SSL certificate (Let's Encrypt or paid)
- [ ] Configure HTTPS for both frontend and backend

### 3. Database Setup
- [ ] Choose managed PostgreSQL provider (Supabase, Railway, AWS RDS)
- [ ] Create production database
- [ ] Set strong password
- [ ] Enable SSL connections
- [ ] Configure automated backups
- [ ] Set up connection pooling

## Backend Deployment (Railway)

### Step 1: Prepare Repository
```bash
cd honey-ecommerce/backend
git init
git add .
git commit -m "Initial backend setup"
```

### Step 2: Deploy to Railway
1. Visit railway.app and sign in with GitHub
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Railway will auto-detect Node.js

### Step 3: Configure Environment Variables
Add these in Railway dashboard:

```env
NODE_ENV=production
PORT=5000

# Database
DATABASE_URL=postgresql://user:pass@host:5432/db_name

# JWT
JWT_SECRET=generate-strong-random-secret-here
JWT_EXPIRES_IN=7d

# M-Pesa Production
MPESA_CONSUMER_KEY=your_production_consumer_key
MPESA_CONSUMER_SECRET=your_production_consumer_secret
MPESA_PASSKEY=your_production_passkey
MPESA_SHORTCODE=your_production_shortcode
MPESA_ENVIRONMENT=production
MPESA_CALLBACK_URL=https://api.purehoney.co.ke/api/payments/mpesa/callback

# Frontend URL
FRONTEND_URL=https://purehoney.co.ke

# Delivery
DELIVERY_FEE_NAIROBI=200
DELIVERY_FEE_OTHER=350
```

### Step 4: Custom Domain
1. Go to Settings → Domains
2. Add custom domain: api.purehoney.co.ke
3. Add CNAME record to your DNS:
   - Name: api
   - Value: provided by Railway
   - TTL: 3600

### Step 5: Initialize Database
```bash
# Connect to production database
psql $DATABASE_URL

# Run schema
\i database/schema.sql
```

## Frontend Deployment (Vercel)

### Step 1: Prepare for Build
```bash
cd honey-ecommerce/frontend

# Create production build locally to test
npm run build
```

### Step 2: Deploy to Vercel
1. Visit vercel.com and sign in with GitHub
2. Click "Add New Project"
3. Import your repository
4. Select the frontend directory
5. Configure build settings:
   - Framework Preset: Create React App
   - Build Command: `npm run build`
   - Output Directory: `build`
   - Install Command: `npm install`

### Step 3: Environment Variables
Add in Vercel dashboard:

```env
REACT_APP_API_URL=https://api.purehoney.co.ke/api
```

### Step 4: Custom Domain
1. Go to Settings → Domains
2. Add: purehoney.co.ke and www.purehoney.co.ke
3. Add DNS records:
   - A record: @ → 76.76.21.21
   - CNAME: www → cname.vercel-dns.com

## Alternative: DigitalOcean Droplet

### Setup Server
```bash
# Create Ubuntu 22.04 droplet
# SSH into server
ssh root@your_server_ip

# Update system
apt update && apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt install -y nodejs

# Install PostgreSQL
apt install -y postgresql postgresql-contrib

# Install Nginx
apt install -y nginx

# Install Certbot for SSL
apt install -y certbot python3-certbot-nginx
```

### Configure PostgreSQL
```bash
sudo -u postgres psql

CREATE DATABASE honey_ecommerce;
CREATE USER honey_user WITH PASSWORD 'strong_password';
GRANT ALL PRIVILEGES ON DATABASE honey_ecommerce TO honey_user;
\q
```

### Deploy Backend
```bash
# Clone repository
cd /var/www
git clone your-repo-url honey-backend
cd honey-backend/backend

# Install dependencies
npm install --production

# Create .env file
nano .env
# Add all production environment variables

# Run migrations
psql -U honey_user -d honey_ecommerce < ../database/schema.sql

# Install PM2 for process management
npm install -g pm2

# Start application
pm2 start server.js --name honey-api
pm2 save
pm2 startup
```

### Configure Nginx for Backend
```bash
nano /etc/nginx/sites-available/honey-api

# Add configuration:
server {
    listen 80;
    server_name api.purehoney.co.ke;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}

# Enable site
ln -s /etc/nginx/sites-available/honey-api /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx

# Setup SSL
certbot --nginx -d api.purehoney.co.ke
```

### Deploy Frontend
```bash
cd /var/www
git clone your-repo-url honey-frontend
cd honey-frontend/frontend

# Create production .env
echo "REACT_APP_API_URL=https://api.purehoney.co.ke/api" > .env

# Build
npm install
npm run build

# Configure Nginx for Frontend
nano /etc/nginx/sites-available/honey-frontend

# Add configuration:
server {
    listen 80;
    server_name purehoney.co.ke www.purehoney.co.ke;
    root /var/www/honey-frontend/frontend/build;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}

# Enable site
ln -s /etc/nginx/sites-available/honey-frontend /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx

# Setup SSL
certbot --nginx -d purehoney.co.ke -d www.purehoney.co.ke
```

## Post-Deployment

### 1. Test M-Pesa Integration
```bash
# Test STK Push
curl -X POST https://api.purehoney.co.ke/api/payments/mpesa/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "test-order-id",
    "phoneNumber": "254712345678"
  }'

# Monitor logs
pm2 logs honey-api
```

### 2. Create Admin User
```bash
psql -U honey_user -d honey_ecommerce

INSERT INTO admin_users (username, email, password_hash, full_name, role)
VALUES (
  'admin',
  'admin@purehoney.co.ke',
  '$2b$10$YourHashedPasswordHere',
  'Administrator',
  'super_admin'
);
```

Generate password hash:
```javascript
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('YourSecurePassword', 10);
console.log(hash);
```

### 3. Setup Monitoring
```bash
# Install monitoring tools
npm install -g pm2-logrotate
pm2 install pm2-logrotate

# Configure log rotation
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### 4. Configure Firewall
```bash
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

### 5. Regular Backups
```bash
# Create backup script
nano /root/backup-db.sh

#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump -U honey_user honey_ecommerce > /backups/honey_db_$DATE.sql
# Upload to cloud storage
# rclone copy /backups/honey_db_$DATE.sql remote:backups/

chmod +x /root/backup-db.sh

# Schedule with cron (daily at 2 AM)
crontab -e
0 2 * * * /root/backup-db.sh
```

## Monitoring & Maintenance

### Health Checks
- Monitor API uptime: UptimeRobot, Pingdom
- Database performance: pg_stat_statements
- Application metrics: PM2 monitoring
- M-Pesa callback success rate

### Logs
```bash
# View application logs
pm2 logs honey-api

# View Nginx logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log

# View PostgreSQL logs
tail -f /var/log/postgresql/postgresql-14-main.log
```

### Updates
```bash
# Pull latest code
cd /var/www/honey-backend
git pull origin main

# Backend updates
cd backend
npm install
pm2 restart honey-api

# Frontend updates
cd /var/www/honey-frontend/frontend
git pull origin main
npm install
npm run build
```

## Security Hardening

### 1. Database Security
```sql
-- Revoke public access
REVOKE ALL ON DATABASE honey_ecommerce FROM PUBLIC;

-- Use strong password
ALTER USER honey_user WITH PASSWORD 'very-strong-random-password';

-- Enable SSL
ALTER USER honey_user SET ssl TO true;
```

### 2. Environment Variables
- Never commit .env files
- Use strong random secrets
- Rotate credentials regularly
- Use secret management (AWS Secrets Manager, Vault)

### 3. Rate Limiting
Already configured in backend:
- 100 requests per 15 minutes
- Excludes M-Pesa callback endpoint

### 4. HTTPS Only
- Redirect HTTP to HTTPS
- HSTS headers enabled
- Secure cookie flags

## Troubleshooting

### M-Pesa Callbacks Not Received
1. Verify callback URL is publicly accessible
2. Check HTTPS is working
3. Ensure no firewall blocking
4. Test with Postman
5. Check Safaricom whitelist

### High Memory Usage
```bash
# Check memory
free -h

# Restart PM2
pm2 restart all

# Increase swap if needed
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
```

### Database Connection Issues
```bash
# Check PostgreSQL status
systemctl status postgresql

# Check connections
psql -U honey_user -d honey_ecommerce -c "SELECT count(*) FROM pg_stat_activity;"

# Increase max connections if needed
# Edit /etc/postgresql/14/main/postgresql.conf
max_connections = 200
```

## Performance Optimization

### Database
```sql
-- Create indexes
CREATE INDEX CONCURRENTLY idx_orders_created ON orders(created_at DESC);
CREATE INDEX CONCURRENTLY idx_products_active ON products(is_active);

-- Analyze tables
ANALYZE products;
ANALYZE orders;
ANALYZE mpesa_transactions;
```

### Nginx Caching
```nginx
# Add to nginx config
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=api_cache:10m max_size=100m inactive=60m;

location /api/products {
    proxy_cache api_cache;
    proxy_cache_valid 200 5m;
    proxy_pass http://localhost:5000;
}
```

### Frontend CDN
- Use Cloudflare or similar CDN
- Enable caching for static assets
- Optimize images (WebP format)
- Minify JavaScript and CSS

---

## Support & Maintenance

For ongoing support:
- Monitor error logs daily
- Review M-Pesa transactions
- Check database performance weekly
- Update dependencies monthly
- Security patches immediately
- Backup verification monthly

**Emergency Contacts:**
- Technical Support: tech@purehoney.co.ke
- M-Pesa Support: 0711 082 072
- Hosting Support: Check provider docs
