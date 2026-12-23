const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
let waiting = null;
let online = 0;
app.get('/', (req,res)=> res.send('ChatMe Server Running'));
io.on('connection', (socket)=>{
  online++; io.emit('online-count', online);
  socket.on('join', ()=>{
    if(waiting && waiting.id !== socket.id){
      let partner = waiting; waiting = null;
      socket.partner = partner; partner.partner = socket;
      socket.emit('matched', {msg:'Stranger পাওয়া গেছে!'});
      partner.emit('matched', {msg:'Stranger পাওয়া গেছে!'});
    } else { waiting = socket; socket.emit('waiting', {msg:'Stranger খুঁজছি...'}); }
  });
  socket.on('message', (m)=>{ if(socket.partner) socket.partner.emit('message', m); });
  socket.on('typing', ()=>{ if(socket.partner) socket.partner.emit('typing'); });
  socket.on('stop-typing', ()=>{ if(socket.partner) socket.partner.emit('stop-typing'); });
  socket.on('next', ()=>{
    if(socket.partner){ socket.partner.emit('partner-left', {msg:'Stranger চলে গেছে'}); socket.partner.partner = null; socket.partner = null; }
    socket.emit('waiting', {msg:'নতুন Stranger খুঁজছি...'});
    if(waiting && waiting.id !== socket.id){
      let p = waiting; waiting = null;
      socket.partner = p; p.partner = socket;
      socket.emit('matched', {msg:'নতুন Stranger পাওয়া গেছে!'});
      p.emit('matched', {msg:'নতুন Stranger পাওয়া গেছে!'});
    } else waiting = socket;
  });
  socket.on('disconnect', ()=>{
    online--; io.emit('online-count', online);
    if(waiting === socket) waiting = null;
    if(socket.partner){ socket.partner.emit('partner-left', {msg:'Stranger চলে গেছে'}); socket.partner.partner = null; }
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log('Running on '+PORT));