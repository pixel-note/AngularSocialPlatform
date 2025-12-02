require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/socialdb';

async function run() {
  console.log('Attempting connection to:', uri);
  try {
    await mongoose.connect(uri, { autoIndex: false });
    console.log('Connected to MongoDB');
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log('Collections in database:', collections.map(c => c.name));

    if (collections.some(c => c.name === 'xana')) {
      const col = db.collection('xana');
      const one = await col.findOne();
      console.log('Sample document from `xana` collection:', one);
    } else {
      console.log('Collection `xana` not found in this database.');
    }

    await mongoose.disconnect();
    console.log('Disconnected.');
  } catch (err) {
    console.error('\nConnection error:');
    console.error(err && err.message ? err.message : err);
    process.exit(1);
  }
}

run();
