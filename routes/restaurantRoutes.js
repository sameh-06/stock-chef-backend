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
} = require("../controllers/restaurantController");
const {
    verifyAdmin,
    verifyHost,
    verifyKitchen,
    verifyGuestSession
} = require("../middlewares/authMiddlewares");

const restaurantRouter = express.Router();

restaurantRouter.post("/session/verify", verifyTableSession);
restaurantRouter.get("/menu", verifyGuestSession, retrieveAllMenuItems);
restaurantRouter.post("/orders", verifyGuestSession, createOrder);
restaurantRouter.get("/orders/:id", verifyGuestSession, retrieveOrderById);

restaurantRouter.get("/sessions", verifyHost, retrieveAllSessions);
restaurantRouter.post("/sessions", verifyHost, startTableSession);
restaurantRouter.post("/sessions/:id/end", verifyHost, endTableSession);

restaurantRouter.get("/kitchen/orders", verifyKitchen, retrieveAllOrders);
restaurantRouter.put("/kitchen/orders/:id", verifyKitchen, updateOrderStatus);
restaurantRouter.get("/menu/manage", verifyKitchen, retrieveKitchenMenuItems);
restaurantRouter.post("/menu", verifyKitchen, createMenuItem);
restaurantRouter.put("/menu/:id", verifyKitchen, updateMenuItem);
restaurantRouter.put("/menu/:id/availability", verifyKitchen, updateMenuAvailability);
restaurantRouter.delete("/menu/:id", verifyAdmin, deleteMenuItem);

module.exports = restaurantRouter;
