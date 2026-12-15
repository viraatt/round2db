require('dotenv').config();
const app = require('./app');
const { connectDatabase } = require('./config/database');

const port = Number(process.env.PORT) || 5000;

// Connect MongoDB and start the HTTP server without importing future workers.
async function startServer() {
  await connectDatabase();
  // Report the bound port once the HTTP listener is ready.
  return app.listen(port, function onServerListening() {
    console.log('CampusShare API listening on port ' + port);
  });
}

// Report startup failures and leave a non-zero process exit status.
startServer().catch(function onStartupError(error) {
  console.error('Server startup failed:', error);
  process.exitCode = 1;
});
