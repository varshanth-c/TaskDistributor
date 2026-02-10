const mongoose = require('mongoose');

const leadSchema = mongoose.Schema({
  firstName: { type: String, required: true },
  phone: { type: String, required: true },
  notes: { type: String },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent',
    required: true, 
  },
}, { timestamps: true });

module.exports = mongoose.model('Lead', leadSchema);