const jwt = require("jsonwebtoken");
const { db } = require("../db");

const verifyToken = (req, res, next) => {
    const token = req.cookies && req.cookies.jwt;

    if (!token) {
        return res.status(401).json({
            message: "Authentication required: No token provided"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = {
            id: decoded.id,
            role: decoded.role
        };

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

const verifyRole = (...roles) => {
    return (req, res, next) => {
        verifyToken(req, res, () => {
            if (!roles.includes(req.user.role)) {
                return res.status(403).json({
                    message: "Access denied"
                });
            }

            next();
        });
    };
};

const verifyAdmin = verifyRole("admin");
const verifyHost = verifyRole("host", "admin");
const verifyKitchen = verifyRole("kitchen", "admin");

const verifyGuestSession = async (req, res, next) => {
    const token = req.cookies && req.cookies.guestSession;

    if (!token) {
        return res.status(401).json({
            message: "Please enter your table number and password"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.type !== "guest") {
            return res.status(401).json({
                message: "Invalid table session"
            });
        }

        const [sessions] = await db.query(
            "SELECT ID, TABLE_NUMBER FROM TABLE_SESSIONS WHERE ID = ? AND IS_ACTIVE = TRUE",
            [decoded.sessionId]
        );

        if (sessions.length === 0) {
            res.clearCookie("guestSession", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax"
            });

            return res.status(401).json({
                message: "This table session has ended"
            });
        }

        req.guestSession = sessions[0];
        next();

    } catch (error) {
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Invalid or expired table session"
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    verifyToken,
    verifyRole,
    verifyAdmin,
    verifyHost,
    verifyKitchen,
    verifyGuestSession
};
