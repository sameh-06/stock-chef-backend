const express = require("express");
const {
    retrieveAllSessions,
    startTableSession,
    verifyTableSession,
    endTableSession,
    retrieveAllMenuItems,
    retrieveKitchenMenuItems,
    createMenuItem,
    updateMenuItem,
    updateMenuAvailability,
    deleteMenuItem,
    createOrder,
    retrieveOrderById,
    retrieveAllOrders,
    updateOrderStatus
} = require("../controllers/tripController");
const {
    verifyAdmin,
    verifyHost,
    verifyKitchen,
    verifyGuestSession
} = require("../middlewares/authMiddlewares");

const tripRouter = express.Router();

tripRouter.post("/session/verify", verifyTableSession);
tripRouter.get("/menu", verifyGuestSession, retrieveAllMenuItems);
tripRouter.post("/orders", verifyGuestSession, createOrder);
tripRouter.get("/orders/:id", verifyGuestSession, retrieveOrderById);

tripRouter.get("/sessions", verifyHost, retrieveAllSessions);
tripRouter.post("/sessions", verifyHost, startTableSession);
tripRouter.post("/sessions/:id/end", verifyHost, endTableSession);

tripRouter.get("/kitchen/orders", verifyKitchen, retrieveAllOrders);
tripRouter.put("/kitchen/orders/:id", verifyKitchen, updateOrderStatus);
tripRouter.get("/menu/manage", verifyKitchen, retrieveKitchenMenuItems);
tripRouter.post("/menu", verifyKitchen, createMenuItem);
tripRouter.put("/menu/:id", verifyKitchen, updateMenuItem);
tripRouter.put("/menu/:id/availability", verifyKitchen, updateMenuAvailability);
tripRouter.delete("/menu/:id", verifyAdmin, deleteMenuItem);

module.exports = tripRouter;
