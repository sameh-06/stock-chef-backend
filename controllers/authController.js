const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { db } = require("../db");
const {
    sanitizeInput,
    validateRequired,
    validateEmail,
    validatePassword
} = require("../utils/validators");
const signToken = require("../utils/signToken");
const { findUserByEmail, findUserById } = require("../models/User");

const setStaffCookie = (res, token) => {
    res.cookie("jwt", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 1000
    });
};

const registerUser = async (req, res) => {
    const { username, email, password } = req.body || {};
    const cleanUsername = sanitizeInput(username);
    const cleanEmail = sanitizeInput(email);
    const cleanPassword = password;

    const requiredError = validateRequired(
        {
            username: cleanUsername,
            email: cleanEmail,
            password: cleanPassword
        },
        ["username", "email", "password"]
    );

    if (requiredError) {
        return res.status(400).json({
            message: requiredError
        });
    }

    const emailError = validateEmail(cleanEmail);

    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    const passwordError = validatePassword(cleanPassword);

    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    try {
        const [users] = await db.query("SELECT COUNT(*) AS TOTAL FROM USERS");

        if (users[0].TOTAL > 0) {
            return res.status(403).json({
                message: "Only an administrator can create staff accounts"
            });
        }

        const hashedPassword = await bcrypt.hash(cleanPassword, 12);
        const [result] = await db.query(
            "INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE) VALUES (?, ?, ?, ?)",
            [cleanUsername, cleanEmail, hashedPassword, "admin"]
        );

        const token = signToken(result.insertId, "admin");
        setStaffCookie(res, token);

        return res.status(201).json({
            message: "Administrator account created successfully"
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        return res.status(500).json({
            message: "Registration error"
        });
    }
};

const loginUser = async (req, res) => {
    const { email, password } = req.body || {};
    const cleanEmail = sanitizeInput(email);

    if (!cleanEmail || !password) {
        return res.status(400).json({
            message: "Please provide both email and password."
        });
    }

    try {
        const user = await findUserByEmail(cleanEmail);

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const isMatch = await bcrypt.compare(password, user.PASSWORD);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = signToken(user.ID, user.ROLE);
        setStaffCookie(res, token);

        return res.status(200).json({
            message: "User logged in successfully",
            user: {
                id: user.ID,
                username: user.USERNAME,
                email: user.EMAIL,
                role: user.ROLE
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Login error"
        });
    }
};

const getCurrentUser = async (req, res) => {
    try {
        const user = await findUserById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            user
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const logoutUser = (req, res) => {
    res.clearCookie("jwt", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    return res.status(200).json({
        message: "User logged out successfully"
    });
};

module.exports = {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser
};
