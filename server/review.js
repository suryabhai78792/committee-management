process.env.REVIEW_MODE = '1';
const { startServer } = await import('./server.js');
await startServer();
