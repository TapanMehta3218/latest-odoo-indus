const {
  findUserByEmail,
  verifyPassword,
  generateJWT,
  generateOTP,
  storeOTP,
  validateOTP,
  hashPassword,
  updatePassword,
} = require("../services/auth.service");

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = generateJWT(user.user_id, user.role);
    return res.status(200).json({
      token,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(404).json({ error: "No account found with this email" });
    }

    const otp = generateOTP();
    await storeOTP(user.user_id, otp);
    console.log(`OTP for ${email}: ${otp}`);

    return res.status(200).json({ message: "OTP sent successfully" });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function resetPassword(req, res) {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res
        .status(400)
        .json({ error: "email, otp and newPassword are required" });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: "No account found with this email" });
    }

    const isValidOtp = await validateOTP(user.user_id, otp);
    if (!isValidOtp) {
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    const hashedPassword = await hashPassword(newPassword);
    await updatePassword(user.user_id, hashedPassword);

    return res.status(200).json({ message: "Password reset successful" });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

module.exports = {
  login,
  forgotPassword,
  resetPassword,
};
