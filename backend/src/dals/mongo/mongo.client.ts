import { Db, MongoClient } from "mongodb";

const mongoUri = process.env.MONGO_URI ?? "mongodb://localhost:27017";
const dbName = process.env.MONGO_DB_NAME ?? "airbnb";

let client: MongoClient | null = null;
let db: Db | null = null;

export const getMongoDb = async (): Promise<Db> => {
  if (db) {
    return db;
  }

  client = new MongoClient(mongoUri);
  await client.connect();
  db = client.db(dbName);

  return db;
};

export const closeMongoConnection = async (): Promise<void> => {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
};
