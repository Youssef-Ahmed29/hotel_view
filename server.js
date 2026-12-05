require('dotenv').config({ quiet: true });
const express = require('express');
const path = require('path');
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || 'SonestaDB';
const PORT = process.env.PORT || 3000;
const COLLECTIONS = ['Hotel', 'rooms', 'reservations', 'guests', 'staff', 'reviews'];

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
const app = express();
app.use(express.static(path.join(__dirname, 'public')));

// Everything in one call: the dataset is small, so the UI joins it client-side.
app.get('/api/data', async (req, res) => {
  try {
    const db = client.db(DB_NAME);
    const entries = await Promise.all(
      COLLECTIONS.map(async c => [c, await db.collection(c).find().toArray()])
    );
    res.json(Object.fromEntries(entries));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/:collection', async (req, res) => {
  if (!COLLECTIONS.includes(req.params.collection)) return res.status(404).json({ error: 'Unknown collection' });
  try {
    res.json(await client.db(DB_NAME).collection(req.params.collection).find().toArray());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

client.connect()
  .then(() => app.listen(PORT, () => console.log(`Sonesta dashboard running at http://localhost:${PORT}`)))
  .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
