const { db } = require("../db");

const findUserByEmail = async (email) => {
    const [users] = await db.query(
        "SELECT * FROM USERS WHERE EMAIL = ?",
        [email]
    );

    return users[0];
};

const findUserById = async (id) => {
    const [users] = await db.query(
        "SELECT ID, USERNAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID = ?",
        [id]
    );

    return users[0];
};

module.exports = {
    findUserByEmail,
    findUserById
};
