import "server-only";
import { MongoClient, type Db } from "mongodb";

const globalForMongo = globalThis as unknown as { _buddyMongo?: Promise<MongoClient> };

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env");
  if (!globalForMongo._buddyMongo) {
    globalForMongo._buddyMongo = new MongoClient(uri, { appName: "buddy-games" })
      .connect()
      .catch((err) => {
        globalForMongo._buddyMongo = undefined;
        throw err;
      });
  }
  const client = await globalForMongo._buddyMongo;
  return client.db(process.env.MONGODB_DB || "buddy-games");
}
