import pool from '../config/database.js';

const targetEmail = process.argv[2] || process.env.SUPER_ADMIN_EMAIL;

if (!targetEmail) {
  console.error('Usage: node src/scripts/assign_superadmin.js <user-email>');
  process.exit(1);
}

async function assignSuperAdmin() {
  const client = await pool.connect();
  try {
    const superAdminRole = await client.query(
      "SELECT id FROM roles WHERE name = 'SUPER_ADMIN'"
    );
    const user = await client.query(
      'SELECT id, tenant_id FROM users WHERE LOWER(email) = LOWER($1)',
      [targetEmail]
    );

    if (!superAdminRole.rows.length) {
      console.error('SUPER_ADMIN role not found. Run seed_rbac.js first.');
      process.exitCode = 1;
      return;
    }

    if (!user.rows.length) {
      console.error(`User not found: ${targetEmail}`);
      process.exitCode = 1;
      return;
    }

    await client.query('DELETE FROM user_roles WHERE user_id = $1', [user.rows[0].id]);
    await client.query(
      `INSERT INTO user_roles (user_id, role_id, tenant_id)
       VALUES ($1, $2, $3)`,
      [user.rows[0].id, superAdminRole.rows[0].id, user.rows[0].tenant_id]
    );
    console.log(`Assigned SUPER_ADMIN role to ${targetEmail}`);
  } finally {
    client.release();
    await pool.end();
  }
}

assignSuperAdmin();
