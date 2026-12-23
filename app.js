const BACKEND_URL = "https://chatme-eq4c.onrender.com";
const socket = io(BACKEND_URL);
let myGender = 'boy';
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
  reader.onload = function(e){
    addImage(e.target.result, 'me');
    socket.emit('image', { data: e.target.result });
  };
  reader.readAsDataURL(file); input.value = '';
}
function onTyping(){ socket.emit('typing'); setTimeout(()=> socket.emit('stop-typing'), 1000); }
function nextChat(){ document.getElementById('msgs').innerHTML = ''; socket.emit('next'); }
