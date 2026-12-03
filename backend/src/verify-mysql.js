require("dotenv").config();
const { verifyMysqlStatus, pool } = require("./config/db");

async function main() {
  const status = await verifyMysqlStatus();
  console.log(JSON.stringify({ service: "mysql", ...status }, null, 2));
  await pool.end();
  process.exit(status.connected ? 0 : 1);
}

main();
