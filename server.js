require('dotenv').config({ quiet: true });
const express = require('express');
const path = require('path');
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || 'SonestaDB';
const PORT = process.env.PORT || 3000;
const COLLECTIONS = ['Hotel', 'rooms', 'reservations', 'guests', 'staff', 'reviews'];

if (!uri) throw new Error('MONGODB_URI is not configured');

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
let connectionPromise;

async function connectDatabase() {
  if (!connectionPromise) connectionPromise = client.connect();
  await connectionPromise;
  return client.db(DB_NAME);
}

const app = express();
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/data', async (req, res) => {
  try {
    const db = await connectDatabase();
    const entries = await Promise.all(
      COLLECTIONS.map(async c => [c, await db.collection(c).find().toArray()])
    );
    res.json(Object.fromEntries(entries));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/:collection', async (req, res) => {
  if (!COLLECTIONS.includes(req.params.collection)) {
    return res.status(404).json({ error: 'Unknown collection' });
  }
  try {
    const db = await connectDatabase();
    res.json(await db.collection(req.params.collection).find().toArray());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (require.main === module) {
  connectDatabase()
    .then(() => app.listen(PORT, () => console.log(`Sonesta dashboard running at http://localhost:${PORT}`)))
    .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
}

module.exports = app;
module.exports.connectDatabase = connectDatabase;
