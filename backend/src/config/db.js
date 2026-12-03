const { MongoClient } = require("mongodb");

const MONGO_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const MONGO_DB = process.env.MONGODB_DB || "CareerSkillMapping";

let client = null;
let dbInstance = null;
let mongoConnected = false;
let mongoLastError = null;

async function connectMongo() {
  try {
    client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 2500 });
    await client.connect();
    const db = client.db(MONGO_DB);
    await db.command({ ping: 1 });
    dbInstance = db;
    mongoConnected = true;
    mongoLastError = null;
    return { connected: true, db, uri: MONGO_URI, database: MONGO_DB };
  } catch (error) {
    mongoConnected = false;
    mongoLastError = error.message;
    dbInstance = null;
    if (client) {
      await client.close().catch(() => {});
      client = null;
    }
    return { connected: false, db: null, uri: MONGO_URI, database: MONGO_DB, error: mongoLastError };
  }
}

async function verifyMongoStatus() {
  if (mongoConnected && dbInstance) {
    try {
      await dbInstance.command({ ping: 1 });
      return {
        configured: Boolean(process.env.MONGODB_URI || MONGO_URI),
        connected: true,
        uri: MONGO_URI,
        database: MONGO_DB
      };
    } catch (error) {
      mongoConnected = false;
      mongoLastError = error.message;
      dbInstance = null;
    }
  }
  const probe = await connectMongo();
  return {
    configured: Boolean(process.env.MONGODB_URI || MONGO_URI),
    connected: probe.connected,
    uri: MONGO_URI,
    database: MONGO_DB,
    ...(probe.error ? { error: probe.error } : {})
  };
}

function getDb() {
  return mongoConnected ? dbInstance : null;
}

function isMongoConnected() {
  return mongoConnected;
}

function getMongoError() {
  return mongoLastError;
}

async function closeMongo() {
  if (client) {
    await client.close().catch(() => {});
    client = null;
  }
  dbInstance = null;
  mongoConnected = false;
}

module.exports = {
  connectMongo,
  verifyMongoStatus,
  getDb,
  isMongoConnected,
  getMongoError,
  closeMongo
};
