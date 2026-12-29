import app from './app.js';

const port = Number.parseInt(process.env.PORT ?? '3000', 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port between 1 and 65535.');
}

const server = app.listen(port, () => {
  console.log(`Project Vault is running at http://localhost:${port}`);
  console.log(`Health check: http://localhost:${port}/api/health`);
});

function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down Project Vault...`);
  server.close((error) => {
    if (error) {
      console.error('Error while shutting down:', error.message);
      process.exitCode = 1;
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
