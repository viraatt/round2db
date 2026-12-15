const mongoose = require('mongoose');

let connectionPromise;

// Connect once and reuse the in-flight or established MongoDB connection.
async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('MONGO_URI is required');
    }

    // Allow a later call to retry after an initial connection failure.
    function clearRejectedConnection(error) {
      connectionPromise = undefined;
      throw error;
    }

    connectionPromise = mongoose.connect(mongoUri).catch(clearRejectedConnection);
  }

  await connectionPromise;
  return mongoose.connection;
}

module.exports = { connectDatabase };
