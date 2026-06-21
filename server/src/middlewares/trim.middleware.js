const xss = require('xss');

const trimAndSanitizeMiddleware = (req, res, next) => {
  const cleanStrings = (obj) => {
    Object.keys(obj).forEach((key) => {
      if (typeof obj[key] === 'string') {
        // Trim whitespace and sanitize HTML tags to prevent XSS
        obj[key] = xss(obj[key].trim());
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        cleanStrings(obj[key]);
      }
    });
  };

  // Only apply to body and params. 
  // Express 5 makes req.query a read-only getter, so mutating it causes a 500 crash.
  if (req.body) cleanStrings(req.body);
  if (req.params) cleanStrings(req.params);

  next();
};

module.exports = trimAndSanitizeMiddleware;
