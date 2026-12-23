const BACKEND_URL = "https://chatme-eq4c.onrender.com";
const socket = io(BACKEND_URL, { reconnection: true, reconnectionAttempts: 20, reconnectionDelay: 2000, timeout: 10000 });
let myGender = 'boy';
let myName = 'Stranger';
let mediaRecorder = null;
let audioChunks = [];
let isRecording = false;
let lastMyMsgDiv = null;
let partnerName = 'Stranger';
let netTimer = null;
let netLeft = 60;
let isOffline = false;
function getTime(){ return new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); }
function showFriends(){
  let list = JSON.parse(localStorage.getItem('chatme_friends') || '[]');
  let box = document.getElementById('friendList');
  if(!box) return;
  if(list.length === 0){ box.innerHTML = '<b>👥 My Friends (0)</b><p style="font-size:13px;opacity:0.8">এখনো কোনো Friend নাই। চ্যাট করে Friend Request পাঠাও।</p>'; }
  else { box.innerHTML = '<b>👥 My Friends ('+list.length+')</b>' + list.map(f=>'<p style="margin:6px 0">🟢 '+f.name+' - '+f.time+'</p>').join(''); }
}
showFriends();
function selectGender(g){
  myGender = g;
  document.getElementById('boyBtn').classList.toggle('active', g==='boy');
  document.getElementById('girlBtn').classList.toggle('active', g==='girl');
}
function showNetWaiting(){
  if(isOffline) return;
  isOffline = true; netLeft = 60;
  let box = document.getElementById('netBox');
  if(box) box.style.display = 'block';
  clearInterval(netTimer);
  netTimer = setInterval(()=>{
    netLeft--;
    let t = document.getElementById('netTimer');
    if(t) t.innerText = netLeft;
    if(netLeft <= 0){ clearInterval(netTimer); hideNetWaiting(); alert('১ মিনিটেও নেট আসলো না, চ্যাট কেটে গেছে।'); goHome(); }
  }, 1000);
}
function hideNetWaiting(){
  isOffline = false;
  clearInterval(netTimer);
  let box = document.getElementById('netBox');
  if(box) box.style.display = 'none';
}
window.addEventListener('online', ()=>{ hideNetWaiting(); if(socket.disconnected) socket.connect(); addMsg('✅ নেট চলে আসছে!', 'sys'); });
window.addEventListener('offline', ()=>{ showNetWaiting(); });
socket.on('disconnect', (reason)=>{ if(reason !== 'io client disconnect') showNetWaiting(); });
socket.on('connect', ()=>{ hideNetWaiting(); });
socket.on('reconnect', ()=>{ hideNetWaiting(); addMsg('✅ আবার কানেক্ট হয়ে গেছে!', 'sys'); });
socket.on('online-count', (n)=>{
  document.getElementById('onlineCount').innerText = n;
  document.getElementById('onlineCount2').innerText = n;
});
socket.on('matched', (d)=>{ partnerName = d.partnerName || 'Stranger'; document.getElementById('status').innerText = partnerName + ' পাওয়া গেছে!'; addMsg(d.msg, 'sys'); });
socket.on('waiting', (d)=>{ document.getElementById('status').innerText = d.msg; });
socket.on('partner-left', (d)=>{ document.getElementById('status').innerText = d.msg; addMsg(d.msg, 'sys'); });
socket.on('message', (m)=>{ addMsg(m.text, 'other'); socket.emit('seen', { time: getTime() }); });
socket.on('image', (d)=>{ addImage(d.data, 'other'); socket.emit('seen', { time: getTime() }); });
socket.on('voice', (d)=>{ addVoice(d.data, 'other'); socket.emit('seen', { time: getTime() }); });
socket.on('seen', (d)=>{ if(lastMyMsgDiv){ let s = lastMyMsgDiv.querySelector('.seen'); if(s) s.innerText = 'Seen ' + d.time + ' ✓✓'; } });
socket.on('friend-request', (d)=>{
  if(confirm(d.from + ' তোমাকে Friend Request পাঠিয়েছে! Accept করবা?')){
    socket.emit('friend-accept'); saveFriend(d.from); alert(d.from + ' এখন তোমার Friend!');
  }
});
socket.on('friend-accepted', (d)=>{ saveFriend(d.from); alert(d.from + ' তোমার Friend Request Accept করেছে! 🎉'); });
socket.on('warning', (d)=>{ document.getElementById('warnText').innerText = d.msg; addMsg(d.msg, 'sys'); });
socket.on('banned', (d)=>{ document.getElementById('banBox').style.display = 'block'; document.getElementById('banBox').innerText = d.msg; addMsg(d.msg, 'sys'); alert(d.msg); });
socket.on('typing', ()=>{ document.getElementById('typing').style.display = 'block'; });
socket.on('stop-typing', ()=>{ document.getElementById('typing').style.display = 'none'; });
function saveFriend(name){
  let list = JSON.parse(localStorage.getItem('chatme_friends') || '[]');
  if(!list.find(f=>f.name===name)){ list.push({name: name, time: getTime()}); localStorage.setItem('chatme_friends', JSON.stringify(list)); }
  showFriends();
}
function sendFriendRequest(){ socket.emit('friend-request'); addMsg('তুমি Friend Request পাঠিয়েছো 👥', 'sys'); }
function startChat(){
  myName = document.getElementById('myName').value.trim() || 'Stranger';
  document.getElementById('home').style.display = 'none';
  document.getElementById('chatPage').style.display = 'block';
  document.getElementById('msgs').innerHTML = '';
  socket.emit('join', { gender: myGender, name: myName });
}
function goHome(){
  document.getElementById('home').style.display = 'block';
  document.getElementById('chatPage').style.display = 'none';
  showFriends();
}
function addMsg(text, type){
  let div = document.createElement('div');
  div.className = 'msg ' + type; div.innerText = text;
  if(type === 'me'){ let s = document.createElement('div'); s.className = 'seen'; s.innerText = 'Sent ' + getTime() + ' ✓'; div.appendChild(s); lastMyMsgDiv = div; }
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function addImage(data, type){
  let div = document.createElement('div');
  div.className = 'msg ' + type;
  let img = document.createElement('img'); img.src = data; div.appendChild(img);
  if(type === 'me'){ let s = document.createElement('div'); s.className = 'seen'; s.innerText = 'Sent ' + getTime() + ' ✓'; div.appendChild(s); lastMyMsgDiv = div; }
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function addVoice(data, type){
  let div = document.createElement('div');
  div.className = 'msg ' + type;
  let aud = document.createElement('audio'); aud.controls = true; aud.src = data; div.appendChild(aud);
  if(type === 'me'){ let s = document.createElement('div'); s.className = 'seen'; s.innerText = 'Sent ' + getTime() + ' ✓'; div.appendChild(s); lastMyMsgDiv = div; }
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function sendMsg(){
  if(isOffline){ alert('নেট নাই, একটু অপেক্ষা করো...'); return; }
  let inp = document.getElementById('input');
  if(!inp.value.trim()) return;
  addMsg(inp.value, 'me');
  socket.emit('message', { text: inp.value });
  socket.emit('stop-typing'); inp.value = '';
}
function sendPic(input){
  let file = input.files[0]; if(!file) return;
  let reader = new FileReader();
  reader.onload = function(e){ addImage(e.target.result, 'me'); socket.emit('image', { data: e.target.result }); };
  reader.readAsDataURL(file); input.value = '';
}
async function toggleVoice(){
  let btn = document.getElementById('voiceBtn');
  if(!isRecording){
    let stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    mediaRecorder.ondataavailable = e => audioChunks.push(e.data);
    mediaRecorder.onstop = ()=>{
      let blob = new Blob(audioChunks, { type: 'audio/webm' });
      let reader = new FileReader();
      reader.onload = function(e){ addVoice(e.target.result, 'me'); socket.emit('voice', { data: e.target.result }); };
      reader.readAsDataURL(blob);
    };
    mediaRecorder.start(); isRecording = true; btn.innerText = '⏹️'; btn.style.background = 'red';
  } else { mediaRecorder.stop(); isRecording = false; btn.innerText = '🎤'; btn.style.background = '#22c55e'; }
}
function onTyping(){ socket.emit('typing'); setTimeout(()=> socket.emit('stop-typing'), 1000); }
function nextChat(){ document.getElementById('msgs').innerHTML = ''; socket.emit('next'); }