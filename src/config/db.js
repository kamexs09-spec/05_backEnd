const mysql = require('mysql2/promise');
require('dotenv').config({quiet: true});
const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT || 10);
if (!Number.isSafeInteger(connectionLimit) || connectionLimit < 1) {
    throw new Error('DB_CONNECTION_LIMIT 설정을 확인하세요.');
}

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit,
});

module.exports = pool;
