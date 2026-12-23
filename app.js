const BACKEND_URL = "https://chatme-eq4c.onrender.com";
const socket = io(BACKEND_URL);
let myGender = 'boy';
let mediaRecorder = null;
let audioChunks = [];
let isRecording = false;
function selectGender(g){
  myGender = g;
  document.getElementById('boyBtn').classList.toggle('active', g==='boy');
  document.getElementById('girlBtn').classList.toggle('active', g==='girl');
}
socket.on('online-count', (n)=>{
  document.getElementById('onlineCount').innerText = n;
  document.getElementById('onlineCount2').innerText = n;
});
socket.on('matched', (d)=>{ document.getElementById('status').innerText = d.msg; addMsg(d.msg, 'sys'); });
socket.on('waiting', (d)=>{ document.getElementById('status').innerText = d.msg; });
socket.on('partner-left', (d)=>{ document.getElementById('status').innerText = d.msg; addMsg(d.msg, 'sys'); });
socket.on('message', (m)=>{ addMsg(m.text, 'other'); });
socket.on('image', (d)=>{ addImage(d.data, 'other'); });
socket.on('voice', (d)=>{ addVoice(d.data, 'other'); });
socket.on('warning', (d)=>{
  document.getElementById('warnText').innerText = d.msg;
  addMsg(d.msg, 'sys');
});
socket.on('banned', (d)=>{
  document.getElementById('banBox').style.display = 'block';
  document.getElementById('banBox').innerText = d.msg;
  addMsg(d.msg, 'sys');
  alert(d.msg);
});
socket.on('typing', ()=>{ document.getElementById('typing').style.display = 'block'; });
socket.on('stop-typing', ()=>{ document.getElementById('typing').style.display = 'none'; });
function startChat(){
  document.getElementById('home').style.display = 'none';
  document.getElementById('chatPage').style.display = 'block';
  document.getElementById('msgs').innerHTML = '';
  socket.emit('join', { gender: myGender });
}
function goHome(){
  document.getElementById('home').style.display = 'block';
  document.getElementById('chatPage').style.display = 'none';
}
function addMsg(text, type){
  let div = document.createElement('div');
  div.className = 'msg ' + type; div.innerText = text;
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function addImage(data, type){
  let div = document.createElement('div');
  div.className = 'msg ' + type;
  let img = document.createElement('img'); img.src = data;
  div.appendChild(img);
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function addVoice(data, type){
  let div = document.createElement('div');
  div.className = 'msg ' + type;
  let aud = document.createElement('audio'); aud.controls = true; aud.src = data;
  div.appendChild(aud);
  document.getElementById('msgs').appendChild(div);
  document.getElementById('msgs').scrollTop = 99999;
}
function sendMsg(){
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
  } else {
    mediaRecorder.stop(); isRecording = false; btn.innerText = '🎤'; btn.style.background = '#22c55e';
  }
}
function onTyping(){ socket.emit('typing'); setTimeout(()=> socket.emit('stop-typing'), 1000); }
function nextChat(){ document.getElementById('msgs').innerHTML = ''; socket.emit('next'); }