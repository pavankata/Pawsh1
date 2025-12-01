const mongoose = require('mongoose');

// This file is for the pet hosting & payout feature
const bookingSchema = new mongoose.Schema({
  pet: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet',
    required: true
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // The user who is hosting
    required: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // The user who owns the pet
    required: true
  },
  totalAmount: {
    type: Number,
    required: true // The amount the host will be paid
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'completed', 'paid'],
    default: 'pending'
  },
  payoutLinkUrl: {
    type: String // For the Razorpay link
  }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);