const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User'); 

// --- 1. REGISTER A NEW USER (Simplified, no OTP) ---
router.post('/register', async (req, res) => {
  const { username, email, phone, password, ownsPet, experience, purpose } = req.body; 
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'User with this email already exists' });
    user = await User.findOne({ phone });
    if (user) return res.status(400).json({ message: 'User with this phone number already exists' });

    // Create user without OTP fields
    user = new User({ username, email, phone, password, ownsPet, experience, purpose });
    await user.save();
    
    res.status(201).json({ message: 'Registration successful! Please log in (pending admin approval).' });

  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// --- 2. LOGIN A USER ---
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
    
    // Check if user is Approved (Final Gate)
    if (!user.isApproved) {
      return res.status(401).json({ message: 'Your account is pending admin approval.' });
    }
    
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;