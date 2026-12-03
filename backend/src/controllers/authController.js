const { VALID_ROLES, hashPassword, signToken, verifyPassword } = require("../middleware/auth");
const storage = require("../services/storage");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const register = async (req, res) => {
  try {
    const { role = "student", email, password, fullName, companyName } = req.body || {};
    if (!["student", "company"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Self-registration is allowed only for student or company roles."
      });
    }
    if (!fullName || String(fullName).trim().length < 2) {
      return res.status(400).json({ success: false, message: "Full name is required (min 2 chars)." });
    }
    if (!email || !EMAIL_RE.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: "Valid email address is required." });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters." });
    }

    const user = await storage.createUser({
      role,
      email: String(email).trim(),
      passwordHash: hashPassword(password),
      fullName: String(fullName).trim(),
      companyName: companyName ? String(companyName).trim() : undefined
    });

    const token = signToken({ id: user.id, role: user.role, email: user.email });
    return res.status(201).json({
      success: true,
      message: "Account registered successfully.",
      token,
      user
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, message: "An account with this email already exists." });
    }
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Registration failed." });
  }
};

const login = async (req, res) => {
  try {
    const { role, email, password } = req.body || {};
    if (!password) {
      return res.status(400).json({ success: false, message: "Password is required." });
    }
    if (!email && (!role || !VALID_ROLES.has(role))) {
      return res.status(400).json({ success: false, message: "Valid role or email is required." });
    }

    const user = await storage.findUserForLogin({
      role: role && VALID_ROLES.has(role) ? role : undefined,
      email: email ? String(email).trim() : undefined
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ success: false, message: "Incorrect credentials. Please try again." });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This account belongs to the ${user.role} role, not ${role}.`
      });
    }

    const safeUser = {
      id: user.id,
      role: user.role,
      email: user.email,
      fullName: user.fullName
    };
    const token = signToken({ id: safeUser.id, role: safeUser.role, email: safeUser.email });
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: safeUser
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Login failed.", error: error.message });
  }
};

const me = async (req, res) => {
  const user = await storage.findUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: "User not found." });
  }
  return res.status(200).json({ success: true, user });
};

const logout = async (_req, res) => {
  return res.status(200).json({ success: true, message: "Logged out." });
};

module.exports = { register, login, me, logout };
