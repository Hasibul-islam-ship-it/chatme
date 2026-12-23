const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname)));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*", maxHttpBufferSize: 10e6 } });
let waiting = [];
let online = 0;
app.get('/', (req,res)=> res.sendFile(path.join(__dirname, 'index.html')));
io.on('connection', (socket)=>{
  online++;
  io.emit('online-count', online);
  socket.on('join', (data)=>{
    socket.gender = data?.gender || 'boy';
    let idx = waiting.findIndex(s => s.gender !== socket.gender);
    if(idx !== -1){
      let partner = waiting.splice(idx,1)[0];
      socket.partner = partner;
      partner.partner = socket;
      socket.emit('matched', {msg:'Stranger পাওয়া গেছে!'});
      partner.emit('matched', {msg:'Stranger পাওয়া গেছে!'});
    } else {
      waiting.push(socket);
      socket.emit('waiting', {msg:'Stranger খুঁজছি...'});
    }
  });
  socket.on('message', (m)=>{
    if(socket.partner) socket.partner.emit('message', m);
  });
  socket.on('image', (d)=>{
    if(socket.partner) socket.partner.emit('image', d);
  });
  socket.on('typing', ()=>{
    if(socket.partner) socket.partner.emit('typing');
  });
  socket.on('stop-typing', ()=>{
    if(socket.partner) socket.partner.emit('stop-typing');
  });
  socket.on('next', ()=>{
    if(socket.partner){
      socket.partner.emit('partner-left', {msg:'Stranger চলে গেছে'});
      socket.partner.partner = null;
      socket.partner = null;
    }
    waiting = waiting.filter(s=>s.id!==socket.id);
    socket.emit('waiting', {msg:'নতুন Stranger খুঁজছি...'});
    let idx = waiting.findIndex(s => s.gender !== socket.gender);
    if(idx !== -1){
      let p = waiting.splice(idx,1)[0];
      socket.partner = p;
      p.partner = socket;
      socket.emit('matched', {msg:'নতুন Stranger পাওয়া গেছে!'});
      p.emit('matched', {msg:'নতুন Stranger পাওয়া গেছে!'});
    } else {
      waiting.push(socket);
    }
  });
  socket.on('disconnect', ()=>{
    online--;
    io.emit('online-count', online);
    waiting = waiting.filter(s=>s.id!==socket.id);
    if(socket.partner){
      socket.partner.emit('partner-left', {msg:'Stranger চলে গেছে'});
      socket.partner.partner = null;
    }
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log('Running on '+PORT));
