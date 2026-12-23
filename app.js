var BACKEND_URL = "https://chatme-eq4c.onrender.com";
var socket = io(BACKEND_URL, { reconnection: true, reconnectionAttempts: 20, reconnectionDelay: 2000 });
var myGender = 'boy';
var myName = 'Stranger';
var mediaRecorder = null;
var audioChunks = [];
var isRecording = false;
var lastMyMsgDiv = null;
var netTimer = null;
var netLeft = 60;
var isOffline = false;

function getTime(){ return new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); }

function showFriends(){
  var list = JSON.parse(localStorage.getItem('chatme_friends') || '[]');
  var box = document.getElementById('friendList');
  if(!box) return;
  if(list.length === 0){ box.innerHTML = '<b>My Friends (0)</b><p style="font-size:13px">এখনো কোনো Friend নাই।</p>'; }
  else { box.innerHTML = '<b>My Friends (' + list.length + ')</b>' + list.map(function(f){ return '<p>' + f.name + ' - ' + f.time + '</p>'; }).join(''); }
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
  var box = document.getElementById('netBox');
  if(box) box.style.display = 'block';
  clearInterval(netTimer);
  netTimer = setInterval(function(){
    netLeft--;
    var t = document.getElementById('netTimer');
    if(t) t.innerText = netLeft;
    if(netLeft <= 0){ clearInterval(netTimer); hideNetWaiting(); alert('১ মিনিটেও নেট আসলো না'); goHome(); }
  }, 1000);
}

function hideNetWaiting(){
  isOffline = false;
  clearInterval(netTimer);
  var box = document.getElementById('netBox');
  if(box) box.style.display = 'none';
}

window.addEventListener('online', function(){ hideNetWaiting(); if(socket.disconnected) socket.connect(); });
window.addEventListener('offline', function(){ showNetWaiting(); });

socket.on('disconnect', function(reason){ if(reason !== 'io client disconnect') showNetWaiting(); });
socket.on('connect', function(){ hideNetWaiting(); });
socket.on('online-count', function(n){
  document.getElementById('onlineCount').innerText = n;
  document.getElementById('onlineCount2').innerText = n;
});
socket.on('matched', function(d){ document.getElementById('status').innerText = d.partnerName + ' পাওয়া গেছে!'; addMsg(d.msg, 'sys'); });
socket.on('waiting', function(d){ document.getElementById('status').innerText = d.msg; });
socket.on('partner-left', function(d){ document.getElementById('status').innerText = d.msg; addMsg(d.msg, 'sys'); });
socket.on('message', function(m){ addMsg(m.text, 'other'); socket.emit('seen', { time: getTime() }); });
socket.on('image', function(d){ addImage(d.data, 'other'); socket.emit('seen', { time: getTime() }); });
socket.on('voice', function(d){ addVoice(d.data, 'other'); socket.emit('seen', { time: getTime() }); });
socket.on('seen', function(d){
  if(lastMyMsgDiv){ var s = lastMyMsgDiv.querySelector('.seen'); if(s) s.innerText = 'Seen ' + d.time; }
});
socket.on('friend-request', function(d){
  if(confirm(d.from + ' Friend Request পাঠিয়েছে! Accept করবা?')){
    socket.emit('friend-accept'); saveFriend(d.from); alert(d.from + ' এখন তোমার Friend!');
  }
});
socket.on('friend-accepted', function(d){ saveFriend(d.from); alert(d.from + ' Accept করেছে!'); });
socket.on('warning', function(d){ document.getElementById('warnText').innerText = d.msg; addMsg(d.msg, 'sys'); });
socket.on('banned', function(d){ document.getElementById('banBox').style.display = 'block'; document.getElementById('banBox').innerText = d.msg; alert(d.msg); });
socket.on('typing', function(){ document.getElementById('typing').style.display = 'block'; });
socket.on('stop-typing', function(){ document.getElementById('typing').style.display = 'none'; });

function saveFriend(name){
  var list = JSON.parse(localStorage.getItem('chatme_friends') || '[]');
  var found = false;
  for(var i=0;i<list.length;i++){ if(list[i].name===name) found=true; }
  if(!found){ list.push({name: name, time: getTime()}); localStorage.setItem('chatme_friends', JSON.stringify(list)); }
  showFriends();
}
function sendFriendRequest(){ socket.emit('friend-request'); addMsg('তুমি Friend Request পাঠিয়েছো', 'sys'); }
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
  var div = document.createElement('div');
  div.className = 'msg ' + type; div.innerText = text;
  if(type === 'me'){ var s = document.createElement('div'); s.className = 'seen'; s.innerText = 'Sent ' + getTime(); div.appendChild(s); lastMyMsgDiv = div; }
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function addImage(data, type){
  var div = document.createElement('div');
  div.className = 'msg ' + type;
  var img = document.createElement('img'); img.src = data; div.appendChild(img);
  if(type === 'me'){ var s = document.createElement('div'); s.className = 'seen'; s.innerText = 'Sent ' + getTime(); div.appendChild(s); lastMyMsgDiv = div; }
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function addVoice(data, type){
  var div = document.createElement('div');
  div.className = 'msg ' + type;
  var aud = document.createElement('audio'); aud.controls = true; aud.src = data; div.appendChild(aud);
  if(type === 'me'){ var s = document.createElement('div'); s.className = 'seen'; s.innerText = 'Sent ' + getTime(); div.appendChild(s); lastMyMsgDiv = div; }
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function sendMsg(){
  if(isOffline){ alert('নেট নাই, একটু অপেক্ষা করো...'); return; }
  var inp = document.getElementById('input');
  if(!inp.value.trim()) return;
  addMsg(inp.value, 'me');
  socket.emit('message', { text: inp.value });
  socket.emit('stop-typing'); inp.value = '';
}
function sendPic(input){
  var file = input.files[0]; if(!file) return;
  var reader = new FileReader();
  reader.onload = function(e){ addImage(e.target.result, 'me'); socket.emit('image', { data: e.target.result }); };
  reader.readAsDataURL(file); input.value = '';
}
async function toggleVoice(){
  var btn = document.getElementById('voiceBtn');
  if(!isRecording){
    var stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    mediaRecorder.ondataavailable = function(e){ audioChunks.push(e.data); };
    mediaRecorder.onstop = function(){
      var blob = new Blob(audioChunks, { type: 'audio/webm' });
      var reader = new FileReader();
      reader.onload = function(e){ addVoice(e.target.result, 'me'); socket.emit('voice', { data: e.target.result }); };
      reader.readAsDataURL(blob);
    };
    mediaRecorder.start(); isRecording = true; btn.innerText = 'Stop'; btn.style.background = 'red';
  } else { mediaRecorder.stop(); isRecording = false; btn.innerText = 'Mic'; btn.style.background = '#3b82f6'; }
}
function onTyping(){ socket.emit('typing'); setTimeout(function(){ socket.emit('stop-typing'); }, 1000); }
function nextChat(){ document.getElementById('msgs').innerHTML = ''; socket.emit('next'); }