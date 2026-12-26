
const bcrypt = require("bcryptjs");
const readline = require("readline/promises");
const db = require("./db");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function createAdmin() {
  try {
    const fullName = await rl.question("Enter admin name: ");
    const email = (await rl.question("Enter admin email: "))
      .trim()
      .toLowerCase();
    const password = await rl.question("Enter admin password: ");

    if (!fullName.trim() || !email || password.length < 8) {
      console.log("Please enter valid details. Password must be at least 8 characters.");
      return;
    }

    const [existing] = await db.execute(
      "SELECT user_id FROM users WHERE email = ?",
      [email]
    );

    if (existing.length > 0) {
      console.log("This email is already registered. No changes made.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.execute(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES (?, ?, ?, 'admin')`,
      [fullName.trim(), email, hashedPassword]
    );

    console.log("Admin account created successfully!");

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    rl.close();
    await db.end();
  }
}

createAdmin();
