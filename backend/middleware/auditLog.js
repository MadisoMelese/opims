const AuditLog = require('../models/AuditLog');

/**
 * Middleware factory that creates an audit log entry after a successful operation.
 *
 * @param {string} action - The action being performed (e.g., 'CREATE_INMATE')
 * @param {string} resourceType - The resource type (e.g., 'Inmate')
 * @param {Function} getResourceId - Optional function(req, res) to extract the resource ID
 */
const audit = (action, resourceType, getResourceId = null) => {
  return async (req, res, next) => {
    // Store original json method to intercept the response
    const originalJson = res.json.bind(res);

    res.json = async (body) => {
      // Only log on successful responses (2xx)
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user) {
        try {
          const resourceId = getResourceId ? getResourceId(req, body) : null;

          await AuditLog.create({
            performedBy: req.user._id,
            action,
            resourceType,
            resourceId: resourceId || body?.data?._id || null,
            changes: req.body || null,
            ipAddress: req.ip,
            userAgent: req.headers['user-agent'],
          });
        } catch (err) {
          // Audit log failure should not break the main response
          console.error('Audit log error:', err.message);
        }
      }
      return originalJson(body);
    };

    next();
  };
};

module.exports = { audit };
