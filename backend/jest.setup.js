// Jest setup file - runs before any test modules are loaded
const path = require('path');

// Set DB_PATH to point to medical-adventure-map/data/queue.db
// __dirname in jest.setup.js is backend/ (same level as package.json)
process.env.DB_PATH = path.resolve(__dirname, '../data/queue.db');
console.log('[Jest Setup] DB_PATH set to:', process.env.DB_PATH);