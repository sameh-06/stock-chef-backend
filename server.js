const { app } = require("./index.js");
const {
    db,
    createUserTable,
    createMenuTable,
    createTableSessionsTable,
    createOrdersTable,
    createOrderItemsTable
} = require("./db.js");
const dotenv = require("dotenv");
dotenv.config();

async function startServer() {
    try {
        await db.query(createUserTable);
        console.log("Users table created or already exists.");

        await db.query(createMenuTable);
        console.log("Menu table created or already exists.");

        await db.query(createTableSessionsTable);
        console.log("Table sessions table created or already exists.");

        await db.query(createOrdersTable);
        console.log("Orders table created or already exists.");

        await db.query(createOrderItemsTable);
        console.log("Order items table created or already exists.");

        const host = process.env.SERVER_HOST || "127.0.0.1";
        const port = Number(process.env.PORT) || 5000;

        app.listen(port, host, () => {
            console.log("Server is running at http://" + host + ":" + port);
        });

    } catch (error) {
        console.error("Error initializing the database:", error);
        process.exitCode = 1;
        await db.end();
    }
}

startServer();
