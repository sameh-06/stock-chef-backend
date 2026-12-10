const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { db } = require("../db");

const guestCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 12 * 60 * 60 * 1000
};

const retrieveAllSessions = async (req, res) => {
    try {
        const [sessions] = await db.query(
            "SELECT ID, TABLE_NUMBER, STARTED_AT FROM TABLE_SESSIONS WHERE IS_ACTIVE = TRUE ORDER BY TABLE_NUMBER"
        );

        return res.status(200).json({
            status: "success",
            results: sessions.length,
            data: sessions
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const startTableSession = async (req, res) => {
    const tableNumber = Number((req.body || {}).tableNumber);

    if (!Number.isSafeInteger(tableNumber) || tableNumber <= 0) {
        return res.status(400).json({
            message: "Please provide a valid table number"
        });
    }

    try {
        const [activeSessions] = await db.query(
            "SELECT ID FROM TABLE_SESSIONS WHERE TABLE_NUMBER = ? AND IS_ACTIVE = TRUE",
            [tableNumber]
        );

        if (activeSessions.length > 0) {
            return res.status(409).json({
                message: "This table already has an active session"
            });
        }

        const password = crypto.randomBytes(4).toString("hex").toUpperCase();
        const passwordHash = await bcrypt.hash(password, 12);
        const [result] = await db.query(
            "INSERT INTO TABLE_SESSIONS (TABLE_NUMBER, PASSWORD_HASH) VALUES (?, ?)",
            [tableNumber, passwordHash]
        );

        return res.status(201).json({
            message: "Table session started successfully",
            data: {
                id: result.insertId,
                tableNumber,
                password
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const verifyTableSession = async (req, res) => {
    const tableNumber = Number((req.body || {}).tableNumber);
    const password = (req.body || {}).password;

    if (!Number.isSafeInteger(tableNumber) || tableNumber <= 0 || !password) {
        return res.status(400).json({
            message: "Please provide a table number and password"
        });
    }

    try {
        const [sessions] = await db.query(
            "SELECT ID, TABLE_NUMBER, PASSWORD_HASH FROM TABLE_SESSIONS WHERE TABLE_NUMBER = ? AND IS_ACTIVE = TRUE ORDER BY ID DESC LIMIT 1",
            [tableNumber]
        );

        if (sessions.length === 0) {
            return res.status(401).json({
                message: "Invalid table number or password"
            });
        }

        const session = sessions[0];
        const isMatch = await bcrypt.compare(password, session.PASSWORD_HASH);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid table number or password"
            });
        }

        const token = jwt.sign(
            {
                type: "guest",
                sessionId: session.ID
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "12h"
            }
        );

        res.cookie("guestSession", token, guestCookieOptions);

        return res.status(200).json({
            message: "Table session verified successfully",
            tableNumber: session.TABLE_NUMBER
        });

    } catch (error) {
        return res.status(500).json({
            message: "Session verification error"
        });
    }
};

const endTableSession = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid session ID"
        });
    }

    try {
        const [result] = await db.query(
            "UPDATE TABLE_SESSIONS SET IS_ACTIVE = FALSE, ENDED_AT = CURRENT_TIMESTAMP WHERE ID = ? AND IS_ACTIVE = TRUE",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Active table session not found"
            });
        }

        return res.status(200).json({
            message: "Table session ended successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const retrieveAllMenuItems = async (req, res) => {
    try {
        const [menuItems] = await db.query(
            "SELECT ID, NAME, DESCRIPTION, PRICE, CATEGORY, IS_AVAILABLE FROM MENU_ITEMS WHERE IS_AVAILABLE = TRUE ORDER BY CATEGORY, NAME"
        );

        return res.status(200).json({
            status: "success",
            results: menuItems.length,
            data: menuItems
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const retrieveKitchenMenuItems = async (req, res) => {
    try {
        const [menuItems] = await db.query(
            "SELECT ID, NAME, DESCRIPTION, PRICE, CATEGORY, IS_AVAILABLE FROM MENU_ITEMS ORDER BY CATEGORY, NAME"
        );

        return res.status(200).json({
            status: "success",
            results: menuItems.length,
            data: menuItems
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};
const createMenuItem = async (req, res) => {
    const { name, description, price, category } = req.body || {};
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanCategory = typeof category === "string" ? category.trim() : "";

    if (!cleanName || !cleanCategory || !Number.isFinite(Number(price)) || Number(price) <= 0) {
        return res.status(400).json({
            message: "Please provide a name, category and valid price"
        });
    }

    try {
        const [result] = await db.query(
            "INSERT INTO MENU_ITEMS (NAME, DESCRIPTION, PRICE, CATEGORY) VALUES (?, ?, ?, ?)",
            [cleanName, description ? String(description).trim() : null, Number(price), cleanCategory]
        );

        return res.status(201).json({
            message: "Menu item created successfully",
            data: {
                id: result.insertId,
                name: cleanName,
                description: description || "",
                price: Number(price),
                category: cleanCategory,
                isAvailable: true
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const updateMenuItem = async (req, res) => {
    const id = Number(req.params.id);
    const { name, description, price, category } = req.body || {};

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    if (!name || !category || !Number.isFinite(Number(price)) || Number(price) <= 0) {
        return res.status(400).json({
            message: "Please provide a name, category and valid price"
        });
    }

    try {
        const [result] = await db.query(
            "UPDATE MENU_ITEMS SET NAME = ?, DESCRIPTION = ?, PRICE = ?, CATEGORY = ? WHERE ID = ?",
            [String(name).trim(), description ? String(description).trim() : null, Number(price), String(category).trim(), id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            message: "Menu item updated successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const updateMenuAvailability = async (req, res) => {
    const id = Number(req.params.id);
    const isAvailable = (req.body || {}).isAvailable;

    if (!Number.isSafeInteger(id) || id <= 0 || typeof isAvailable !== "boolean") {
        return res.status(400).json({
            message: "Please provide a valid menu item ID and availability"
        });
    }

    try {
        const [result] = await db.query(
            "UPDATE MENU_ITEMS SET IS_AVAILABLE = ? WHERE ID = ?",
            [isAvailable, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            message: "Menu availability updated successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const deleteMenuItem = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    try {
        const [result] = await db.query(
            "DELETE FROM MENU_ITEMS WHERE ID = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            message: "Menu item deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Menu item cannot be deleted while it is part of an order"
        });
    }
};

const createOrder = async (req, res) => {
    const items = (req.body || {}).items;

    if (!Array.isArray(items) || items.length === 0 || items.length > 25) {
        return res.status(400).json({
            message: "Please select at least one menu item"
        });
    }

    const itemIds = [];
    const quantities = [];

    for (const item of items) {
        const menuItemId = Number(item.menuItemId);
        const quantity = Number(item.quantity);

        if (!Number.isSafeInteger(menuItemId) || menuItemId <= 0 ||
            !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 20) {
            return res.status(400).json({
                message: "Each order item needs a valid menu item and quantity"
            });
        }

        if (itemIds.includes(menuItemId)) {
            return res.status(400).json({
                message: "Please include each menu item only once"
            });
        }

        itemIds.push(menuItemId);
        quantities.push({
            menuItemId,
            quantity,
            specialRequest: typeof item.specialRequest === "string"
                ? item.specialRequest.trim().slice(0, 500)
                : ""
        });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [sessions] = await connection.query(
            "SELECT ID FROM TABLE_SESSIONS WHERE ID = ? AND IS_ACTIVE = TRUE",
            [req.guestSession.ID]
        );

        if (sessions.length === 0) {
            await connection.rollback();
            return res.status(401).json({
                message: "This table session has ended"
            });
        }

        const placeholders = itemIds.map(() => "?").join(", ");
        const [menuItems] = await connection.query(
            `SELECT ID, NAME, PRICE FROM MENU_ITEMS WHERE IS_AVAILABLE = TRUE AND ID IN (${placeholders})`,
            itemIds
        );

        if (menuItems.length !== itemIds.length) {
            await connection.rollback();
            return res.status(400).json({
                message: "One or more selected menu items are unavailable"
            });
        }

        const [orderResult] = await connection.query(
            "INSERT INTO ORDERS (SESSION_ID) VALUES (?)",
            [req.guestSession.ID]
        );

        for (const item of quantities) {
            const menuItem = menuItems.find((entry) => entry.ID === item.menuItemId);
            await connection.query(
                "INSERT INTO ORDER_ITEMS (ORDER_ID, MENU_ITEM_ID, QUANTITY, PRICE, SPECIAL_REQUEST) VALUES (?, ?, ?, ?, ?)",
                [orderResult.insertId, item.menuItemId, item.quantity, menuItem.PRICE, item.specialRequest || null]
            );
        }

        await connection.commit();

        return res.status(201).json({
            message: "Order placed successfully",
            data: {
                id: orderResult.insertId,
                status: "pending"
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        return res.status(500).json({
            message: "Order error"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

const retrieveOrderById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid order ID"
        });
    }

    try {
        const [orders] = await db.query(
            "SELECT ID, STATUS, CREATED_AT FROM ORDERS WHERE ID = ? AND SESSION_ID = ?",
            [id, req.guestSession.ID]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const [items] = await db.query(
            "SELECT MENU_ITEMS.NAME, ORDER_ITEMS.QUANTITY, ORDER_ITEMS.PRICE, ORDER_ITEMS.SPECIAL_REQUEST FROM ORDER_ITEMS INNER JOIN MENU_ITEMS ON ORDER_ITEMS.MENU_ITEM_ID = MENU_ITEMS.ID WHERE ORDER_ITEMS.ORDER_ID = ?",
            [id]
        );

        return res.status(200).json({
            data: {
                ...orders[0],
                items
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const retrieveAllOrders = async (req, res) => {
    try {
        const [orders] = await db.query(
            "SELECT ORDERS.ID, ORDERS.STATUS, ORDERS.CREATED_AT, TABLE_SESSIONS.TABLE_NUMBER FROM ORDERS INNER JOIN TABLE_SESSIONS ON ORDERS.SESSION_ID = TABLE_SESSIONS.ID WHERE ORDERS.STATUS NOT IN ('served', 'cancelled') ORDER BY ORDERS.CREATED_AT"
        );

        if (orders.length === 0) {
            return res.status(200).json({
                status: "success",
                results: 0,
                data: []
            });
        }

        const orderIds = orders.map((order) => order.ID);
        const placeholders = orderIds.map(() => "?").join(", ");
        const [items] = await db.query(
            `SELECT ORDER_ITEMS.ORDER_ID, MENU_ITEMS.NAME, ORDER_ITEMS.QUANTITY, ORDER_ITEMS.SPECIAL_REQUEST FROM ORDER_ITEMS INNER JOIN MENU_ITEMS ON ORDER_ITEMS.MENU_ITEM_ID = MENU_ITEMS.ID WHERE ORDER_ITEMS.ORDER_ID IN (${placeholders})`,
            orderIds
        );

        const result = orders.map((order) => ({
            ...order,
            items: items.filter((item) => item.ORDER_ID === order.ID)
        }));

        return res.status(200).json({
            status: "success",
            results: result.length,
            data: result
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const updateOrderStatus = async (req, res) => {
    const id = Number(req.params.id);
    const status = (req.body || {}).status;
    const allowedStatuses = ["pending", "preparing", "ready", "served", "cancelled"];

    if (!Number.isSafeInteger(id) || id <= 0 || !allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: "Please provide a valid order ID and status"
        });
    }

    try {
        const [orders] = await db.query(
            "SELECT STATUS FROM ORDERS WHERE ID = ?",
            [id]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const transitions = {
            pending: ["preparing", "cancelled"],
            preparing: ["ready", "cancelled"],
            ready: ["served"],
            served: [],
            cancelled: []
        };

        if (!transitions[orders[0].STATUS].includes(status)) {
            return res.status(400).json({
                message: "This order status cannot be changed"
            });
        }

        await db.query(
            "UPDATE ORDERS SET STATUS = ? WHERE ID = ?",
            [status, id]
        );

        return res.status(200).json({
            message: "Order status updated successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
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
};
