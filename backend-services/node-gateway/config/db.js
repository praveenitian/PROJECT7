const mongoose = require('mongoose');

/**
 * Connect to MongoDB database instance
 */
const connectDB = async () => {
  try {
    let mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

    if (!mongoUri) {
      console.warn('Warning: MONGODB_URI is not defined in environment variables. Defaulting to local MongoDB.');
      mongoUri = 'mongodb://127.0.0.1:27017/resume-copilot';
    } else if (mongoUri.includes('<username>') || mongoUri.includes('<password>')) {
      console.log('ℹ Placeholder detected in MONGODB_URI. Using local MongoDB instance at mongodb://127.0.0.1:27017/resume-copilot');
      mongoUri = 'mongodb://127.0.0.1:27017/resume-copilot';
    }

    const conn = await mongoose.connect(mongoUri);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }

    const localUri = 'mongodb://127.0.0.1:27017/resume-copilot';
    try {
      console.warn(`Falling back to local MongoDB at ${localUri}...`);
      const fallbackConn = await mongoose.connect(localUri);
      console.log(`MongoDB Connected (Fallback): ${fallbackConn.connection.host}`);
    } catch (fallbackError) {
      console.error(`Local MongoDB Fallback Error: ${fallbackError.message}`);
    }
  }
};

module.exports = connectDB;
