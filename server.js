const express = require('express');
const bcrypt = require('bcrypt');
const sqlite3 = require('sqlite3').verbose();
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const db = new sqlite3.Database('./studenthub.db');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: process.env.SESSION_SECRET || 'studenthub-secret-change-this',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: false
    }
}));

app.use(express.static(path.join(__dirname, 'public')));
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS users
        (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    `);
    db.run(`
        CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        course TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id)
        )
    `);
});
app.post('/register', async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({
            message: 'All fields are required'
        });
    }
    if (password.length < 8) {
        return res.status(400).json({
            message: 'Password must be at least 8 characters'
        });
    }
    try {
        const hashedPassword = await bcrypt.hash(password, 12);
        db.run(
            'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
            [name, email.toLowerCase(), hashedPassword],
            function (err) {
                if (err) {
                    if (err.code === 'SQLITE_CONSTRAINT') {
                        return res.status(409).json({
                            message: 'Email already registered'
                        });
                    }
                    return res.status(500).json({
                        message: 'Registration failed'
                    });
                }
                res.status(201).json({
                    message: 'Registration successful'
                });
            }
        );
    } catch (error) {
        res.status(500). json({
            message: 'Server error'
        });
    }
});
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    console.log('Email:', !!email,'Password:', !!password);
    if (!email || !password) {
        return res.status(400).json({
            message: 'Email and password are required'
        });
    }
    db.get(
        'SELECT id, name, password FROM users WHERE email = ?',
        [email.toLowerCase()],
        async (err, user) => {
            if (err) {
                return res.status(500).json({
                    message: 'Server error'  
                });
            }
            if (!user) {
                return res.status(401).json({
                    message: 'Invalid email or password'
                });
            }
            try {
                const validPassword = await bcrypt.compare(
                    password,
                    user.password
                );
                if (!validPassword) {
                    return res.status(400).json({
                        message: 'Invalid email or password'
                    });
                }
                req.session.userId = user.id;
                req.session.userName = user.name;
                res.json({
                    message: 'Login successful'
                });
            } catch (error) {
                res.status(500).json({
                    message: 'Login failed'
                });
            }
        }
    );
});
app.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: 'Logout failed'
            });
        }
        res.clearCookie('connect.sid');
        res.json({
            message: 'Logout successful'
        });
    });
});
function requireLogin(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({
            message: 'Please login first'
        });
    }
    next();
}
app.get('/students', requireLogin, (req, res) => {
    db.all(
        'SELECT * FROM students WHERE user_id = ?',
        [req.session.userId],
        (err, students) => {
            if (err) {
                return res.status(500).json({
                    message: 'Failed to get students'
                });
            }
            res.json(students);
        }
    );
});
app.post('/students', requireLogin, (req, res) => {
    const { name, email, course } = req.body;
    if (!name || !email || !course) {
        return res.status(400).json({
            message: 'All fields are required'
        });
    }
    db.run(
        'INSERT INTO students (user_id, name, email, course) VALUES (?, ?, ?, ?)',
        [req.session.userId, name, email, course],
        function (err) {
            if (err) {
                return res.status(500).json({
                    message: 'Failed to add student'
                });
            }
            res.status(201).json({
                message: 'Student added successfully',
                id: this.lastID
            });
        }
    );     
});
app.put('/students/:id', requireLogin, (req, res) => {
    const { name, email, course } = req.body;
    const studentId = req.params.id;
    if (!name || !email || !course) {
        return res.status(400).json({
            message: 'All fields are required'
        });
    }
    db.run(
        'UPDATE students SET name = ?, email = ?, course = ? WHERE id = ? AND user_id = ?',
        [name, email, course, studentId, req.session.userId],
        function (err) {
            if (err) {
                return res.status(500).json({
                    message: 'Update failed'
                });
            }
            if (this.changes == 0) {
                return res.status(404).json({
                    message: ' Student not found'
                });
            }
            res.json({
                message: 'Student updated successfully'
            });
        }
    );
});
app.delete('/students/:id', requireLogin, (req, res) => {
    const studentId = req.params.id;
    db.run(
        'DELETE FROM students WHERE id = ? AND user_id = ?',
        [studentId, req.session.userId],
        function (err) {
            if (err) {
                return res.status(500).json({
                    message: 'DELETE failed'
                });
            }
            if (this.changes === 0) {
                return res.status(404).json({
                    message: 'Student not found'
                });
            }
            res.json({
                message: 'Student deleted successfully'
            });
        }
    );
});
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.listen(PORT, () => {
    console.log(`StudentHub running on port ${PORT}`);
});