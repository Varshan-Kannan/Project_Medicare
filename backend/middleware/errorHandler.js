// FIX-5: generic error responses. Full details are logged on the server only.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
 console.error('[%s] %s %s:', new Date().toISOString(), req.method, req.originalUrl, err);

  // Malformed JSON body sent by the client
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid request body' });
  }
  // Duplicate key (for example an email that is already registered)
  if (err.code === 11000) {
    return res.status(400).json({ message: 'Email is already registered' });
  }
  res.status(500).json({ message: 'Something went wrong. Please try again later.' });
}

module.exports = errorHandler;
