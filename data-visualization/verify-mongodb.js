const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const dbName = process.env.MONGODB_DB || "CareerSkillMapping";

async function main() {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 2500 });
  try {
    await client.connect();
    await client.db(dbName).command({ ping: 1 });
    console.log(JSON.stringify({ service: "mongodb", connected: true, uri, database: dbName }, null, 2));
    process.exit(0);
  } catch (error) {
    console.log(
      JSON.stringify(
        { service: "mongodb", connected: false, uri, database: dbName, error: error.message },
        null,
        2
      )
    );
    process.exit(1);
  } finally {
    await client.close().catch(() => {});
  }
}

main();
