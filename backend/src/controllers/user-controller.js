const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { prisma } = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/appError");
const { requireText } = require("../utils/validate");
const DEFAULT_CATEGORIES = require("../config/default-categories");

const generateToken = (userId) => {
  return jwt.sign(
    {
      id: userId,
    },
    process.env.JWT_SECRET,
    { expiresIn: "5d" },
  );
};

const toUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  currency: user.currency,
});

const hashPassword = async (password) => {
  if (typeof password !== "string" || password.length < 6) {
    throw new AppError("Password must be at least 6 characters", 400);
  }
  return bcrypt.hash(password, await bcrypt.genSalt(10));
};

// ─────────────────────────────────────────
// @route   POST /api/v1/auth/register
// @access  Public
// ─────────────────────────────────────────
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, currency } = req.body;

  if (!name || !email || !password) {
    throw new AppError("Name, Email and Password are required", 400);
  }

  const data = {
    name: requireText(name, "Name"),
    email: requireText(email, "Email"),
    password: await hashPassword(password),
    ...(currency && { currency: String(currency) }),
  };

  //check if email already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
  });
  if (existingUser) throw new AppError("Email already registered", 400);

  // nested write: the user and default categories are created atomically
  const user = await prisma.user.create({
    data: { ...data, categories: { create: DEFAULT_CATEGORIES } },
  });

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    token: generateToken(user.id),
    user: toUser(user),
  });
});

// ─────────────────────────────────────────
// @route   POST /api/v1/auth/login
// @access  Public
// ─────────────────────────────────────────
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    throw new AppError("Email and Password are required", 400);

  //find user
  const user = await prisma.user.findUnique({
    where: { email: String(email).trim() },
  });
  if (!user) throw new AppError("Invalid email or password", 401);

  //compare password
  const isMatch = await bcrypt.compare(String(password), user.password);
  if (!isMatch) throw new AppError("Invalid email or password", 401);

  res.status(200).json({
    success: true,
    message: "Login successful",
    token: generateToken(user.id),
    user: toUser(user),
  });
});

// ─────────────────────────────────────────
// @route   GET /api/v1/auth/me
// @access  Private (requires token)
// ─────────────────────────────────────────
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: { ...toUser(req.user), createdAt: req.user.createdAt },
  });
});

// ─────────────────────────────────────────
// @route   PUT /api/v1/auth/update-profile
// @access  Private
// ─────────────────────────────────────────
const updateProfile = asyncHandler(async (req, res) => {
  const { name, currency } = req.body;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      ...(name !== undefined && { name: requireText(name, "Name") }),
      ...(currency !== undefined && {
        currency: requireText(currency, "Currency"),
      }),
    },
  });

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user: toUser(user),
  });
});

// ─────────────────────────────────────────
// @route   PUT /api/v1/auth/change-password
// @access  Private
// ─────────────────────────────────────────
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new AppError("Current Password and New Password are required", 400);
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });

  //verify password
  const isMatch = await bcrypt.compare(String(currentPassword), user.password);
  if (!isMatch) throw new AppError("Current Password is incorrect", 401);

  //hash new password and save
  await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(newPassword) },
  });

  res.status(200).json({
    success: true,
    message: "Password changed successfully",
  });
});

// ─────────────────────────────────────────
// @route   DELETE /api/v1/auth/delete-account
// @access  Private
// ─────────────────────────────────────────
const deleteAccount = asyncHandler(async (req, res) => {
  // categories, transactions and budgets are removed by ON DELETE CASCADE
  await prisma.user.delete({ where: { id: req.user.id } });

  res.status(200).json({
    success: true,
    message: "Account deleted successfully",
  });
});

module.exports = {
  registerUser,
  login,
  getMe,
  updateProfile,
  changePassword,
  deleteAccount,
};
