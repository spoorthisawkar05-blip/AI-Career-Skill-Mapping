const mysql = require("mysql2/promise");

const dbConfig = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "ai_career_mapping",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 4000
};

const pool = mysql.createPool(dbConfig);

async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return true;
  } finally {
    connection.release();
  }
}

async function verifyMysqlStatus() {
  try {
    await testConnection();
    return {
      configured: Boolean(process.env.DB_PASSWORD || process.env.DB_HOST),
      connected: true,
      host: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database
    };
  } catch (error) {
    return {
      configured: Boolean(process.env.DB_PASSWORD),
      connected: false,
      host: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database,
      error: error.code || error.message
    };
  }
}

module.exports = { pool, testConnection, verifyMysqlStatus };
