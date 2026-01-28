// backend/scripts/check-admin.js
const db = require('../config/database');
const bcrypt = require('bcryptjs');

async function checkAndCreateAdmin() {
  try {
    // Check if admin exists
    const result = await db.query('SELECT * FROM admin_users WHERE username = $1', ['admin']);
    
    if (result.rows.length === 0) {
      console.log('❌ Admin user does not exist. Creating...');
      
      // Create admin user
      const hashedPassword = await bcrypt.hash('admin123', 10);
      
      await db.query(
        `INSERT INTO admin_users (username, email, password_hash, full_name, role)
         VALUES ($1, $2, $3, $4, $5)`,
        ['admin', 'admin@honey.co.ke', hashedPassword, 'System Administrator', 'super_admin']
      );
      
      console.log('✅ Admin user created successfully!');
    } else {
      console.log('✅ Admin user exists:', {
        id: result.rows[0].id,
        username: result.rows[0].username,
        email: result.rows[0].email,
        role: result.rows[0].role,
        is_active: result.rows[0].is_active
      });
      
      // Test password
      const isValid = await bcrypt.compare('admin123', result.rows[0].password_hash);
      console.log('Password test:', isValid ? '✅ Correct' : '❌ Incorrect - resetting...');
      
      if (!isValid) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await db.query(
          'UPDATE admin_users SET password_hash = $1 WHERE username = $2',
          [hashedPassword, 'admin']
        );
        console.log('✅ Password reset to: admin123');
      }
    }
    
    console.log('\n📋 Login Credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
}

checkAndCreateAdmin();