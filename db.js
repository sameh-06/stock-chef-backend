const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const createUserTable = `CREATE TABLE IF NOT EXISTS USERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERNAME VARCHAR(255) NOT NULL,
        EMAIL VARCHAR(255) UNIQUE NOT NULL,
        PASSWORD VARCHAR(255) NOT NULL,
        ROLE ENUM('admin', 'host', 'kitchen') NOT NULL,
        CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`;

const createMenuTable = `CREATE TABLE IF NOT EXISTS MENU_ITEMS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        NAME VARCHAR(150) NOT NULL,
        DESCRIPTION TEXT,
        PRICE DECIMAL(10,2) NOT NULL,
        CATEGORY VARCHAR(100) NOT NULL,
        IS_AVAILABLE BOOLEAN NOT NULL DEFAULT TRUE,
        CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`;

const createTableSessionsTable = `CREATE TABLE IF NOT EXISTS TABLE_SESSIONS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        TABLE_NUMBER INT NOT NULL,
        PASSWORD_HASH VARCHAR(255) NOT NULL,
        IS_ACTIVE BOOLEAN NOT NULL DEFAULT TRUE,
        STARTED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ENDED_AT TIMESTAMP NULL,
        INDEX ACTIVE_TABLE_SESSION (TABLE_NUMBER, IS_ACTIVE)
    )`;

const createOrdersTable = `CREATE TABLE IF NOT EXISTS ORDERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        SESSION_ID INT NOT NULL,
        STATUS ENUM('pending', 'preparing', 'ready', 'served', 'cancelled') NOT NULL DEFAULT 'pending',
        CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (SESSION_ID) REFERENCES TABLE_SESSIONS(ID)
    )`;

const createOrderItemsTable = `CREATE TABLE IF NOT EXISTS ORDER_ITEMS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        ORDER_ID INT NOT NULL,
        MENU_ITEM_ID INT NOT NULL,
        QUANTITY INT NOT NULL,
        PRICE DECIMAL(10,2) NOT NULL,
        SPECIAL_REQUEST TEXT,
        FOREIGN KEY (ORDER_ID) REFERENCES ORDERS(ID) ON DELETE CASCADE,
        FOREIGN KEY (MENU_ITEM_ID) REFERENCES MENU_ITEMS(ID)
    )`;

module.exports = {
    db,
    createUserTable,
    createMenuTable,
    createTableSessionsTable,
    createOrdersTable,
    createOrderItemsTable
};
