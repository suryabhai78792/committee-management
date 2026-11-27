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
import { protect } from './middleware/auth.js';

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL, methods: ['GET','POST'], credentials: true } });
app.set('io', io);
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(mongoSanitize());
app.use(morgan('dev'));
app.get('/api/health', (_req,res) => res.json({ status: 'ok' }));
app.use('/api', routes);
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});
io.on('connection', socket => {
  socket.on('committee:join', id => { if (typeof id === 'string') socket.join(id); });
});
const port = process.env.PORT || 5000;
connectDB().then(() => server.listen(port, () => console.log(`API listening on ${port}`))).catch(err => { console.error(err); process.exit(1); });
