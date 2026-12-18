
import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';

import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import routes from './routes/index.js';
import { setupSocket } from './socket/index.js';
import {
  getPresenceConnectionStatus
} from './socket/presenceConnection.js';

import {
  PRESENCE_LIFECYCLE,
  presenceLifecycle
} from './socket/presenceLifecycle.js';

const app = express();
const server = http.createServer(app);

const clientOrigin =
  process.env.CLIENT_URL ||
  'http://localhost:5173';


// Socket.IO Configuration
const io = new Server(server, {
  cors: {
    origin: clientOrigin,
    methods: ['GET', 'POST'],
    credentials: true
  },

  pingInterval: 5000,
  pingTimeout: 5000,

  maxHttpBufferSize: 1e6
});

app.set('io', io);


// Express Middleware
app.use(helmet());

app.use(cors({
  origin: clientOrigin,
  credentials: true
}));

app.use(express.json({
  limit: '1mb'
}));

app.use(mongoSanitize());
morgan.token('path-only', req => req.path);
app.use(morgan(':method :path-only :status :response-time ms'));


// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok'
  });
});


// API Routes
app.use('/api', routes);


// Secure Socket Setup
setupSocket(io);


// Error Handler
app.use((err, req, res, _next) => {
  // Parser and ODM errors can contain submitted secrets. Never log the request or error object.
  console.error('Request failed', err.status || 500);

  const sensitive = /^\/api\/(auth|members)(\/|$)/i.test(req.path);
  res.status(err.status || 500).json({
    message:
      err.status && err.status < 500
        ? (sensitive ? 'Invalid request' : err.message)
        : 'Server error'
  });
});


// Start Server

const port = process.env.PORT || 5000;


async function startServer() {

  try {

    // Required database connection
    await connectDB();

    const connection =
      getPresenceConnectionStatus();

    if (
      !connection.databaseOnline ||
      connection.mongooseReadyState !== 1
    ) {

      throw new Error(
        'MongoDB connection is unavailable'
      );

    }


    // Start accepting client requests
    await new Promise((resolve, reject) => {

      function handleListenError(error) {

        reject(error);

      }

      server.once(
        'error',
        handleListenError
      );

      server.listen(port, () => {

        server.removeListener(
          'error',
          handleListenError
        );

        resolve();

      });

    });


    // Presence monitoring is ready.
    // Interrupted visits are replaced
    // when the corresponding admin reconnects.

    presenceLifecycle.setStatus(
      PRESENCE_LIFECYCLE.READY
    );


    console.log(
      `API listening on ${port}`
    );

    console.log(
      'Secure Socket.IO initialized'
    );

    console.log(
      'Admin presence monitoring active'
    );

    console.log(
      '[Presence] Simplified startup enabled'
    );


  } catch (error) {

    console.error(
      '[Startup] Server initialization failed:',
      error
    );

    process.exit(1);

  }

}


startServer();
