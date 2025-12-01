const express = require('express');
const router = express.Router();
const User = require('../models/User'); // Links to the User model
const Pet = require('../models/Pet');   // Links to the Pet model
const Booking = require('../models/Booking'); // Links to the Booking model (for Payouts)
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { protect, admin } = require('../middleware/auth'); // Links to the middleware
const Razorpay = require('razorpay'); // REQUIRED FOR PAYOUTS

// --- 1. ADMIN LOGIN ---
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
    if (user.role !== 'admin') return res.status(403).json({ message: 'User is not an admin' });
    
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// --- 2. GET PENDING USERS ---
router.get('/users/pending', protect, admin, async (req, res) => {
  try {
    // Find users who are NOT yet approved
    const users = await User.find({ isApproved: false });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- 3. APPROVE USER ---
router.put('/users/approve/:id', protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isApproved = true;
    await user.save();
    res.json({ message: 'User approved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- 4. GET PENDING PETS ---
router.get('/pets/pending', protect, admin, async (req, res) => {
  try {
    const pets = await Pet.find({ status: 'pending' }).populate('owner', 'username');
    res.json(pets);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- 5. APPROVE A PET ---
router.put('/pets/approve/:id', protect, admin, async (req, res) => {
  try {
    const pet = await Pet.findById(req.params.id);
    if (!pet) return res.status(404).json({ message: 'Pet not found' });
    pet.status = 'approved';
    await pet.save();
    res.json({ message: 'Pet approved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- 6. CREATE PAYOUT LINK (RAZORPAY INTEGRATION) ---
router.post('/payouts/create', protect, admin, async (req, res) => {
  const { bookingId } = req.body;

  try {
    // 1. Fetch Booking and Host Details
    const booking = await Booking.findById(bookingId).populate('host', 'username email phone');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    
    if (booking.payoutLinkUrl) {
        return res.status(400).json({ message: 'Payout link already generated for this booking.' });
    }

    // 2. Initialize Razorpay
    const razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID, 
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    // 3. Create the Payout Link (RazorpayX product)
    const payoutLink = await razorpayInstance.payoutLinks.create({
      account_number: process.env.RAZORPAYX_ACCOUNT_NUMBER, 
      contact: {
        name: booking.host.username,
        email: booking.host.email,
        contact: booking.host.phone || '9999999999' 
      },
      amount: booking.totalAmount * 100, // Amount must be in PAISA (multiply by 100)
      currency: 'INR',
      purpose: 'payout',
      description: `PAWSH Host Payout - Booking #${booking._id}`,
      send_sms: false, 
      send_email: false 
    });

    // 4. Save the link to the booking record
    booking.payoutLinkUrl = payoutLink.short_url;
    booking.status = 'paid'; // Mark as paid
    await booking.save();

    res.json({ 
        message: 'Payout link created successfully!', 
        link: payoutLink.short_url,
    });
  
  } catch (error) {
    console.error("Razorpay Payout Error:", error.message);
    res.status(500).json({ message: 'Server error creating payout link. Check Razorpay keys in .env.' });
  }
});

module.exports = router;