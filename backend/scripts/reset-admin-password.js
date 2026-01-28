const bcrypt = require('bcryptjs');
const db = require('../config/database');

const resetAdminPassword = async () => {
  try {
    const username = 'admin';           // Change if needed
    const newPassword = 'admin123';     // Change to whatever you want

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update the admin user in the database
    const result = await db.query(
      'UPDATE admin_users SET password_hash = $1 WHERE username = $2 RETURNING username',
      [hashedPassword, username]
    );

    if (result.rowCount === 0) {
      console.log(`❌ No admin user found with username "${username}"`);
    } else {
      console.log(`✅ Password for "${username}" has been reset to "${newPassword}"`);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error resetting admin password:', error);
    process.exit(1);
  }
};

resetAdminPassword();
