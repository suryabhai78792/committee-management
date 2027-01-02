import http from 'node:http';
import express from 'express';
import helmet from 'helmet';
import { randomBytes, timingSafeEqual } from 'node:crypto';

export function reviewConfig(env) {
  const {CLIENT_URL:origin, REVIEW_KEY:key, REVIEW_UNTIL, JWT_SECRET, MONGODB_URI} = env;
  const until = Date.parse(REVIEW_UNTIL);
  if (!/^https:\/\/[a-z0-9.-]+$/.test(origin) || new URL(origin).origin !== origin ||
      !/^[a-f0-9]{64}$/.test(key || '') || !JWT_SECRET || JWT_SECRET.length < 32 ||
      key === JWT_SECRET || !(until > Date.now() && until <= Date.now()+86400000) ||
      !/^mongodb\+srv:\/\/[^/?#@]+@[a-z0-9.-]+\.mongodb\.net\/committee_preview$/.test(MONGODB_URI || '') ||
      env.SCC_ORIGIN || env.SCC_P01_KEY) throw Error('Invalid review configuration');
  return {origin,key,until};
}

export function reviewGateway(inner,{origin,key,until}) {
  const gate = express();
  gate.use(helmet({referrerPolicy:{policy:'same-origin'}}));
  const tickets=new Map();
  const name = '__Host-review';
  const ticketOf=req=>(req.headers.cookie||'').split(';').map(c=>c.trim())
    .find(c=>c.startsWith(name+'='))?.slice(name.length+1);
  const valid = req => Date.now()<until && (!req.headers.origin||req.headers.origin===origin)
    && tickets.has(ticketOf(req));
  function revoke(ticket){
    const sockets=tickets.get(ticket);
    if(!sockets)return;
    tickets.delete(ticket);
    for(const socket of sockets)socket.destroy();
  }
  gate.use((req,res,next) => {
    res.setHeader('Cache-Control','private, no-store');
    if (req.method === 'GET' && req.url === '/api/health') return res.json({status:'ok'});
    if (Date.now() >= until) return res.sendStatus(403);
    next();
  });
  gate.post('/review-access',express.urlencoded({extended:false,limit:256}), (req,res) => {
    const value = req.body?.key;
    if (req.headers.origin !== origin || typeof value !== 'string' ||
        !/^[a-f0-9]{64}$/.test(value) ||
        !timingSafeEqual(Buffer.from(value),Buffer.from(key))) return res.sendStatus(403);
    revoke(ticketOf(req));
    if(tickets.size>=1024)return res.sendStatus(429);
    const ticket=randomBytes(32).toString('hex');
    tickets.set(ticket,new Set());
    res.cookie(name,ticket,{secure:true,httpOnly:true,sameSite:'strict',path:'/',expires:new Date(until)});
    res.redirect(303,'/');
  });
  gate.use((req,res) => {
    if(req.method==='POST'&&req.url==='/review-revoke'){
      if(!valid(req)||req.headers.origin!==origin)return res.sendStatus(403);
      revoke(ticketOf(req));
      res.clearCookie(name,{secure:true,httpOnly:true,sameSite:'strict',path:'/'});
      return res.sendStatus(204);
    }
    if (valid(req)) return inner.emit('request',req,res);
    if (req.method === 'GET' && req.url === '/') return res.type('html').send(
      '<title>Committee review</title><form method="post" action="/review-access"><label>Review key <input name="key" type="password" autocomplete="off" required></label><button>Continue</button></form>');
    res.sendStatus(403);
  });
  gate.use((_err,_req,res,_next) => res.sendStatus(400));
  const outer = http.createServer(gate);
  outer.on('upgrade',(req,socket,head) => {
    if (!valid(req) || req.headers.origin !== origin || !req.url.startsWith('/socket.io/'))
      return socket.destroy();
    const timeout = setTimeout(() => socket.destroy(),Math.max(1,until-Date.now()));
    const sockets=tickets.get(ticketOf(req));
    sockets.add(socket);
    socket.once('close',()=>{clearTimeout(timeout);sockets.delete(socket)});
    inner.emit('upgrade',req,socket,head);
  });
  return outer;
}
