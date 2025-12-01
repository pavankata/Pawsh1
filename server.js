const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./db'); 
const path = require('path'); // Required for serving files

// Load environment variables from .env file
dotenv.config();

// Connect to our MongoDB Atlas database
connectDB(); 

const app = express();

// --- Middlewares ---

// 1. CORS: Allows requests from your frontend (Live Server)
app.use(cors()); 

// 2. Body Parser: Allows the server to read incoming JSON data from requests
app.use(express.json());

// 3. Static File Serving: Allows the browser to see images saved in the 'uploads' folder
// NOTE: Multer saves files here, and the frontend needs to view them.
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); 

// --- API ROUTES ---

// 1. User Routes (Login, Signup - simplified)
app.use('/api/users', require('./routes/userRoutes')); 

// 2. Admin Routes (Approval, Payouts)
app.use('/api/admin', require('./routes/adminRoutes')); 

// 3. Pet Routes (Submission, Listing, Filtering)
app.use('/api/pets', require('./routes/petRoutes')); 


// --- Start The Server ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Backend server started on http://localhost:${PORT}`);
});