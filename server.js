// Import necessary modules
const express = require('express');
const path = require('path');
const fs = require('fs');
const session = require('express-session');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// --- Middleware Setup ---

// To parse JSON bodies and URL-encoded bodies from HTML forms
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (images, logos) from the 'static' directory
app.use('/static', express.static(path.join(__dirname, 'static')));

// Session middleware to keep track of logged-in users
app.use(session({
    secret: 'a_very_secure_and_random_string_here',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // Set to true if you are using HTTPS
}));

// --- "Database" Functions ---
// For simplicity, we'll use a JSON file as a user database.

const usersDbPath = path.join(__dirname, 'users.json');

// Function to read users from the JSON file
function getUsers() {
    // If the file doesn't exist, create it with an empty object
    if (!fs.existsSync(usersDbPath)) {
        fs.writeFileSync(usersDbPath, JSON.stringify({}));
        return {};
    }
    const data = fs.readFileSync(usersDbPath);
    return JSON.parse(data);
}

// Function to save users to the JSON file
function saveUsers(users) {
    // In a real application, you should hash passwords before saving!
    fs.writeFileSync(usersDbPath, JSON.stringify(users, null, 2));
}


// --- Route Definitions ---

// Middleware to protect routes that require a user to be logged in
function requireLogin(req, res, next) {
    if (req.session.email) {
        next(); // User is logged in, continue to the requested page
    } else {
        res.redirect('/auth'); // User is not logged in, redirect to the authorization page
    }
}

// Route for the main application page
app.get('/', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'templates', 'mainapp.html'));
});

// Route for the authorization page (login/signup)
app.get('/auth', (req, res) => {
    // If user is already logged in, redirect them to the main app
    if (req.session.email) {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, 'templates', 'auth.html'));
});

// Route to handle new user registration
app.post('/register', (req, res) => {
    const { email, password } = req.body;
    const users = getUsers();

    if (!email || !password) {
         return res.status(400).send('Email and password are required. <a href="/auth">Go back</a>');
    }

    if (users[email]) {
        // Simple error handling for an existing user
        return res.status(400).send('Email already registered. <a href="/auth">Go back to login</a>');
    }

    users[email] = password; // Note: Passwords should be hashed in a real app
    saveUsers(users);

    // Simple success message with a link to login
    res.send('Registration successful! Please <a href="/auth">login</a>.');
});

// Route to handle user login
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const users = getUsers();

    // Check if the user exists and the password is correct
    if (users[email] && users[email] === password) {
        req.session.email = email; // Create a session for the user
        res.redirect('/');
    } else {
        // Simple error handling for failed login
        res.status(401).send('Invalid email or password. <a href="/auth">Try again</a>');
    }
});

// Route to handle user logout
app.get('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            // If there's an error, redirect to the home page
            return res.redirect('/');
        }
        res.clearCookie('connect.sid'); // Clear the session cookie
        res.redirect('/auth');
    });
});

app.post('/generate-diet-plan', (req, res) => {
    const {
        patientName,
        age,
        gender,
        prakriti,
        healthGoals,
        activityLevel,
        dietRestrictions,
        symptoms
    } = req.body;

    // Simple validation
    if (!patientName || !age || !gender || !prakriti || !healthGoals || !activityLevel) {
        return res.status(400).json({
            error: 'Missing required fields. Please fill out the form completely.'
        });
    }

    // Dummy diet plan generation logic
    const dietPlan = `
        <h3 class="text-xl font-bold text-teal-200 mb-4">Diet Plan for ${patientName}</h3>
        <p><strong class="text-green-400">Prakriti:</strong > ${prakriti}</p>
        <p><strong class="text-green-400">Health Goal:</strong> ${healthGoals}</p>
        <div class="mt-4">
            <h4 class="text-lg font-semibold text-teal-300">Breakfast (8 AM)</h4>
            <p>Oats porridge with almonds and cinnamon.</p>
            <h4 class="text-lg font-semibold text-teal-300 mt-2">Lunch (12 PM)</h4>
            <p>Brown rice with seasonal vegetables and dal.</p>
            <h4 class="text-lg font-semibold text-teal-300 mt-2">Dinner (7 PM)</h4>
            <p>Light vegetable soup with a slice of whole-grain bread.</p>
        </div>
    `;

    res.json({
        plan: dietPlan
    });
});


// --- Server Initialization ---

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});