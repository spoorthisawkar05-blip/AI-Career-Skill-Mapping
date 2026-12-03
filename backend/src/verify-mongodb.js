require("dotenv").config();
const { verifyMongoStatus, closeMongo } = require("./config/db");

async function main() {
  const status = await verifyMongoStatus();
  console.log(JSON.stringify({ service: "mongodb", ...status }, null, 2));
  await closeMongo();
  process.exit(status.connected ? 0 : 1);
}

main();
