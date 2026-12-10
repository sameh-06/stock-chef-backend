const { db } = require("../db");
const bcrypt = require("bcrypt");
const {
    sanitizeInput,
    validateEmail,
    validatePassword
} = require("../utils/validators");

const retrieveAllUsers = async (req, res) => {
    try {
        const [users] = await db.query(
            "SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS ORDER BY ID"
        );

        return res.status(200).json({
            status: "success",
            results: users.length,
            data: users
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const createUser = async (req, res) => {
    const { username, email, password, role } = req.body || {};
    const cleanUsername = sanitizeInput(username);
    const cleanEmail = sanitizeInput(email);

    if (!cleanUsername || !cleanEmail || !password || !role) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    if (!["host", "kitchen"].includes(role)) {
        return res.status(400).json({
            message: "Role must be host or kitchen"
        });
    }

    const emailError = validateEmail(cleanEmail);
    const passwordError = validatePassword(password);

    if (emailError || passwordError) {
        return res.status(400).json({
            message: emailError || passwordError
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 12);
        const [result] = await db.query(
            "INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE) VALUES (?, ?, ?, ?)",
            [cleanUsername, cleanEmail, hashedPassword, role]
        );
        const [users] = await db.query(
            "SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID = ?",
            [result.insertId]
        );

        return res.status(201).json({
            message: "Staff account created successfully",
            data: users[0]
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

const retrieveUserById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    try {
        const [users] = await db.query(
            "SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID = ?",
            [id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            status: "success",
            data: users[0]
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const updateUserById = async (req, res) => {
    const id = Number(req.params.id);
    const { username, email, password, role } = req.body || {};

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    if (!username && !email && !password && !role) {
        return res.status(400).json({
            message: "Please provide at least one field to update."
        });
    }

    if (role && !["host", "kitchen"].includes(role)) {
        return res.status(400).json({
            message: "Role must be host or kitchen"
        });
    }

    const cleanEmail = email ? sanitizeInput(email) : null;
    const emailError = cleanEmail ? validateEmail(cleanEmail) : null;
    const passwordError = password ? validatePassword(password) : null;

    if (emailError || passwordError) {
        return res.status(400).json({
            message: emailError || passwordError
        });
    }

    try {
        const [users] = await db.query(
            "SELECT ID FROM USERS WHERE ID = ?",
            [id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const fields = [];
        const values = [];

        if (username) {
            fields.push("USERNAME = ?");
            values.push(sanitizeInput(username));
        }

        if (cleanEmail) {
            fields.push("EMAIL = ?");
            values.push(cleanEmail);
        }

        if (password) {
            fields.push("PASSWORD = ?");
            values.push(await bcrypt.hash(password, 12));
        }

        if (role) {
            fields.push("ROLE = ?");
            values.push(role);
        }

        values.push(id);
        await db.query(
            `UPDATE USERS SET ${fields.join(", ")} WHERE ID = ?`,
            values
        );

        const [updatedUsers] = await db.query(
            "SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID = ?",
            [id]
        );

        return res.status(200).json({
            message: "User updated successfully",
            data: updatedUsers[0]
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

const deleteUserById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    if (id === req.user.id) {
        return res.status(400).json({
            message: "You cannot delete your own account"
        });
    }

    try {
        const [result] = await db.query(
            "DELETE FROM USERS WHERE ID = ? AND ROLE <> 'admin'",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Staff account not found"
            });
        }

        return res.status(200).json({
            message: "Staff account deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveAllUsers,
    createUser,
    retrieveUserById,
    updateUserById,
    deleteUserById
};
