const rateLimit = require('express-rate-limit');

/**
 * Bot Protection Middleware
 * 🛡️ Limits frequency of submissions/votes
 * 🔍 Checks for basic bot indicators in headers
 */

// 1. Strict Rate Limiter for Idea Submissions
// Prevents mass-spamming ideas
const submissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 submissions per window
  message: { 
    message: 'Too many ideas submitted from this IP. To prevent spam, please try again in 15 minutes.' 
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// 2. Rate Limiter for Voting
// Prevents automated vote manipulation
const voteLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // Limit each IP to 20 votes per minute
  message: { 
    message: 'Slow down! Too many voting actions from this IP. Please wait a minute.' 
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// 3. User-Agent / Headers Check
// Identifies common scrapers and automated tools
const botCheck = (req, res, next) => {
  const userAgent = req.get('User-Agent') || '';
  const botPatterns = [
    /bot/i, /spider/i, /crawl/i, /slurp/i, /headless/i, /selenium/i, /puppeteer/i, /python/i, /curl/i, /postman/i, /insomnia/i
  ];

  // Whitelist common innovation platform tools if any (none yet)
  
  if (botPatterns.some(p => p.test(userAgent))) {
    console.warn(`🛑 Bot detected: [${userAgent}] from IP: ${req.ip || 'unknown'}`);
    return res.status(403).json({ 
      message: 'Access denied: Automated traffic detected. Please use a standard web browser.' 
    });
  }

  // Basic header sanity check (real browsers almost always send these)
  const acceptLanguage = req.get('Accept-Language');
  if (!acceptLanguage && process.env.NODE_ENV === 'production') {
    console.warn(`🛑 Suspicious traffic (missing headers): from IP: ${req.ip || 'unknown'}`);
    return res.status(403).json({ 
      message: 'Access denied: Suspicious request headers detected.' 
    });
  }

  next();
};

module.exports = {
  submissionLimiter,
  voteLimiter,
  botCheck
};
