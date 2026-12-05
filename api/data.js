const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || 'SonestaDB';
const COLLECTIONS = ['Hotel', 'rooms', 'reservations', 'guests', 'staff', 'reviews'];

let client;
let connectionPromise;

async function connectDatabase() {
  if (!uri) throw new Error('MONGODB_URI is not configured');
  if (!client) client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
  if (!connectionPromise) connectionPromise = client.connect();
  await connectionPromise;
  return client.db(DB_NAME);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const db = await connectDatabase();
    const entries = await Promise.all(
      COLLECTIONS.map(async collection => [
        collection,
        await db.collection(collection).find().toArray()
      ])
    );
    res.status(200).json(Object.fromEntries(entries));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
