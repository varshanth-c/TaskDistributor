const express = require('express');
const router = express.Router();
const { getLeads, clearLeads, redistributeLeads } = require('../controllers/leadController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getLeads)        
  .delete(protect, clearLeads)   
  .put(protect, redistributeLeads); 

module.exports = router;