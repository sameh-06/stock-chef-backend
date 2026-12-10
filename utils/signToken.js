const jwt = require("jsonwebtoken");

const signToken = (userId, role) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is required to sign staff tokens");
    }

    return jwt.sign(
        { id: userId, role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
    );
};

module.exports = signToken;
