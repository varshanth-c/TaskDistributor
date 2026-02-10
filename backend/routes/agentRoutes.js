const express = require('express');
const router = express.Router();
const { createAgent, getAgents } = require('../controllers/agentController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getAgents)
  .post(protect, createAgent);

module.exports = router;