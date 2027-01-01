// Read-only export of the old MongoDB database to backups/*.json.
// Needs the mongodb driver, which is no longer a project dependency:
//   npm install --no-save mongodb && node scripts/export-mongo.js
require("dotenv").config({ quiet: true });
const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");

const COLLECTIONS = ["users", "categories", "transactions", "budgets"];

(async () => {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
  const client = new MongoClient(process.env.MONGO_URI);
  await client.connect();
  const dump = {};
  for (const name of COLLECTIONS) {
    dump[name] = await client.db().collection(name).find().toArray();
    console.log(`${name}: ${dump[name].length}`);
  }
  await client.close();

  const dir = path.join(__dirname, "..", "backups");
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(dir, `mongo-${stamp}.json`);
  // ObjectIds serialise to hex strings and dates to ISO strings
  fs.writeFileSync(file, JSON.stringify(dump, null, 2), { flag: "wx" });
  console.log(`Backup written to ${file}`);
})().catch((err) => {
  console.error("Export failed:", err.message);
  process.exit(1);
});
