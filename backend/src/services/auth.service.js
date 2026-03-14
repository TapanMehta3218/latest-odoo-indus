const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const redis = require("../config/redis");
const { otpKey } = require("../cache/redis-keys");

async function findUserByEmail(email) {
  const query = `
    SELECT user_id, name, email, password_hash, role
    FROM users
    WHERE email = $1
  `;
  const { rows } = await pool.query(query, [email]);
  return rows[0] || null;
}

async function findUserById(user_id) {
  const query = `
    SELECT user_id, name, email, role
    FROM users
    WHERE user_id = $1
  `;
  const { rows } = await pool.query(query, [user_id]);
  return rows[0] || null;
}

async function hashPassword(plainText) {
  return bcrypt.hash(plainText, 10);
}

async function verifyPassword(plainText, hash) {
  return bcrypt.compare(plainText, hash);
}

function generateJWT(user_id, role) {
  return jwt.sign(
    { userId: user_id, role },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );
}

function verifyJWT(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (_error) {
    return null;
  }
}

function generateOTP() {
  return String(Math.floor(Math.random() * 1000000)).padStart(6, "0");
}

async function storeOTP(user_id, otp) {
  await redis.setex(otpKey(user_id), 600, otp);
}

async function validateOTP(user_id, otp) {
  const stored = await redis.get(otpKey(user_id));
  if (!stored || stored !== otp) {
    return false;
  }

  await redis.del(otpKey(user_id));
  return true;
}

async function updatePassword(user_id, hashedPassword) {
  await pool.query(
    "UPDATE users SET password_hash = $1 WHERE user_id = $2",
    [hashedPassword, user_id]
  );
}

module.exports = {
  findUserByEmail,
  findUserById,
  hashPassword,
  verifyPassword,
  generateJWT,
  verifyJWT,
  generateOTP,
  storeOTP,
  validateOTP,
  updatePassword,
};
