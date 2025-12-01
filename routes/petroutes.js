const express = require('express');
const router = express.Router();
const multer = require('multer');
const Pet = require('../models/Pet'); 
const { protect } = require('../middleware/auth'); 
const path = require('path'); 

// --- Configuration for File Uploads (Multer) ---
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); 
    },
    filename: function (req, file, cb) {
        cb(null, req.body.name + '-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// --- 1. CREATE PET (Protected Route) ---
router.post(
    '/create', 
    protect, 
    upload.fields([
        { name: 'photo', maxCount: 1 }, 
        { name: 'certificate', maxCount: 1 }
    ]), 
    async (req, res) => {
    try {
        if (!req.files || !req.files.photo) {
            return res.status(400).json({ message: 'Primary photo is required.' });
        }

        const { name, breed, age, description, animalType, color, gender, vaccinationStatus, listingType } = req.body;

        const pet = new Pet({
            name,
            breed,
            age,
            description,
            animalType,
            color,
            gender,
            listingType, // New field added
            owner: req.user._id, 
            photos: [req.files.photo[0].path], 
            vaccinationCertificate: req.files.certificate ? req.files.certificate[0].path : undefined 
        });

        await pet.save();

        res.status(201).json({ 
            message: 'Pet submitted successfully! Pending admin review.', 
            pet: pet 
        });

    } catch (error) {
        console.error('Pet Creation Error:', error);
        res.status(500).json({ message: 'Server error during pet submission.' });
    }
});

// --- 2. GET ALL APPROVED PETS (Public Route with Filtering) ---
router.get('/', async (req, res) => {
    try {
        const filter = { status: 'approved' };
        
        // --- Filtering Logic ---
        if (req.query.animalType && req.query.animalType !== 'all') {
            filter.animalType = req.query.animalType;
        }
        if (req.query.color && req.query.color !== 'all') {
            filter.color = req.query.color;
        }
        if (req.query.gender && req.query.gender !== 'all') {
            filter.gender = req.query.gender;
        }

        const pets = await Pet.find(filter).populate('owner', 'username');
        res.json(pets);
    } catch (error) {
        res.status(500).json({ message: 'Server error retrieving pets.' });
    }
});

module.exports = router;