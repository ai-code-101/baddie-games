import "server-only";
import { MongoClient, type Db } from "mongodb";
import { ConfigError } from "./http";

const globalForMongo = globalThis as unknown as { _buddyMongo?: Promise<MongoClient> };

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new ConfigError(
      "Server setup problem: MONGODB_URI is missing. The app isn't reading .env. Put .env in the project folder and restart the server.",
    );
  }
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
