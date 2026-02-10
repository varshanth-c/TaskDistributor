const express = require('express');
const multer = require('multer');
const path = require('path');
const { uploadCSV } = require('../controllers/uploadController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const upload = multer({ 
  dest: 'uploads/', 
  fileFilter: (req, file, cb) => {
    // Regex allows .csv, .xlsx, .xls
    const filetypes = /csv|xlsx|xls/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only .csv, .xlsx, and .xls files are allowed!'));
    }
  }
});

router.post('/', protect, (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) return res.status(400).json({ message: err.message });
      next();
    });
  }, uploadCSV);

module.exports = router;