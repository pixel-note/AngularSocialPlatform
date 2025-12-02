const multer = require('multer');
const path = require('path');

// Store uploads in memory for simplicity (alternative: disk storage)
const storage = multer.memoryStorage();

// Filter: only allow image files
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});
