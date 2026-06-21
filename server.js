// server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Data file paths
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const TRANSFERS_FILE = path.join(DATA_DIR, 'transfers.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR);
}

// Initialize users file if it doesn't exist
if (!fs.existsSync(USERS_FILE)) {
    const defaultUsers = [
        {
            id: 1,
            username: 'admin',
            password: 'admin123',
            email: 'admin@droply.com',
            tier: 'free',
            createdAt: new Date().toISOString()
        }
    ];
    fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
}

// Initialize transfers file if it doesn't exist
if (!fs.existsSync(TRANSFERS_FILE)) {
    fs.writeFileSync(TRANSFERS_FILE, JSON.stringify([], null, 2));
}

// ============================================
// Helper Functions
// ============================================

function readUsers() {
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data);
}

function writeUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function readTransfers() {
    const data = fs.readFileSync(TRANSFERS_FILE, 'utf8');
    return JSON.parse(data);
}

function writeTransfers(transfers) {
    fs.writeFileSync(TRANSFERS_FILE, JSON.stringify(transfers, null, 2));
}

// ============================================
// Routes
// ============================================

// Test route
app.get('/', (req, res) => {
    res.json({ message: '🚀 Droply Backend Running!' });
});

// GET all users
app.get('/api/users', (req, res) => {
    const users = readUsers();
    const safeUsers = users.map(({ password, ...rest }) => rest);
    res.json(safeUsers);
});

// GET user by ID
app.get('/api/users/:id', (req, res) => {
    const users = readUsers();
    const user = users.find(u => u.id === parseInt(req.params.id));
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    const { password, ...safeUser } = user;
    res.json(safeUser);
});

// POST login
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    const users = readUsers();
    const user = users.find(u => u.username === username && u.password === password);
    
    if (!user) {
        return res.status(401).json({ error: 'Invalid username or password' });
    }
    
    const { password: _, ...safeUser } = user;
    res.json({ success: true, user: safeUser });
});

// POST signup
app.post('/api/auth/signup', (req, res) => {
    const { username, password, email } = req.body;
    const users = readUsers();
    
    if (users.find(u => u.username === username)) {
        return res.status(400).json({ error: 'Username already exists' });
    }
    
    const newUser = {
        id: users.length + 1,
        username,
        password,
        email,
        tier: 'free',
        createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    writeUsers(users);
    
    const { password: _, ...safeUser } = newUser;
    res.json({ success: true, user: safeUser });
});

// GET transfers
app.get('/api/transfers', (req, res) => {
    const transfers = readTransfers();
    res.json(transfers);
});

// POST transfer
app.post('/api/transfers', (req, res) => {
    const transfers = readTransfers();
    const newTransfer = {
        id: transfers.length + 1,
        ...req.body,
        timestamp: new Date().toISOString()
    };
    transfers.push(newTransfer);
    writeTransfers(transfers);
    res.json({ success: true, transfer: newTransfer });
});

// GET stats
app.get('/api/stats', (req, res) => {
    const users = readUsers();
    const transfers = readTransfers();
    const subscribers = users.filter(u => u.tier !== 'free').length;
    const totalSize = transfers.reduce((sum, t) => sum + (t.size || 0), 0);
    
    res.json({
        totalUsers: users.length,
        subscribers: subscribers,
        totalTransfers: transfers.length,
        totalSize: totalSize
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Droply Backend running on http://localhost:${PORT}`);
    console.log(`📊 API endpoints:`);
    console.log(`   GET  /api/users`);
    console.log(`   GET  /api/stats`);
    console.log(`   POST /api/auth/login`);
    console.log(`   POST /api/auth/signup`);
    console.log(`   GET  /api/transfers`);
    console.log(`   POST /api/transfers`);
});