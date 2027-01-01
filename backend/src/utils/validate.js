const AppError = require("./appError");

const MAX_AMOUNT = 9999999999.99; // limit of DECIMAL(12,2)

const parseAmount = (value, label = "Amount") => {
  const amount = Math.round(Number(value) * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    throw new AppError(`${label} must be greater than 0`, 400);
  }
  return amount;
};

const parseDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new AppError("Invalid date", 400);
  return date;
};

const parseInteger = (value, label, min, max) => {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return number;
};

const requireText = (value, label) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`${label} is required`, 400);
  }
  return value.trim();
};

module.exports = { parseAmount, parseDate, parseInteger, requireText };
