/**
 * Supabase User Creation Tool
 * Bypasses email signup rate limits and confirmation by using the admin service role API.
 * 
 * Usage:
 *   node create_user.js <email> <password> <name> <role> [usn] [college] [branch] [semester]
 * 
 * Examples:
 *   node create_user.js student@gmail.com 123456 "Test Student" student 1RV20CS001 RVCE CSE 6
 *   node create_user.js admin2@gmail.com 123456 "Secondary Admin" admin
 */

const SUPABASE_URL = 'https://vgptrbvllbqbdzuottux.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'YOUR_SUPABASE_SERVICE_ROLE_KEY_HERE';

const args = process.argv.slice(2);

if (args.length < 4) {
  console.log(`
Supabase User Creation Tool (Bypasses Rate Limits)
--------------------------------------------------
Usage:
  node create_user.js <email> <password> <name> <role: student|admin> [usn] [college] [branch] [semester]

Examples:
  node create_user.js student1@gmail.com password123 "Student One" student 1RV20CS001 RVCE CSE 6
  node create_user.js admin@gmail.com password123 "Admin Teacher" admin
`);
  process.exit(1);
}

const [email, password, name, role, usn, college, branch, semester] = args;

if (role !== 'student' && role !== 'admin') {
  console.error('Error: Role must be "student" or "admin".');
  process.exit(1);
}

if (password.length < 6) {
  console.warn('Warning: Supabase requires a minimum of 6 characters for passwords by default.');
}

async function run() {
  console.log(`Creating ${role} account for ${email}...`);

  try {
    // 1. Create auth user with confirmed email
    const authRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password: password,
        email_confirm: true,
        user_metadata: {
          name: name.trim(),
          role: role
        }
      })
    });

    const authData = await authRes.json();
    if (!authRes.ok) {
      console.error('Failed to create auth user:', authData);
      process.exit(1);
    }

    const userId = authData.id;
    console.log(`✓ Auth user created successfully. ID: ${userId}`);

    // 2. Update profiles table with extra metadata
    const updatePayload = {
      role: role,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      status: 'active'
    };

    if (role === 'student') {
      updatePayload.usn = usn ? usn.trim().toUpperCase() : null;
      updatePayload.college = college ? college.trim() : null;
      updatePayload.branch = branch ? branch.trim() : null;
      updatePayload.semester = semester ? semester.trim() : null;
    }

    const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${userId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(updatePayload)
    });

    const profileData = await profileRes.json();
    if (!profileRes.ok) {
      console.error('Warning: Auth user was created but failed to update profile table:', profileData);
    } else {
      console.log('✓ Public profile updated successfully!');
      console.log(profileData);
    }

    console.log(`\n🎉 User successfully registered! You can now log in using:\nEmail: ${email}\nPassword: ${password}\n`);
  } catch (err) {
    console.error('Network/Server error:', err);
  }
}

run();
