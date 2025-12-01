
const mongoose = require('mongoose');
const lostAndFoundSchema = new mongoose.Schema({
  reportType: { type: String, enum: ['lost', 'found'], required: true },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: true },
  photo: { type: String, required: true },
  location: { type: String, required: true },
  contactPhone: { type: String, required: true },
  status: { type: String, enum: ['active', 'reunited'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('LostAndFound', lostAndFoundSchema);