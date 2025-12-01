const mongoose = require('mongoose');

const petSchema = new mongoose.Schema({
  name: { type: String, required: true },
  breed: { type: String, required: true },
  age: { type: Number, required: true },
  description: { type: String, required: true },
  listingType: { type: String, enum: ['adoption', 'hosting'], required: true }, // Added from latest fix
  animalType: { type: String, enum: ['dog', 'cat', 'other'], required: true },
  color: { type: String, required: true },
  gender: { type: String, enum: ['male', 'female'], required: true },
  photos: { type: [String], default: [] },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Pet', petSchema);