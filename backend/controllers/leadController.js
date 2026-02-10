const Lead = require('../models/Lead');
const Agent = require('../models/Agent');

// @desc Get all leads for logged-in admin
const getLeads = async (req, res) => {
  try {
    const agents = await Agent.find({ createdBy: req.user._id });
    const agentIds = agents.map(a => a._id);
    const leads = await Lead.find({ assignedTo: { $in: agentIds } })
                            .populate('assignedTo', 'name email');
    res.json(leads);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Clear all leads (Reset)
const clearLeads = async (req, res) => {
  try {
    const agents = await Agent.find({ createdBy: req.user._id });
    const agentIds = agents.map(a => a._id);
    await Lead.deleteMany({ assignedTo: { $in: agentIds } });
    res.json({ message: 'All leads cleared.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Redistribute existing leads among current agents
const redistributeLeads = async (req, res) => {
  try {
    const agents = await Agent.find({ createdBy: req.user._id });
    if (agents.length === 0) return res.status(400).json({ message: 'No agents found.' });

    const agentIds = agents.map(a => a._id);
    const leads = await Lead.find({ assignedTo: { $in: agentIds } });

    if (leads.length === 0) return res.status(400).json({ message: 'No leads found to redistribute.' });

    const updates = leads.map((lead, index) => {
      const agentIndex = index % agents.length;
      return {
        updateOne: {
          filter: { _id: lead._id },
          update: { assignedTo: agents[agentIndex]._id }
        }
      };
    });

    await Lead.bulkWrite(updates);
    res.json({ message: `Redistributed ${leads.length} tasks.` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getLeads, clearLeads, redistributeLeads };