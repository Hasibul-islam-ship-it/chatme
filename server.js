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
let bannedIPs = new Set();
const BAD = ['sex','xxx','porn','nude','fuck','bitch','chod','chud','magi','khanki','randi','bal','bara','dick','pussy','boobs','penis','vagina','sexy','hot pic','nudes','chumu','kiss'];
function isBad(t){ if(!t) return false; let low=t.toLowerCase(); return BAD.some(w=>low.includes(w)); }
function findPartner(socket){
  let myIp = socket.handshake.address;
  let idx = waiting.findIndex(s => s.gender !== socket.gender && s.handshake.address !== myIp);
  if(idx === -1) idx = waiting.findIndex(s => s.handshake.address !== myIp);
  return idx;
}
app.get('/', (req,res)=> res.sendFile(path.join(__dirname, 'index.html')));
io.on('connection', (socket)=>{
  let ip = socket.handshake.address;
  if(bannedIPs.has(ip)){ socket.emit('banned', {msg:'তুমি Ban হয়ে গেছো!'}); socket.disconnect(true); return; }
  online++; io.emit('online-count', online);
  socket.warn = 0;
  function checkBad(text){
    if(isBad(text)){
      socket.warn++;
      if(socket.warn >= 5){ socket.emit('banned', {msg:'তুমি Ban! ৫ বার ১৮+ কথা বলেছো।'}); if(socket.partner) socket.partner.emit('partner-left', {msg:'Stranger Ban হয়ে গেছে'}); bannedIPs.add(ip); setTimeout(()=> socket.disconnect(true), 500); return true; }
      else { socket.emit('warning', {warn: socket.warn, msg:'⚠️ Warning '+socket.warn+'/5 - ১৮+ কথা নিষেধ!'}); return true; }
    }
    return false;
  }
  socket.on('join', (data)=>{
    socket.gender = data?.gender || 'boy';
    socket.myName = data?.name || 'Stranger';
    let idx = findPartner(socket);
    if(idx !== -1){
      let partner = waiting.splice(idx,1)[0];
      socket.partner = partner; partner.partner = socket;
      socket.emit('matched', {msg:'Stranger পাওয়া গেছে!', partnerName: partner.myName});
      partner.emit('matched', {msg:'Stranger পাওয়া গেছে!', partnerName: socket.myName});
    } else { waiting.push(socket); socket.emit('waiting', {msg:'Stranger খুঁজছি...'}); }
  });
  socket.on('message', (m)=>{
    if(checkBad(m.text)) return;
    if(socket.partner) socket.partner.emit('message', m);
  });
  socket.on('image', (d)=>{ if(socket.partner) socket.partner.emit('image', d); });
  socket.on('voice', (d)=>{ if(socket.partner) socket.partner.emit('voice', d); });
  socket.on('seen', (d)=>{ if(socket.partner) socket.partner.emit('seen', d); });
  socket.on('friend-request', ()=>{ if(socket.partner) socket.partner.emit('friend-request', {from: socket.myName}); });
  socket.on('friend-accept', ()=>{ if(socket.partner) socket.partner.emit('friend-accepted', {from: socket.myName}); });
  socket.on('typing', ()=>{ if(socket.partner) socket.partner.emit('typing'); });
  socket.on('stop-typing', ()=>{ if(socket.partner) socket.partner.emit('stop-typing'); });
  socket.on('next', ()=>{
    if(socket.partner){ socket.partner.emit('partner-left', {msg:'Stranger চলে গেছে'}); socket.partner.partner = null; socket.partner = null; }
    waiting = waiting.filter(s=>s.id!==socket.id);
    socket.emit('waiting', {msg:'নতুন Stranger খুঁজছি...'});
    let idx = findPartner(socket);
    if(idx !== -1){
      let p = waiting.splice(idx,1)[0];
      socket.partner = p; p.partner = socket;
      socket.emit('matched', {msg:'নতুন Stranger পাওয়া গেছে!', partnerName: p.myName});
      p.emit('matched', {msg:'নতুন Stranger পাওয়া গেছে!', partnerName: socket.myName});
    } else waiting.push(socket);
  });
  socket.on('disconnect', ()=>{
    online--; io.emit('online-count', online);
    waiting = waiting.filter(s=>s.id!==socket.id);
    if(socket.partner){ socket.partner.emit('partner-left', {msg:'Stranger চলে গেছে'}); socket.partner.partner = null; }
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log('Running on '+PORT));