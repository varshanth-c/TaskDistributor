const Agent = require('../models/Agent');

const createAgent = async (req, res) => {
  const { name, email, mobile, password } = req.body;

  // --- STRONG VALIDATION ---
  if (!name || !email || !mobile || !password) {
    return res.status(400).json({ message: 'Please fill in all fields' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return res.status(400).json({ message: 'Invalid email format' });

  const mobileRegex = /^[0-9]{10,15}$/;
  if (!mobileRegex.test(mobile)) return res.status(400).json({ message: 'Mobile number must be 10-15 digits' });

  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  // -------------------------

  try {
    const agentExists = await Agent.findOne({ email });
    if (agentExists) return res.status(400).json({ message: 'Agent already exists' });

    const agent = await Agent.create({
      name, email, mobile, password, createdBy: req.user._id,
    });

    res.status(201).json(agent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAgents = async (req, res) => {
  try {
    const agents = await Agent.find({ createdBy: req.user._id }).select('-password');
    res.json(agents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createAgent, getAgents };