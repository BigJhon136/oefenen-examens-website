(function(){
var head=window.chatHeadEl||null;
var btnA=el("button","btn ghost","📞"),btnV=el("button","btn ghost","📹");
btnA.type="button";btnV.type="button";
btnA.title="Bellen";btnV.title="Video bellen";
btnA.setAttribute("aria-label","Bellen");btnV.setAttribute("aria-label","Video bellen");
btnA.hidden=true;btnV.hidden=true;
if(head){head.insertBefore(btnA,head.lastChild);head.insertBefore(btnV,head.lastChild)}
window.callBtns=function(on){btnA.hidden=!on;btnV.hidden=!on};

var panel=el("div","callpanel");panel.hidden=true;
var card=el("div","callcard");
var head2=el("div","callhead");
var title=el("b","calltitle","");
var closeB=el("button","callx","\u2715 Ophangen");closeB.type="button";closeB.title="Ophangen";closeB.setAttribute("aria-label","Ophangen");
head2.appendChild(title);head2.appendChild(closeB);
var status=el("div","hint callstatus","Verbinden…");
var grid=el("div","callgrid");
var localV=document.createElement("video");localV.className="calllocal";localV.autoplay=true;localV.muted=true;localV.playsInline=true;localV.setAttribute("playsinline","");
var stage=el("div","callstage");
var tapEl=el("div","calltap","Klik om het beeld te starten");tapEl.hidden=true;
var row=el("div","row callrow");
var smallB=el("button","btn ghost","Kleiner");smallB.type="button";
var muteB=el("button","btn ghost","🔇 Geluid uit");muteB.type="button";
var hangB=el("button","btn","Ophangen");hangB.type="button";
row.appendChild(smallB);row.appendChild(muteB);row.appendChild(hangB);
stage.appendChild(grid);stage.appendChild(tapEl);stage.appendChild(localV);
card.appendChild(head2);card.appendChild(status);card.appendChild(stage);card.appendChild(row);
panel.appendChild(card);document.body.appendChild(panel);

var popEl=el("div","callpopwrap");popEl.hidden=true;
var popCard=el("div","callpop");
var popTitle=el("b","",""),popSub=el("div","hint","");
var popRow=el("div","row");
var yesB=el("button","btn","Aannemen");yesB.type="button";
var noB=el("button","btn ghost","Weigeren");noB.type="button";
popRow.appendChild(yesB);popRow.appendChild(noB);
popCard.appendChild(popTitle);popCard.appendChild(popSub);popCard.appendChild(popRow);
popEl.appendChild(popCard);document.body.appendChild(popEl);

var localStream=null,peers={},ctx=null,pollT=null,popJob=null,muted=false,starting=false,myId="",dismissed={};
var smallPref=false;try{smallPref=localStorage.getItem("oefen-callsmall")==="1"}catch(e){}
function setSmall(on){
smallPref=on;
panel.classList.toggle("small",on);
smallB.textContent=on?"Groter":"Kleiner";
smallB.title=on?"Laat de oproep weer groot zien":"Maak de oproep klein, zodat je verder kunt werken";
try{localStorage.setItem("oefen-callsmall",on?"1":"0")}catch(e){}}

function failText(e){
if(e&&e.name==="NotAllowedError")return "Je moet de microfoon en de camera toestaan. Klik op Toestaan in de melding van je browser.";
if(e&&e.name==="NotFoundError")return "Er is geen microfoon of camera gevonden.";
return "Bellen lukt niet in deze browser."}
function play(v){
var q=v.play();
if(!q||!q.then)return;
q.then(function(){try{delete v.dataset.needtap}catch(e){}}).catch(function(){
if(!v.srcObject)return;
v.dataset.needtap="1";
if(ctx)status.textContent="Druk op het scherm om het beeld te starten."})}
function layout(){grid.className="callgrid"+(Object.keys(peers).length>1?" multi":"")}
function myIdLoad(cb){if(myId){cb(myId);return}if(window.chatMeId){myId=window.chatMeId;cb(myId);return}chatCall("/api/social/state").then(function(j){myId=(j.me&&j.me.id)||"";cb(myId)}).catch(function(){cb("")})}

function openPanel(kind,name){
panel.hidden=false;title.textContent=name;status.textContent="Verbinden…";
Object.keys(peers).forEach(function(k){var p=peers[k];try{p.pc.close()}catch(e){};if(p.video.parentNode)p.video.parentNode.removeChild(p.video)});
peers={};grid.innerHTML="";grid.className="callgrid";
localV.style.display=kind==="video"?"":"none";localV.srcObject=null;
setSmall(smallPref)}
function closeAll(){
stopPre();
Object.keys(peers).forEach(function(k){var p=peers[k];try{p.pc.close()}catch(e){};if(p.video.parentNode)p.video.parentNode.removeChild(p.video)});
peers={};
if(localStream){localStream.getTracks().forEach(function(t){try{t.stop()}catch(e){}});localStream=null}
localV.srcObject=null;
if(pollT){clearInterval(pollT);pollT=null}
panel.hidden=true;popEl.hidden=true;popJob=null;ctx=null;starting=false;muted=false;
muteB.textContent="🔇 Geluid uit";status.textContent="Verbinden…";grid.innerHTML="";grid.className="callgrid"}
function endRow(id){
chatCall("/api/call/end",{method:"POST",body:{id:id}}).catch(function(){
setTimeout(function(){chatCall("/api/call/end",{method:"POST",body:{id:id}}).catch(function(){})},1200)})}
function hang(){
var ids=[],g=ctx&&ctx.mode==="group"?ctx.gid:"";
Object.keys(peers).forEach(function(k){if(peers[k].rowId)ids.push(peers[k].rowId)});
closeAll();
ids.forEach(function(id){dismissed[id]=Date.now();endRow(id)});
if(g){dismissed[g]=Date.now();chatCall("/api/call/group/leave",{method:"POST",body:{gid:g}}).catch(function(){})}}
window.callHang=hang;

function getMedia(kind){
var md=navigator.mediaDevices;
if(!md||!md.getUserMedia)return Promise.reject(new Error("no_media"));
if(kind!=="video")return md.getUserMedia({audio:true});
return md.getUserMedia({audio:true,video:{width:{ideal:1280},height:{ideal:720}}}).catch(function(e){
if(e&&(e.name==="OverconstrainedError"||e.name==="NotFoundError"))return md.getUserMedia({audio:true,video:true});
throw e})}

var preStream=null,preKind="",preTried=0;
function prewarm(kind){
if(preStream||!kind||ctx||starting)return;
if(Date.now()-preTried<60000)return;
preTried=Date.now();
takeMedia(kind).then(function(s){if(ctx||starting){s.getTracks().forEach(function(t){try{t.stop()}catch(e){}});return}preStream=s;preKind=kind}).catch(function(){})}
function takeMedia(kind){
if(preStream&&preKind===kind){var s=preStream;preStream=null;return Promise.resolve(s)}
if(preStream){preStream.getTracks().forEach(function(t){try{t.stop()}catch(e){}});preStream=null}
return getMedia(kind)}
var ICE={"iceServers":[
{urls:"stun:stun.l.google.com:19302"},
{urls:"stun:stun1.l.google.com:19302"},
{urls:"stun:stun.cloudflare.com:3478"}
],"iceCandidatePoolSize":4};
function sendIce(rowId,c){chatCall("/api/call/ice",{method:"POST",body:{id:rowId,ice:JSON.stringify(c)}}).catch(function(){})}
function flushIce(p){
if(!p.rowId)return;
var list=p.pending;p.pending=[];
for(var i=0;i<list.length;i++)sendIce(p.rowId,list[i])}
function peerFor(id,name){
var p=peers[id];if(p)return p;
var v=document.createElement("video");v.autoplay=true;v.playsInline=true;v.setAttribute("playsinline","");v.className="callv";
if(ctx&&ctx.kind!=="video")v.style.display="none";
grid.appendChild(v);
var pc=new RTCPeerConnection(ICE);
p=peers[id]={id:id,name:name,pc:pc,video:v,iceGot:0,rowId:null,offering:false,pending:[]};
pc.onicecandidate=function(e){
if(!e||!e.candidate)return;
if(p.rowId)sendIce(p.rowId,e.candidate);else p.pending.push(e.candidate)};
pc.ontrack=function(e){
if(e.streams&&e.streams[0]&&v.srcObject!==e.streams[0]){v.srcObject=e.streams[0];play(v)}};
pc.onconnectionstatechange=function(){
if(pc.connectionState==="connected")status.textContent="Verbonden";
else if(pc.connectionState==="failed"){status.textContent="De verbinding lukt niet. Probeer opnieuw.";try{pc.restartIce()}catch(e){}}};
if(localStream)localStream.getTracks().forEach(function(t){try{pc.addTrack(t,localStream)}catch(e){}});
layout();return p}

function drain(p,r){
var ice=r.ice||[];
while(p.iceGot<ice.length){var raw=ice[p.iceGot];p.iceGot++;try{p.pc.addIceCandidate(JSON.parse(raw)).catch(function(){})}catch(e){}}}

function offerTo(id,name,gid){
var p=peerFor(id,name);
if(p.offering||p.rowId)return;
p.offering=true;
p.pc.createOffer().then(function(o){return p.pc.setLocalDescription(o)}).then(function(){
var body={to:id,kind:ctx.kind,offer:JSON.stringify(p.pc.localDescription)};
if(gid)body.gid=gid;
return chatCall("/api/call/start",{method:"POST",body:body})}).then(function(j){
p.rowId=j.id;p.offering=false;flushIce(p)}).catch(function(){p.offering=false})}

function answerRow(r){
var p=peerFor(r.other,r.name);
if(p.rowId)return;
p.rowId=r.id;
p.pc.setRemoteDescription(JSON.parse(r.offer)).then(function(){return p.pc.createAnswer()}).then(function(a){return p.pc.setLocalDescription(a)}).then(function(){
return chatCall("/api/call/accept",{method:"POST",body:{id:r.id,answer:JSON.stringify(p.pc.localDescription)}})}).then(function(){flushIce(p)}).catch(function(){})}

function startOne(kind,who){
if(ctx||starting)return;
starting=true;
myIdLoad(function(){
ctx={mode:"one",kind:kind,title:who.name,other:who.id,gid:"",started:Date.now()};
openPanel(kind,who.name);
takeMedia(kind).then(function(s){
localStream=s;localV.srcObject=s;play(localV);
offerTo(who.id,who.name,"");pollStart();starting=false}).catch(function(e){
starting=false;status.textContent=failText(e);setTimeout(function(){if(!Object.keys(peers).length)closeAll()},4500)})})}

function startGroup(kind,g){
if(ctx||starting)return;
starting=true;
myIdLoad(function(){
ctx={mode:"group",kind:kind,title:g.name||"Groep",gid:g.id,started:Date.now()};
openPanel(kind,g.name||"Groep");
takeMedia(kind).then(function(s){
localStream=s;localV.srcObject=s;play(localV);
return chatCall("/api/call/group/start",{method:"POST",body:{gid:g.id,kind:kind}})}).then(function(){
starting=false;pollStart()}).catch(function(e){
starting=false;status.textContent=failText(e);setTimeout(closeAll,4500)})})}

function acceptOne(){
var job=popJob;if(!job||ctx||job.type!=="one")return;
popEl.hidden=true;popJob=null;starting=true;
myIdLoad(function(){
ctx={mode:"one",kind:job.kind,title:job.name,other:job.other,gid:"",started:Date.now()};
openPanel(job.kind,job.name);
takeMedia(job.kind).then(function(s){
localStream=s;localV.srcObject=s;play(localV);
var p=peerFor(job.other,job.name);p.rowId=job.id;
return p.pc.setRemoteDescription(JSON.parse(job.offer)).then(function(){return p.pc.createAnswer()}).then(function(a){return p.pc.setLocalDescription(a)}).then(function(){
return chatCall("/api/call/accept",{method:"POST",body:{id:job.id,answer:JSON.stringify(p.pc.localDescription)}})}).then(function(){flushIce(p)})}).then(function(){
starting=false;pollStart()}).catch(function(e){
starting=false;status.textContent=failText(e);setTimeout(hang,4500)})})}

function acceptGroup(){
var job=popJob;if(!job||ctx||job.type!=="group")return;
popEl.hidden=true;popJob=null;starting=true;
myIdLoad(function(){
ctx={mode:"group",kind:job.kind,title:job.name,gid:job.gid,started:Date.now()};
openPanel(job.kind,job.name);
takeMedia(job.kind).then(function(s){
localStream=s;localV.srcObject=s;play(localV);
return chatCall("/api/call/group/join",{method:"POST",body:{gid:job.gid}})}).then(function(){
starting=false;pollStart()}).catch(function(e){
starting=false;status.textContent=failText(e);setTimeout(hang,4500)})})}

function stopPre(){if(preStream){preStream.getTracks().forEach(function(t){try{t.stop()}catch(e){}});preStream=null}}
function decline(){
var job=popJob;popEl.hidden=true;popJob=null;stopPre();
if(!job)return;
if(job.type==="one")chatCall("/api/call/end",{method:"POST",body:{id:job.id}}).catch(function(){});
else {dismissed[job.gid]=Date.now();chatCall("/api/call/group/leave",{method:"POST",body:{gid:job.gid}}).catch(function(){})}}

function showPopOne(c){
if(dismissed[c.id])return;
prewarm(c.kind);
popJob={type:"one",id:c.id,kind:c.kind,name:c.name,other:c.other,offer:c.offer};
popTitle.textContent=c.name+" belt";
popSub.textContent=c.kind==="video"?"Videobellen":"Bellen";
popEl.hidden=false}
function showPopGroup(g){
if(dismissed[g.gid])return;
prewarm(g.kind);
popJob={type:"group",gid:g.gid,kind:g.kind,name:g.name||"de groep",host:g.host,hostName:g.hostName};
if(g.gid==="public"){
popTitle.textContent=(g.hostName||"Iemand")+" belt in de publieke chat";
popSub.textContent="Public chat · "+(g.kind==="video"?"Videobellen":"Bellen")
}else{
popTitle.textContent=(g.hostName||"Iemand")+" belt de groep";
popSub.textContent=(g.name?g.name+" · ":"")+(g.kind==="video"?"Videobellen":"Bellen")}
popEl.hidden=false}

function handle(j){
var calls=j.calls||[],groups=j.groups||[],i,g;
if(!ctx){
var one=null,ginc=null;
for(i=0;i<calls.length;i++)if(!calls[i].gid&&calls[i].incoming&&calls[i].offer){one=calls[i];break}
for(i=0;i<groups.length;i++){g=groups[i];if(!g.joined&&g.status==="ring"&&g.host!==myId){ginc=g;break}}
if(one&&!chatOff())showPopOne(one);
else if(ginc&&!chatOff())showPopGroup(ginc);
else {popEl.hidden=true;popJob=null}
for(var d in dismissed){var live=false;for(i=0;i<groups.length;i++)if(groups[i].gid===d)live=true;for(i=0;i<calls.length;i++)if(calls[i].id===d)live=true;if(!live)delete dismissed[d]}
return}
calls.forEach(function(r){
var p;
if(ctx.mode==="one"){
if(r.gid)return;
p=peers[r.other];
if(!p)return;
if(r.answer&&!p.pc.remoteDescription){try{p.pc.setRemoteDescription(JSON.parse(r.answer)).catch(function(){})}catch(e){}}
if(!p.pc.remoteDescription)return;
drain(p,r);
return}
if(r.gid!==ctx.gid)return;
if(r.incoming&&r.offer&&!peers[r.other]){answerRow(r);return}
p=peers[r.other];if(!p)return;
if(r.answer&&!p.pc.remoteDescription){try{p.pc.setRemoteDescription(JSON.parse(r.answer)).catch(function(){})}catch(e){}}
if(!p.pc.remoteDescription)return;
drain(p,r)});
if(ctx.mode==="group"){
g=null;
for(i=0;i<groups.length;i++)if(groups[i].gid===ctx.gid)g=groups[i];
if(!g||!g.joined){status.textContent="De oproep is gestopt.";setTimeout(hang,800);return}
(g.members||[]).forEach(function(m){
if(!m||!m.id||m.id===myId||peers[m.id])return;
if(String(myId)<String(m.id))offerTo(m.id,m.name,ctx.gid)})}}

var pollBusy=false;
function pollStart(){if(!ctx){return}if(pollT){clearInterval(pollT)}pollT=setInterval(pollOnce,700);pollOnce()}
function pollOnce(){
if(pollBusy||!chatToken())return;
pollBusy=true;
function done(){pollBusy=false}
chatCall("/api/call/state").then(handle).then(done,done)}

function startCall(kind){
if(ctx||starting)return;
if(window.chatSel)startOne(kind,window.chatSel);
else if(window.chatG)startGroup(kind,window.chatG);
else if(window.chatPub)startGroup(kind,{id:"public",name:"Public chat"})}

smallB.onclick=function(){setSmall(!smallPref)};
btnA.onclick=function(){startCall("audio")};
btnV.onclick=function(){startCall("video")};
hangB.onclick=hang;
closeB.onclick=function(){hang()};
document.addEventListener("keydown",function(e){if((e.key==="Escape"||e.key==="Esc")&&!panel.hidden){e.preventDefault();hang()}});
yesB.onclick=function(){if(popJob&&popJob.type==="group")acceptGroup();else acceptOne()};
noB.onclick=decline;
muteB.onclick=function(){
if(!localStream)return;
muted=!muted;
localStream.getAudioTracks().forEach(function(t){t.enabled=!muted});
muteB.textContent=muted?"🔊 Geluid aan":"🔇 Geluid uit"};
function playAll(){Object.keys(peers).forEach(function(k){play(peers[k].video)});play(localV)}
panel.onclick=playAll;
tapEl.onclick=function(e){e.stopPropagation();playAll();tapEl.hidden=true};

var idleTick=0;
setInterval(function(){
if(chatOff()||!chatToken()||document.hidden||ctx)return;
idleTick++;
var cp=document.getElementById("chatp");
if(cp&&cp.hidden&&idleTick%3!==0)return;
chatCall("/api/call/state").then(handle).catch(function(){})},3500);
document.addEventListener("visibilitychange",function(){
if(document.hidden||!chatToken())return;
if(ctx)pollOnce();else chatCall("/api/call/state").then(handle).catch(function(){})});
setInterval(function(){
if(!ctx)return;
var waiting=false,connected=0,needTap=false;
for(var k in peers){var p=peers[k];
if(p.pc.connectionState==="connected")connected++;
if(!p.video.srcObject)waiting=true;
if(p.video.dataset.needtap==="1")needTap=true}
if(localV.dataset.needtap==="1")needTap=true;
tapEl.hidden=!needTap;
if(needTap){status.textContent="Klik op het scherm om het beeld te starten.";return}
var age=Date.now()-(ctx.started||Date.now());
if(!connected&&age>20000)status.textContent="De verbinding lukt niet. Probeer opnieuw.";
else if(connected&&waiting&&age>9000)status.textContent="De ander stuurt geen beeld. Vraag of de camera aan staat.";
else if(connected&&waiting)status.textContent="Verbonden. Wacht op het beeld van de ander…";
},2500);
})();
