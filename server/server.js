
import 'dotenv/config';
import express from 'express';
import http from 'http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { reviewConfig, reviewGateway } from './reviewGateway.js';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';

import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import routes from './routes/index.js';
import {connectPublications} from './controllers/publications.js';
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
const reviewRequested = ['REVIEW_MODE','REVIEW_KEY','REVIEW_UNTIL'].some(
  name => Object.hasOwn(process.env, name)
);
const review = reviewRequested ? reviewConfig(process.env) : null;
if (review) process.env.JWT_EXPIRES_IN = '30m';
app.locals.reviewV3=Boolean(review);
const listener = review ? reviewGateway(server, review) : server;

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
  exposedHeaders: ['X-Change-Id','X-Financial-As-Of'],
  credentials: true
}));

app.use(express.json({
  limit: '1mb'
}));

app.use(mongoSanitize());
morgan.token('path-only', req => req.path);
if (!review) app.use(morgan(':method :path-only :status :response-time ms'));


// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok'
  });
});


// API Routes
app.use('/api', routes);
if (review) {
  const root = new URL('../client/dist/', import.meta.url);
  setTimeout(() => io.disconnectSockets(true), Math.max(1, review.until - Date.now())).unref();
  app.use(express.static(fileURLToPath(root), {index:false, redirect:false}));
  app.get(/^(?!\/(api|socket\.io|assets)(\/|$))[^.]*$/i, (req,res,next) =>
    req.accepts('html') ? res.sendFile(fileURLToPath(new URL('index.html', root))) : next());
}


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


export async function startServer() {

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


    connectPublications(app);
    // Start accepting client requests
    await new Promise((resolve, reject) => {

      function handleListenError(error) {

        reject(error);

      }

      listener.once(
        'error',
        handleListenError
      );

      listener.listen(port, () => {

        listener.removeListener(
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
      review ? 'Review startup failed' : error
    );

    process.exit(1);

  }

}


export { listener, io };
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) startServer();
