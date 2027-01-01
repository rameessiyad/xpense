// Prisma error codes that are caused by the request
const PRISMA_ERRORS = {
  P2002: [400, "Record already exists"],
  P2003: [400, "Related record not found"],
  P2025: [404, "Record not found"],
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  if (PRISMA_ERRORS[err.code]) {
    [statusCode, message] = PRISMA_ERRORS[err.code];
  }

  //jwt errors
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid Token";
  }

  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired, please login again";
  }

  // don't send database or server internals to the client
  if (statusCode >= 500) {
    console.error(err);
    message = "Internal Server Error";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorHandler;
