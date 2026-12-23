var BACKEND_URL = "https://chatme-eq4c.onrender.com";
var socket = null;
try {
  if(typeof io !== 'undefined'){
    socket = io(BACKEND_URL, { reconnection: true, reconnectionAttempts: 20, reconnectionDelay: 2000 });
  }
} catch(e){ console.log('Socket error', e); socket = null; }
if(!socket){
  socket = { emit: function(){}, on: function(){}, disconnected: true, connect: function(){ location.reload(); } };
}
var myGender = window.myGender || 'boy';
var myName = 'Stranger';
var myDeviceId = localStorage.getItem('chatme_device') || 'dev_' + Date.now() + '_' + Math.floor(Math.random()*99999);
localStorage.setItem('chatme_device', myDeviceId);
var mediaRecorder = null;
var audioChunks = [];
var isRecording = false;
var lastMyMsgDiv = null;
var netTimer = null;
var netLeft = 60;
var isOffline = false;
var currentPartner = 'Stranger';
var pendingPicData = null;
var pendingVoiceData = null;
var pendingFriendName = '';
var recInterval = null;
var recSeconds = 0;
var saveEnabled = false;
var isFriendNow = false;
var currentChatMessages = [];
var isNexting = false;

function getTime(){ return new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); }
function toggleSaveChat(){
  saveEnabled = !saveEnabled;
  var btn = document.getElementById('saveBtn');
  if(saveEnabled){
    btn.innerText = '💾 Save: ON'; btn.style.background = '#22c55e'; btn.style.color = 'white';
    currentChatMessages.forEach(function(m){ saveToStorage(m); });
    alert('Save ON! এখন থেকে এই চ্যাট সেভ হবে।');
  } else {
    btn.innerText = '💾 Save: OFF'; btn.style.background = '#eee'; btn.style.color = 'black';
  }
}
function saveToStorage(m){
  var all = JSON.parse(localStorage.getItem('chatme_saved_chats') || '[]');
  all.push({ partner: currentPartner, who: m.who, text: m.text, time: m.time, date: new Date().toLocaleDateString(), isFriend: isFriendNow });
  if(all.length > 1000) all = all.slice(-1000);
  localStorage.setItem('chatme_saved_chats', JSON.stringify(all));
}
function recordMessage(who, text){
  var m = { who: who, text: text, time: getTime() };
  currentChatMessages.push(m);
  if(saveEnabled || isFriendNow){ saveToStorage(m); }
}
function makeFriendPermanent(friendName){
  currentChatMessages.forEach(function(m){ saveToStorage(m); });
  var list = JSON.parse(localStorage.getItem('chatme_friends') || '[]');
  var found = false;
  for(var i=0;i<list.length;i++){ if(list[i].name===friendName) found=true; }
  if(!found){ list.push({name: friendName, time: getTime()}); localStorage.setItem('chatme_friends', JSON.stringify(list)); }
  showFriends();
  isFriendNow = true;
}
function clearTempIfNotFriend(){
  currentChatMessages = [];
  saveEnabled = false; isFriendNow = false;
  var btn = document.getElementById('saveBtn');
  if(btn){ btn.innerText = '💾 Save: OFF'; btn.style.background = '#eee'; btn.style.color = 'black'; }
}
function showHistory(){
  var box = document.getElementById('historyList');
  var all = JSON.parse(localStorage.getItem('chatme_saved_chats') || '[]');
  if(box.style.display === 'block'){ box.style.display='none'; return; }
  box.style.display='block';
  if(all.length===0){ box.innerHTML='<b>📂 Saved / Friend Chat (0)</b><p>কোনো সেভ করা চ্যাট নাই। Save ON করলে বা Friend হলে এখানে থাকবে।</p>'; return; }
  var html = '<b>📂 Saved / Friend Chat ('+all.length+')</b><br><br>';
  all.slice(-100).forEach(function(c){
    var tag = c.isFriend ? '💛 Friend' : '💾 Saved';
    html += '<p style="font-size:13px"><b>'+c.who+':</b> '+c.text+' <span style="opacity:0.7">('+c.partner+' • '+c.time+' • '+tag+')</span></p>';
  });
  html += '<button onclick="clearHistory()">🗑️ সব সেভ করা চ্যাট ডিলিট করো</button>';
  box.innerHTML = html;
}
function clearHistory(){ if(confirm('সব সেভ করা চ্যাট ডিলিট করবা? Friend Chat ও মুছে যাবে!')){ localStorage.removeItem('chatme_saved_chats'); showHistory(); showHistory(); } }
function showFriends(){
  var list = JSON.parse(localStorage.getItem('chatme_friends') || '[]');
  var box = document.getElementById('friendList');
  if(!box) return;
  if(list.length === 0){ box.innerHTML = '<b>👥 My Friends (0)</b><p style="font-size:13px">এখনো কোনো Friend নাই।</p>'; }
  else { box.innerHTML = '<b>👥 My Friends (' + list.length + ')</b>' + list.map(function(f){ return '<p>💛 ' + f.name + ' - ' + f.time + '</p>'; }).join(''); }
}
showFriends();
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
function hideNetWaiting(){ isOffline=false; clearInterval(netTimer); var box=document.getElementById('netBox'); if(box) box.style.display='none'; }
window.addEventListener('online', function(){ hideNetWaiting(); if(socket.disconnected) socket.connect(); });
window.addEventListener('offline', function(){ showNetWaiting(); });
socket.on('disconnect', function(reason){ if(reason !== 'io client disconnect') showNetWaiting(); });
socket.on('connect', function(){ hideNetWaiting(); });
socket.on('online-count', function(n){ var a=document.getElementById('onlineCount'); if(a) a.innerText=n; var b=document.getElementById('onlineCount2'); if(b) b.innerText=n; });
socket.on('matched', function(d){
  currentPartner=d.partnerName;
  currentChatMessages=[]; saveEnabled=false; isFriendNow=false; isNexting=false;
  var btn=document.querySelector('.next-btn2'); if(btn){ btn.innerText='⏭️ Next'; btn.disabled=false; }
  var saveBtn=document.getElementById('saveBtn'); if(saveBtn){ saveBtn.innerText='💾 Save: OFF'; saveBtn.style.background='#eee'; saveBtn.style.color='black'; }
  document.getElementById('status').innerText=d.partnerName+' পাওয়া গেছে! 💜';
  addMsg(d.msg,'sys');
});
socket.on('waiting', function(d){ document.getElementById('status').innerText=d.msg+' ⏳'; });
socket.on('partner-left', function(d){ document.getElementById('status').innerText=d.msg; addMsg(d.msg,'sys'); });
socket.on('message', function(m){ addMsg(m.text,'other'); recordMessage('Stranger', m.text); socket.emit('seen',{time:getTime()}); });
socket.on('image', function(d){ addImage(d.data,'other'); recordMessage('Stranger','📷 ছবি পাঠিয়েছে'); socket.emit('seen',{time:getTime()}); });
socket.on('voice', function(d){ addVoice(d.data,'other'); recordMessage('Stranger','🎤 ভয়েস পাঠিয়েছে'); socket.emit('seen',{time:getTime()}); });
socket.on('seen', function(d){ if(lastMyMsgDiv){ var s=lastMyMsgDiv.querySelector('.seen'); if(s) s.innerText='Seen '+d.time; } });
socket.on('friend-request', function(d){
  pendingFriendName = d.from;
  document.getElementById('friendReqText').innerText = d.from + ' Friend Request পাঠিয়েছে!';
  document.getElementById('friendReqBox').style.display = 'flex';
});
socket.on('friend-accepted', function(d){
  makeFriendPermanent(d.from);
  alert(d.from+' Accept করেছে! 💛 এখন থেকে সব মেসেজ থেকে যাবে, কিছুই মুছবে না।');
});
socket.on('warning', function(d){ document.getElementById('warnText').innerText=d.msg; addMsg(d.msg,'sys'); });
socket.on('banned', function(d){ document.getElementById('banBox').style.display='block'; document.getElementById('banBox').innerText=d.msg; alert(d.msg); });
socket.on('typing', function(){ document.getElementById('typing').style.display='block'; });
socket.on('stop-typing', function(){ document.getElementById('typing').style.display='none'; });
function acceptFriend(){
  document.getElementById('friendReqBox').style.display = 'none';
  socket.emit('friend-accept');
  makeFriendPermanent(pendingFriendName);
  alert(pendingFriendName + ' এখন তোমার Friend! 💛 আগের সব মেসেজ সহ সব থেকে যাবে।');
}
function declineFriend(){
  document.getElementById('friendReqBox').style.display = 'none';
  addMsg('তুমি Friend Request Decline করছো', 'sys');
}
function saveFriend(name){ makeFriendPermanent(name); }
function sendFriendRequest(){ socket.emit('friend-request'); addMsg('তুমি Friend Request পাঠিয়েছো','sys'); }
function startChat(){
  myGender = window.myGender || myGender;
  myName = document.getElementById('myName').value.trim() || 'Stranger';
  document.getElementById('home').style.display='none';
  document.getElementById('chatPage').style.display='block';
  document.getElementById('msgs').innerHTML='';
  currentChatMessages=[]; saveEnabled=false; isFriendNow=false; isNexting=false;
  document.getElementById('status').innerText = 'সার্ভারের সাথে কানেক্ট হচ্ছে... একটু wait করো ⏳';
  if(socket.disconnected){
    socket.connect();
    var waitTimer = setInterval(function(){
      if(!socket.disconnected){
        clearInterval(waitTimer);
        socket.emit('join', { gender: myGender, name: myName, deviceId: myDeviceId });
        document.getElementById('status').innerText = 'Stranger খুঁজছি...';
      }
    }, 1000);
    setTimeout(function(){ clearInterval(waitTimer); }, 60000);
  } else {
    socket.emit('join', { gender: myGender, name: myName, deviceId: myDeviceId });
  }
}
window.realStartChat = startChat;
function goHome(){
  clearTempIfNotFriend();
  document.getElementById('home').style.display='block';
  document.getElementById('chatPage').style.display='none';
  showFriends();
}
function addMsg(text, type){
  var div=document.createElement('div'); div.className='msg '+type; div.innerText=text;
  if(type==='me'){ var s=document.createElement('div'); s.className='seen'; s.innerText='Sent '+getTime(); div.appendChild(s); lastMyMsgDiv=div; }
  document.getElementById('msgs').appendChild(div); document.getElementById('msgs').scrollTop=99999;
}
function addImage(data, type){
  var div=document.createElement('div'); div.className='msg '+type;
  var img=document.createElement('img'); img.src=data; div.appendChild(img);
  if(type==='me'){ var s=document.createElement('div'); s.className='seen'; s.innerText='Sent '+getTime(); div.appendChild(s); lastMyMsgDiv=div; }
  document.getElementById('msgs').appendChild(div); document.getElementById('msgs').scrollTop=99999;
}
function addVoice(data, type){
  var div=document.createElement('div'); div.className='msg '+type;
  var aud=document.createElement('audio'); aud.controls=true; aud.src=data; div.appendChild(aud);
  if(type==='me'){ var s=document.createElement('div'); s.className='seen'; s.innerText='Sent '+getTime(); div.appendChild(s); lastMyMsgDiv=div; }
  document.getElementById('msgs').appendChild(div); document.getElementById('msgs').scrollTop=99999;
}
function sendMsg(){
  if(isOffline){ alert('নেট নাই, একটু অপেক্ষা করো...'); return; }
  var inp=document.getElementById('input'); if(!inp.value.trim()) return;
  addMsg(inp.value,'me'); recordMessage('তুমি', inp.value);
  socket.emit('message',{text: inp.value});
  socket.emit('stop-typing'); inp.value='';
}
function sendPic(input){
  var file=input.files[0]; if(!file) return;
  var reader=new FileReader();
  reader.onload=function(e){
    pendingPicData=e.target.result;
    document.getElementById('previewImg').src=pendingPicData;
    document.getElementById('picPreviewBox').style.display='flex';
  };
  reader.readAsDataURL(file); input.value='';
}
function confirmSendPic(){
  if(!pendingPicData) return;
  addImage(pendingPicData,'me'); recordMessage('তুমি','📷 ছবি পাঠিয়েছো');
  socket.emit('image',{data:[STRIPPED]
  pendingPicData=null;
  document.getElementById('picPreviewBox').style.display='none';
}
function cancelPic(){ pendingPicData=null; document.getElementById('picPreviewBox').style.display='none'; }
async function toggleVoice(){
  var btn=document.getElementById('voiceBtn');
  if(!isRecording){
    try { var stream=await navigator.mediaDevices.getUserMedia({audio:true}); }
    catch(e){ alert('Mic পারমিশন দাও! ব্রাউজারে Mic Allow চাপো।'); return; }
    var mime='audio/webm';
    if(window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/mp4')) mime='audio/mp4';
    else if(window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mime='audio/webm;codecs=opus';
    mediaRecorder=new MediaRecorder(stream,{mimeType:mime});
    audioChunks=[];
    mediaRecorder.ondataavailable=function(e){ if(e.data.size>0) audioChunks.push(e.data); };
    mediaRecorder.onstop=function(){
      stream.getTracks().forEach(function(t){ t.stop(); });
      clearInterval(recInterval);
      document.getElementById('recordingBox').style.display='none';
      if(audioChunks.length===0){ alert('ভয়েস রেকর্ড হয় নাই, আবার চেষ্টা করো'); return; }
      var blob=new Blob(audioChunks,{type:mime});
      var reader=new FileReader();
      reader.onload=function(e){
        pendingVoiceData=e.target.result;
        document.getElementById('previewAudio').src=pendingVoiceData;
        document.getElementById('voiceTime').innerText=recSeconds+'s এর ভয়েস';
        document.getElementById('voicePreviewBox').style.display='flex';
      };
      reader.readAsDataURL(blob);
    };
    mediaRecorder.start(); isRecording=true; recSeconds=0;
    btn.innerText='⏹️'; btn.style.background='red';
    document.getElementById('recordingBox').style.display='block';
    recInterval=setInterval(function(){
      recSeconds++;
      document.getElementById('recTime').innerText=recSeconds+'s';
      if(recSeconds>=60){ toggleVoice(); }
    },1000);
  } else {
    try{ mediaRecorder.stop(); }catch(e){}
    isRecording=false; btn.innerText='🎤'; btn.style.background='#3b82f6';
  }
}
function confirmSendVoice(){
  if(!pendingVoiceData) return;
  addVoice(pendingVoiceData,'me'); recordMessage('তুমি','🎤 ভয়েস পাঠিয়েছো');
  socket.emit('voice',{data:[STRIPPED]
  pendingVoiceData=null;
  document.getElementById('voicePreviewBox').style.display='none';
}
function cancelVoice(){ pendingVoiceData=null; document.getElementById('voicePreviewBox').style.display='none'; }
function onTyping(){ socket.emit('typing'); setTimeout(function(){ socket.emit('stop-typing'); }, 1000); }
function nextChat(){
  if(isNexting){ return; }
  isNexting = true;
  var btn = document.querySelector('.next-btn2');
  if(btn){ btn.innerText = '⏳ খুঁজছি...'; btn.disabled = true; }
  if(!isFriendNow && !saveEnabled){ addMsg('⚠️ Next করছো, এই চ্যাট মুছে যাবে (Friend না)', 'sys'); }
  clearTempIfNotFriend();
  document.getElementById('msgs').innerHTML = '';
  document.getElementById('status').innerText = 'নতুন Stranger খুঁজছি... ⏳';
  document.getElementById('typing').style.display = 'none';
  socket.emit('next');
  setTimeout(function(){
    if(document.getElementById('status').innerText.indexOf('খুঁজছি') !== -1){
      socket.emit('join', { gender: myGender, name: myName, deviceId: myDeviceId });
    }
    isNexting = false;
    if(btn){ btn.innerText = '⏭️ Next'; btn.disabled = false; }
  }, 1500);
}