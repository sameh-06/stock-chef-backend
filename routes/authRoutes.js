const express = require("express");
const {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser
} = require("../controllers/authController");
const { verifyToken } = require("../middlewares/authMiddlewares");

const authRouter = express.Router();

authRouter.post("/register", registerUser);
authRouter.post("/login", loginUser);
authRouter.get("/me", verifyToken, getCurrentUser);
authRouter.post("/logout", logoutUser);

module.exports = authRouter;
