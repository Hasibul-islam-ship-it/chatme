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
const BAD = ['sex','xxx','porn','nude','fuck','bitch','chod','chud','magi','khanki','randi','dick','pussy','boobs','penis','vagina','sexy','xvideo'];
function isBad(t){ if(!t) return false; let low = t.toLowerCase(); for(let w of BAD){ if(low.includes(w)) return true; } return false; }
app.get('/', function(req,res){ res.sendFile(path.join(__dirname,'index.html')); });
io.on('connection', function(socket){
  online++; io.emit('online-count', online);
  socket.warn = 0;
  socket.on('join', function(data){
    socket.gender = data.gender || 'boy';
    socket.myName = data.name || 'Stranger';
    socket.deviceId = data.deviceId;
    waiting = waiting.filter(function(s){ return s.id !== socket.id; });
    let idx = -1;
    for(let i=0;i<waiting.length;i++){ if(waiting[i].gender !== socket.gender && waiting[i].deviceId !== socket.deviceId){ idx=i; break; } }
    if(idx===-1){ for(let i=0;i<waiting.length;i++){ if(waiting[i].deviceId !== socket.deviceId){ idx=i; break; } } }
    if(idx!==-1){
      let p = waiting.splice(idx,1)[0];
      socket.partner = p; p.partner = socket;
      socket.emit('matched',{partnerName:p.myName});
      p.emit('matched',{partnerName:socket.myName});
    } else { waiting.push(socket); socket.emit('waiting'); }
  });
  socket.on('message', function(m){
    if(isBad(m.text)){
      socket.warn++;
      if(socket.warn>=3){ socket.emit('banned'); if(socket.partner) socket.partner.emit('partner-left'); socket.disconnect(true); return; }
      socket.emit('warning',{n:socket.warn}); return;
    }
    if(socket.partner) socket.partner.emit('message', m);
  });
  socket.on('image', function(d){ if(socket.partner) socket.partner.emit('image', d); });
  socket.on('voice', function(d){ if(socket.partner) socket.partner.emit('voice', d); });
  socket.on('seen', function(d){ if(socket.partner) socket.partner.emit('seen', d); });
  socket.on('typing', function(){ if(socket.partner) socket.partner.emit('typing'); });
  socket.on('stop-typing', function(){ if(socket.partner) socket.partner.emit('stop-typing'); });
  socket.on('friend-request', function(){ if(socket.partner) socket.partner.emit('friend-request',{from:socket.myName}); });
  socket.on('friend-accept', function(){ if(socket.partner) socket.partner.emit('friend-accepted',{from:socket.myName}); });
  socket.on('next', function(){
    if(socket.partner){ socket.partner.emit('partner-left'); socket.partner.partner=null; socket.partner=null; }
    waiting = waiting.filter(function(s){ return s.id!==socket.id; });
    let idx=-1;
    for(let i=0;i<waiting.length;i++){ if(waiting[i].deviceId!==socket.deviceId){ idx=i; break; } }
    if(idx!==-1){
      let p=waiting.splice(idx,1)[0];
      socket.partner=p; p.partner=socket;
      socket.emit('matched',{partnerName:p.myName});
      p.emit('matched',{partnerName:socket.myName});
    } else { waiting.push(socket); socket.emit('waiting'); }
  });
  socket.on('disconnect', function(){
    online--; io.emit('online-count', online);
    waiting = waiting.filter(function(s){ return s.id!==socket.id; });
    if(socket.partner){ socket.partner.emit('partner-left'); socket.partner.partner=null; }
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, function(){ console.log('Running '+PORT); });