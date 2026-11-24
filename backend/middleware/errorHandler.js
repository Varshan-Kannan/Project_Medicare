// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(err);
  // WEAKNESS-5: information disclosure - internal error message and stack trace sent to the client
  res.status(500).json({ message: err.message, stack: err.stack });
}

module.exports = errorHandler;
