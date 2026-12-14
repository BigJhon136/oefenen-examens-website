var user="",cur=null,mode="quiz",sel=[],S={};
var BAD_ANY=["kanker","tyfus","tering","kut","hoer","slet","eikel","klootzak","mongool","flikker","idioot","debiel","achterlijk","porno","fuck","shit","bitch","cunt","nazi","neuk","klere","godver","trut","sukkel"];
var BAD_EXACT=["lul","pik","sex","seks","kont","reet","poep","homo","anus","penis","kk","nsb","stfu","wtf"];
function badName(s){
var leet={"0":"o","1":"i","3":"e","4":"a","5":"s","7":"t","8":"b","@":"a","$":"s","!":"i","|":"i"};
var t=String(s).toLowerCase().replace(/[0-9@$!|]/g,function(c){return leet[c]||c}).replace(/[^a-z]/g,"");
if(!t)return true;
if(BAD_EXACT.indexOf(t)>-1)return true;
for(var i=0;i<BAD_ANY.length;i++){if(t.indexOf(BAD_ANY[i])>-1)return true}
return false}
function $(i){return document.getElementById(i)}
function sh(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
var keyNext=null;
document.addEventListener("keydown",function(e){
var t=e.target&&e.target.tagName;
if(t==="INPUT"||t==="TEXTAREA")return;
if(e.target&&e.target.closest&&e.target.closest("#calc"))return;
if(keyNext&&(e.key==="Enter"||e.key==="Control")){e.preventDefault();var f=keyNext;keyNext=null;f()}});
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.textContent=h;return e}
function clear(){["modes","themes","app"].forEach(function(i){$(i).innerHTML=""});keyNext=null;stopPoll()}
function setTop(t,s){$("h").textContent=t;$("sub").textContent=s}
function authScreen(tab){
clear();cur=null;setTop("Oefenen",tab==="up"?"Maak een account.":"Log in op je account.");
var c=el("div","card");
var tabs=el("div","row");
[["in","Inloggen"],["up","Nieuw account"]].forEach(function(x){var b=el("button","tab",x[1]);b.setAttribute("aria-pressed",tab===x[0]);b.onclick=function(){authScreen(x[0])};tabs.appendChild(b)});
c.appendChild(tabs);
var saved="";try{saved=localStorage.getItem("oefen-naam")||""}catch(e){}
if(saved&&badName(saved))saved="";
var nm=el("input","inp");nm.type="text";nm.maxLength=20;nm.value=saved;nm.placeholder="Je voornaam";nm.setAttribute("aria-label","Je naam");nm.setAttribute("autocomplete","username");c.appendChild(nm);
var pw=el("input","inp");pw.type="password";pw.maxLength=100;pw.placeholder=tab==="up"?"Kies een wachtwoord (minstens 6 tekens)":"Je wachtwoord";pw.setAttribute("aria-label","Je wachtwoord");pw.setAttribute("autocomplete",tab==="up"?"new-password":"current-password");c.appendChild(pw);
var msg=el("div","warn","");msg.hidden=true;c.appendChild(msg);
var b=el("button","btn",tab==="up"?"Maak mijn account":"Inloggen");
function show(t){msg.textContent=t;msg.hidden=false}
function go(){
var n=nm.value.trim(),p=pw.value;
if(!n){show("Vul je naam in.");nm.focus();return}
if(badName(n)){show("Deze naam kan niet. Kies een andere naam.");nm.focus();return}
if(p.length<6){show("Kies een wachtwoord van minstens 6 tekens.");pw.focus();return}
if(b.disabled)return;b.disabled=true;b.textContent="Even wachten…";
fetch("/api/auth/"+(tab==="up"?"register":"login"),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name:n,pass:p})}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j&&j.error||"error");return j})}).then(function(j){
try{localStorage.setItem("oefen-token",j.token);localStorage.setItem("oefen-naam",j.user.name)}catch(e){}
user=j.user.name;menu()}).catch(function(e){
b.disabled=false;b.textContent=tab==="up"?"Maak mijn account":"Inloggen";
var k=e&&e.message;
show(k==="name_taken"?"Deze naam is al bezet. Log in of kies een andere naam.":k==="wrong_login"?"Naam of wachtwoord is fout.":k==="weak_pass"?"Kies een wachtwoord van minstens 6 tekens.":k==="invalid_name"?"Deze naam kan niet. Kies een andere naam.":"Er ging iets mis. Probeer het opnieuw.")})}
b.onclick=go;
pw.onkeydown=function(e){if(e.key==="Enter")go()};
nm.onkeydown=function(e){if(e.key==="Enter")pw.focus()};
c.appendChild(b);
c.appendChild(el("div","hint",tab==="up"?"Je wachtwoord wordt nooit getoond. Bewaar het goed.":"Nog geen account? Kies Nieuw account."));
$("app").appendChild(c);
setTimeout(function(){(saved?pw:nm).focus()},0)}
function logoutNow(){
var t="";try{t=localStorage.getItem("oefen-token")||""}catch(e){}
if(t)fetch("/api/auth/logout",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token:t})}).catch(function(){});
try{localStorage.removeItem("oefen-token")}catch(e){}
if(chatP)chatP.hidden=true;if(chatDot){chatDot.hidden=true;chatDot.textContent="0"}
user="";authScreen("in")}
function boot(){
var t="";try{t=localStorage.getItem("oefen-token")||""}catch(e){}
if(!t){authScreen("in");return}
clear();cur=null;setTop("Oefenen","Even inladen…");
fetch("/api/auth/me?token="+encodeURIComponent(t),{cache:"no-store"}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error("login");return j})}).then(function(j){user=j.user.name;menu()}).catch(function(){try{localStorage.removeItem("oefen-token")}catch(e){};authScreen("in")})}
function menu(){
clear();cur=null;setTop("Hallo "+user,"Kies een vak om te oefenen.");
var inv=new URLSearchParams(location.search).get("battle");
if(inv){var ic=el("div","card");ic.appendChild(el("div","tag","Uitnodiging"));ic.appendChild(el("div","q","Battle "+inv.toUpperCase()));var ij=el("button","btn","Doe mee");ij.onclick=function(){joinOrResume(inv.toUpperCase())};ic.appendChild(ij);$("app").appendChild(ic)}
var g=el("div","grid");
SUBJECTS.forEach(function(s){var b=el("button","sc");b.appendChild(el("span","i",s.icon));var d=el("div");d.appendChild(el("b","",s.naam));d.appendChild(el("small","",s.tekst+" · "+s.Q.length+" vragen"));b.appendChild(d);b.onclick=function(){openSubject(s)};g.appendChild(b)});
$("app").appendChild(g);
var bb=el("button","btn ghost","⚔️ Live battle");bb.onclick=function(){mode="battle";battleHome()};bb.style.marginRight="8px";$("app").appendChild(bb);
var o=el("button","btn ghost","Uitloggen");o.onclick=logoutNow;$("app").appendChild(o);
if(chatBootRefresh)chatBootRefresh()}
function openSubject(s){cur=s;mode="quiz";sel=s.T.map(function(x,i){return i});setTop(s.naam,"Kies een onderdeel en een manier van oefenen.");head();start()}
function head(){
var m=$("modes");m.innerHTML="";
var back=el("button","tab","← Vakken");back.onclick=menu;m.appendChild(back);
[ ["quiz","Meerkeuzevragen"],["type","Zelf typen"],["cards","Flitskaarten"],["battle","⚔️ Battle"] ].forEach(function(x){var b=el("button","tab",x[1]);b.setAttribute("aria-pressed",mode===x[0]);b.onclick=function(){mode=x[0];head();start()};m.appendChild(b)});
var t=$("themes");t.innerHTML="";
cur.T.forEach(function(n,i){var b=el("button","chip",n);b.setAttribute("aria-pressed",sel.indexOf(i)>-1);b.onclick=function(){var k=sel.indexOf(i);if(k>-1){if(sel.length>1)sel.splice(k,1)}else sel.push(i);head();start()};t.appendChild(b)})}
function start(){
if(mode==="battle"){battleHome();return}
if(mode==="quiz"){S={list:sh(cur.Q.filter(function(q){return sel.indexOf(q[0])>-1})),i:0,ok:0,wrong:[]};quiz()}
else if(mode==="type"){S={list:sh(cur.Q.filter(function(q){return sel.indexOf(q[0])>-1})),i:0,ok:0,wrong:[]};typeQuiz()}
else{S={list:sh(cur.F.filter(function(q){return sel.indexOf(q[0])>-1})),i:0,flip:false};cards()}}
function quiz(){
keyNext=null;
var a=$("app");a.innerHTML="";
if(!S.list.length){a.appendChild(el("p","sub","Voor dit onderdeel zijn er geen meerkeuzevragen."));return}
if(S.i>=S.list.length){done(a);return}
var q=S.list[S.i];
var bar=el("div","bar");var bi=el("i");bi.style.width=(S.i/S.list.length*100)+"%";bar.appendChild(bi);a.appendChild(bar);
var c=el("div","card");c.appendChild(el("div","tag",cur.T[q[0]]+" · vraag "+(S.i+1)+" van "+S.list.length));
c.appendChild(el("div","q",q[1]));
var opts=sh([0,1,2,3]);var btns=[];var ans=false,pick=null;
var cb=el("button","btn","Controleer");cb.style.marginTop="6px";
var h1=el("div","hint",openQ(q)?"Kies een antwoord of typ het zelf. Druk op Enter of Ctrl om te controleren.":"Kies een antwoord en druk op Enter of Ctrl om te controleren.");
opts.forEach(function(k){var b=el("button","opt",q[2+k]);btns.push([b,k]);b.onclick=function(){
if(ans)return;
pick=k;btns.forEach(function(p){p[0].classList.toggle("pick",p[1]===k)});
keyNext=confirmAnswer};c.appendChild(b)});
var typBtn=null;
if(openQ(q)){typBtn=el("button","btn ghost","✍️ Typ zelf");typBtn.style.margin="0 0 10px";typBtn.onclick=switchToTyped;c.appendChild(typBtn)}
c.appendChild(h1);c.appendChild(cb);
cb.onclick=confirmAnswer;
function confirmAnswer(){
if(ans||pick===null)return;
ans=true;keyNext=null;
var k=pick;var got=btns.filter(function(p){return p[1]===k})[0][0];
btns.forEach(function(p){p[0].disabled=true;p[0].classList.remove("pick");if(p[1]===0)p[0].classList.add("ok")});
note(q[0],k===0);
if(k===0)S.ok++;else{got.classList.add("bad");S.wrong.push(q)}
cb.style.display="none";h1.style.display="none";
c.appendChild(el("div","why"+(k===0?"":" bad"),(k===0?"Juist. ":"Niet juist. ")+q[6]));
var n=el("button","btn",S.i+1>=S.list.length?"Resultaat bekijken":"Volgende");n.style.marginTop="14px";
function next(){S.i++;quiz()}
n.onclick=next;
keyNext=next;
c.appendChild(n);
c.appendChild(el("div","hint","Druk op Enter of Ctrl voor de volgende vraag."))}
function switchToTyped(){
if(ans)return;
btns.forEach(function(p){p[0].style.display="none"});
cb.style.display="none";h1.style.display="none";
if(typBtn)typBtn.style.display="none";
pick=null;keyNext=null;
var box=el("div","");
var inp=el("input","inp");inp.type="text";inp.placeholder="Typ je antwoord";inp.setAttribute("autocomplete","off");inp.setAttribute("aria-label","Je antwoord");box.appendChild(inp);
var acc=accentBar(inp,function(){return ans});box.appendChild(acc);
var b2=el("button","btn","Controleer");box.appendChild(b2);
function check(){
if(ans)return;
var v=inp.value.trim();if(!v){inp.focus();return}
ans=true;inp.disabled=true;b2.style.display="none";acc.style.display="none";
var fr=!!(cur&&cur.id==="fr");
var exact=fr?strictNorm(v)===strictNorm(q[2]):norm(v)===norm(q[2]);
var near=!exact&&similar(v,q[2]);var ok=fr?exact:(exact||near);
note(q[0],ok);
if(ok)S.ok++;else S.wrong.push(q);
c.appendChild(el("div","why"+(ok?"":" bad"),(exact?"Juist. ":(ok?"Juist, je antwoord lijkt sterk op het juiste antwoord ("+q[2]+"). ":"Niet juist. "+(fr&&near?"Let op de spelling. ":"")+"Het juiste antwoord is: "+q[2]+". "))+q[6]));
var n=el("button","btn",S.i+1>=S.list.length?"Resultaat bekijken":"Volgende");n.style.marginTop="14px";
function next(){S.i++;quiz()}
n.onclick=next;keyNext=next;c.appendChild(n);
c.appendChild(el("div","hint","Druk op Enter voor de volgende vraag."))}
b2.onclick=check;inp.onkeydown=function(e){if(e.key==="Enter")check()};
c.appendChild(box);
setTimeout(function(){if(!ans)inp.focus()},0)}
a.appendChild(c)}
function openQ(q){var t=q[1];return t.length>=70||/^(wat is|wat zijn|wat betekent|wat verstaan|leg uit|waarom|hoe|beschrijf|verklaar)/i.test(t)}
function strictNorm(s){return (s||"").toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim().replace(/[.!?]+$/,"")}
function norm(s){return (s||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim()}
function lev(a,b){var m=a.length,n=b.length,i,j,d=[];for(i=0;i<=m;i++)d[i]=[i];for(j=0;j<=n;j++)d[0][j]=j;for(i=1;i<=m;i++)for(j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]}
function similar(a,b){
var na=norm(a),nb=norm(b);
if(!na||!nb)return false;
if(na===nb)return true;
if(Math.min(na.length,nb.length)<=3)return false;
var maxLen=Math.max(na.length,nb.length),limit=maxLen<=6?1:Math.min(4,Math.round(maxLen*0.2));
if(lev(na,nb)<=limit)return true;
var ta=na.split(" ").filter(function(w){return w.length>=3}),tb=nb.split(" ").filter(Boolean);
if(!ta.length||ta.length<Math.max(1,Math.floor(tb.length*0.6)))return false;
var hit=ta.filter(function(w){return nb.indexOf(w)>-1}).length;
return hit/ta.length>=0.7}
function typeQuiz(){
keyNext=null;
var a=$("app");a.innerHTML="";
if(!S.list.length){a.appendChild(el("p","sub","Voor dit onderdeel zijn er geen vragen."));return}
if(S.i>=S.list.length){done(a);return}
var q=S.list[S.i];
var bar=el("div","bar");var bi=el("i");bi.style.width=(S.i/S.list.length*100)+"%";bar.appendChild(bi);a.appendChild(bar);
var c=el("div","card");c.appendChild(el("div","tag",cur.T[q[0]]+" · vraag "+(S.i+1)+" van "+S.list.length));
c.appendChild(el("div","q",q[1]));
if(/welk/i.test(q[1])){var kk=el("div","keus");kk.appendChild(el("b","","Kies uit: "));kk.appendChild(document.createTextNode(sh([q[2],q[3],q[4],q[5]]).join("  ·  ")));c.appendChild(kk)}
var inp=el("input","inp");inp.type="text";inp.placeholder="Typ je antwoord";inp.setAttribute("autocomplete","off");inp.setAttribute("aria-label","Je antwoord");c.appendChild(inp);
var acc=el("div","acc");acc.setAttribute("aria-label","Speciale letters");
"é è ê ë à â ç ô î ï ù û œ".split(" ").forEach(function(ch){
var ab=el("button","accb",ch);ab.type="button";ab.tabIndex=-1;ab.setAttribute("aria-label","Voeg "+ch+" toe");
ab.onmousedown=function(e){e.preventDefault()};
ab.onclick=function(){
if(ans)return;
var s=inp.selectionStart,v=inp.value;
if(s===null||s===undefined){inp.value=v+ch}
else{inp.value=v.slice(0,s)+ch+v.slice(inp.selectionEnd);inp.focus();inp.setSelectionRange(s+1,s+1)}
};
acc.appendChild(ab)});
c.appendChild(acc);
var b=el("button","btn","Controleer");c.appendChild(b);
var ans=false;
function check(){
if(ans)return;
var v=inp.value.trim();
if(!v){inp.focus();return}
ans=true;inp.disabled=true;b.disabled=true;b.style.display="none";acc.style.display="none";
var fr=!!(cur&&cur.id==="fr");
var exact=fr?strictNorm(v)===strictNorm(q[2]):norm(v)===norm(q[2]);var near=!exact&&similar(v,q[2]);var ok=fr?exact:(exact||near);
note(q[0],ok);
if(ok)S.ok++;else S.wrong.push(q);
c.appendChild(el("div","why"+(ok?"":" bad"),(exact?"Juist. ":(ok?"Juist, je antwoord lijkt sterk op het juiste antwoord ("+q[2]+"). ":"Niet juist. "+(fr&&near?"Let op de spelling. ":"")+"Het juiste antwoord is: "+q[2]+". "))+q[6]));
var n=el("button","btn",S.i+1>=S.list.length?"Resultaat bekijken":"Volgende");n.style.marginTop="14px";
function next(){S.i++;typeQuiz()}
n.onclick=next;keyNext=next;c.appendChild(n);
c.appendChild(el("div","hint","Druk op Enter voor de volgende vraag."))}
b.onclick=check;inp.onkeydown=function(e){if(e.key==="Enter")check()};
a.appendChild(c);setTimeout(function(){if(!ans)inp.focus()},0)}
function note(t,ok){if(!S.th)S.th={};var r=S.th[t]||(S.th[t]={n:0,ok:0});r.n++;if(ok)r.ok++}
function summary(){
if(!S.th||!cur)return null;
var rows=cur.T.map(function(n,i){var r=S.th[i];return r&&r.n?{i:i,n:n,nn:r.n,ok:r.ok,pct:r.ok/r.n}:null}).filter(Boolean);
if(!rows.length)return null;
var best=null,worst=null;
rows.forEach(function(r){
if(r.pct>0&&(!best||r.pct>best.pct||(r.pct===best.pct&&r.ok>best.ok)))best=r;
if(r.pct<1&&(!worst||r.pct<worst.pct||(r.pct===worst.pct&&r.ok<worst.ok)))worst=r});
return {best:best,worst:worst}}
function done(a){
keyNext=null;
var c=el("div","card");c.appendChild(el("div","tag","Klaar"));
c.appendChild(el("div","score",S.ok+" / "+S.list.length));
c.appendChild(el("p","",S.wrong.length?"Bekijk hieronder wat je nog moet herhalen.":"Alles juist, goed gedaan."));
var sm=summary();
if(sm){
if(sm.best&&(!sm.worst||sm.worst.i!==sm.best.i))c.appendChild(el("div","why","Sterk in: "+sm.best.n+" ("+sm.best.ok+" van "+sm.best.nn+" juist)."));
else if(!sm.best)c.appendChild(el("div","why","Nog geen sterk onderdeel deze ronde."));
if(sm.worst){var w=el("div","why","Minder sterk: "+sm.worst.n+" ("+sm.worst.ok+" van "+sm.worst.nn+" juist). Oefen dit onderdeel nog wat meer.");w.style.marginTop="8px";c.appendChild(w);
var pw=el("button","btn ghost","Oefen "+sm.worst.n+" nog eens");pw.style.marginTop="10px";pw.onclick=function(){sel=[sm.worst.i];S={list:sh(cur.Q.filter(function(q){return q[0]===sm.worst.i})),i:0,ok:0,wrong:[]};quiz()};c.appendChild(pw)}}
if(S.wrong.length){var u=el("ul");S.wrong.forEach(function(q){u.appendChild(el("li","",q[1]+" Antwoord: "+q[2]+"."))});c.appendChild(u)}
var r=el("div","row");
var b1=el("button","btn","Opnieuw");b1.onclick=start;r.appendChild(b1);
if(S.wrong.length){var b2=el("button","btn ghost","Enkel foute vragen oefenen");b2.onclick=function(){S={list:sh(S.wrong),i:0,ok:0,wrong:[]};quiz()};r.appendChild(b2)}
c.appendChild(r);a.appendChild(c)}
function cards(){
keyNext=null;
var a=$("app");a.innerHTML="";
if(!S.list.length){a.appendChild(el("p","sub","Voor dit onderdeel zijn er geen flitskaarten."));return}
var f=S.list[S.i];
var bar=el("div","bar");var bi=el("i");bi.style.width=((S.i+1)/S.list.length*100)+"%";bar.appendChild(bi);a.appendChild(bar);
var c=el("div","card fc");c.appendChild(el("div","tag",cur.T[f[0]]+" · kaart "+(S.i+1)+" van "+S.list.length));
c.appendChild(el("div","",S.flip?f[2]:f[1]));
c.appendChild(el("small","",S.flip?"Tik om het begrip te zien":"Tik om de uitleg te zien"));
c.onclick=function(){S.flip=!S.flip;cards()};a.appendChild(c);
var r=el("div","row");
var p=el("button","btn ghost","Vorige");p.onclick=function(){S.i=(S.i-1+S.list.length)%S.list.length;S.flip=false;cards()};
var n=el("button","btn","Volgende");n.onclick=function(){S.i=(S.i+1)%S.list.length;S.flip=false;cards()};
var s=el("button","btn ghost","Door elkaar");s.onclick=function(){S.list=sh(S.list);S.i=0;S.flip=false;cards()};
r.appendChild(p);r.appendChild(n);r.appendChild(s);a.appendChild(r)}

var B=null,pollT=null;
function stopPoll(){if(pollT){clearInterval(pollT);pollT=null}}
function subj(id){for(var i=0;i<SUBJECTS.length;i++)if(SUBJECTS[i].id===id)return SUBJECTS[i];return null}
function qOf(qid){var p=String(qid).split(":"),s=subj(p[0]);if(!s)return null;return s.Q[parseInt(p[1],10)]||null}
function api(path,body){return fetch(path,{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error((j&&j.error)||"error");return j})})}
function getState(code,pid){var u="/api/battle/state?code="+encodeURIComponent(code);if(pid)u+="&pid="+encodeURIComponent(pid);return fetch(u,{credentials:"same-origin",cache:"no-store"}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error((j&&j.error)||"error");return j})})}
function errText(e){var m={not_found:"Deze code bestaat niet.",full:"Deze battle is vol.",started:"Deze battle is al begonnen.",invalid_name:"Kies een andere naam.",not_host:"Alleen de host kan dit doen.",busy:"Probeer het zo opnieuw.",not_playing:"Deze battle is niet bezig.",not_member:"Je hoort niet bij deze battle.",not_revealed:"Eerst moet iedereen antwoorden."};return m[(e&&e.message)||""]||"Er ging iets mis. Probeer opnieuw."}
function showErr(e){var a=$("app"),w=el("div","warn",errText(e));a.insertBefore(w,a.firstChild)}
function saveBattle(code,pid){try{localStorage.setItem("battle",JSON.stringify({code:code,pid:pid}))}catch(e){}}
function savedBattle(){try{var v=JSON.parse(localStorage.getItem("battle")||"null");return v&&v.code&&v.pid?v:null}catch(e){return null}}
function iAm(s){for(var i=0;i<s.players.length;i++)if(s.players[i].pid===B.pid)return s.players[i];return null}
function iAnswered(s){var me=iAm(s);return !!(me&&me.answered)||B.answeredRound===s.round}
function isHost(s){return !!(s.players[0]&&s.players[0].pid===B.pid)}
function fillScores(box,s){box.innerHTML="";s.players.forEach(function(p){var r=el("div","sbr"+(p.pid===B.pid?" me":""));var host=s.players[0]&&p.pid===s.players[0].pid;r.appendChild(el("span","sbn",p.name+(p.pid===B.pid?" (jij)":"")+(host?" · host":"")));r.appendChild(el("b","",String(p.score)));box.appendChild(r)})}
function scoreBox(s){var b=el("div","sb");b.id="sb";fillScores(b,s);return b}
function screenOf(s){if(s.status==="lobby")return "lobby";if(s.status==="playing")return s.revealed?"reveal":(iAnswered(s)?"wait":"play");return "end"}
function updateLive(s){B.state=s;if(!iAm(s)){kickedUI(s);return}if($("sb"))fillScores($("sb"),s);
var screen=screenOf(s);
var sig=screen+"|"+s.round+"|"+s.mode+"|"+s.players.map(function(p){return p.pid}).join(",");
if(B.sig===sig)return;
B.sig=sig;B.screen=screen;B.round=s.round;
if(screen==="lobby")lobbyUI(s);else if(screen==="play")playUI(s);else if(screen==="wait")waitUI(s);else if(screen==="reveal")revealUI(s);else doneUI(s)}
function poll(){stopPoll();pollT=setInterval(function(){if(!B)return;getState(B.code,B.pid).then(updateLive).catch(function(){})},1200)}
function battleView(s){B.screen="";B.round=-1;B.sig="";updateLive(s)}
function battleHome(){
stopPoll();keyNext=null;var a=$("app");a.innerHTML="";
var top=el("div","row");var back=el("button","tab","← Vakken");back.onclick=menu;top.appendChild(back);a.appendChild(top);
var c=el("div","card");c.appendChild(el("div","tag","Live battle"));
if(cur){c.appendChild(el("p","","Je speelt "+cur.naam+" met de onderdelen die je hierboven koos."));var mk=el("button","btn","Maak een battle");mk.onclick=createBattle;c.appendChild(mk)}
else c.appendChild(el("p","","Kies eerst een vak, of doe mee met een code."));
c.appendChild(el("div","hint","Iedere speler krijgt dezelfde vragen."));a.appendChild(c);
var sv=savedBattle();
if(sv){var rc=el("div","card");rc.appendChild(el("div","tag","Verder spelen"));var rb=el("button","btn ghost","Ga verder met battle "+sv.code);rb.onclick=function(){resumeBattle(sv)};rc.appendChild(rb);a.appendChild(rc)}
var j=el("div","card");j.appendChild(el("div","tag","Meedoen"));j.appendChild(el("div","q","Vul de code in."));
var inp=el("input","inp");inp.placeholder="Code, bijvoorbeeld K7PM2";inp.maxLength=8;inp.setAttribute("aria-label","Battle-code");j.appendChild(inp);
var b=el("button","btn","Doe mee");
b.onclick=function(){var code=inp.value.trim().toUpperCase();if(code.length<4){inp.focus();return}joinOrResume(code)};
inp.onkeydown=function(e){if(e.key==="Enter")b.onclick()};
j.appendChild(b);a.appendChild(j)}
function resumeBattle(sv){getState(sv.code,sv.pid).then(function(s){B={code:sv.code,pid:sv.pid,screen:"",round:-1,answeredRound:-1,state:s};cur=subj(s.subject)||cur;battleView(s);poll()}).catch(function(e){try{localStorage.removeItem("battle")}catch(x){};showErr(e)})}
function createBattle(){
if(!cur)return;
var pool=cur.Q.map(function(q,i){return {q:q,i:i}}).filter(function(x){return sel.indexOf(x.q[0])>-1}).map(function(x){return cur.id+":"+x.i});
if(!pool.length){showErr({message:"empty"});return}
var qids=sh(pool).slice(0,Math.min(10,pool.length));
api("/api/battle/create",{name:user,subject:cur.id,qids:qids}).then(function(r){B={code:r.state.code,pid:r.pid,screen:"",round:-1,answeredRound:-1,state:r.state};saveBattle(B.code,B.pid);battleView(r.state);poll()}).catch(showErr)}
function joinOrResume(code){
var sv=savedBattle(),pid=(sv&&sv.code===code)?sv.pid:null;
api("/api/battle/join",{code:code,name:user,pid:pid}).then(function(r){B={code:r.state.code,pid:r.pid,screen:"",round:-1,answeredRound:-1,state:r.state};cur=subj(r.state.subject)||cur;saveBattle(B.code,B.pid);battleView(r.state);poll()}).catch(showErr)}
function copyText(t,b){function done(){b.textContent="Gekopieerd"}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){window.prompt("Kopieer de link:",t)})}else window.prompt("Kopieer de link:",t)}
function lobbyMode(m){if(!B)return;api("/api/battle/mode",{code:B.code,pid:B.pid,mode:m}).then(function(r){B.screen="";B.round=-1;updateLive(r.state)}).catch(showErr)}
function kickedUI(s){
B.state=s;B.screen="kicked";stopPoll();keyNext=null;var a=$("app");a.innerHTML="";
var c=el("div","card");c.appendChild(el("div","tag","Battle"));c.appendChild(el("div","q","De host heeft je uit deze battle gezet."));
var b=el("button","btn","Terug naar het vak");b.onclick=function(){try{localStorage.removeItem("battle")}catch(e){}var sv=subj(s.subject);if(sv)openSubject(sv);else menu()};c.appendChild(b);a.appendChild(c)}
function lobbyUI(s){
B.state=s;B.screen="lobby";B.round=s.round;keyNext=null;var a=$("app");a.innerHTML="";
var c=el("div","card");c.appendChild(el("div","tag","Wachtruimte"));c.appendChild(el("div","q","Battle-code: "+s.code));
var link=location.origin+location.pathname+"?battle="+s.code;
var l=el("div","keus");l.appendChild(el("b","","Deel deze link: "));l.appendChild(document.createTextNode(link));c.appendChild(l);
var cp=el("button","btn ghost","Kopieer link");cp.onclick=function(){copyText(link,cp)};c.appendChild(cp);
c.appendChild(el("div","hint","Juist antwoord = 10 punten. Elke seconde later kost 1 punt, tot minimum 3."));
if(isHost(s)){c.appendChild(el("div","hint","Kies de manier van spelen:"));var mr=el("div","row");[ ["quiz","Meerkeuzevragen"],["type","Zelf typen"] ].forEach(function(m){var mb=el("button","chip",m[1]);mb.setAttribute("aria-pressed",s.mode===m[0]);mb.onclick=function(){lobbyMode(m[0])};mr.appendChild(mb)});c.appendChild(mr)}
else c.appendChild(el("div","hint","Manier: "+(s.mode==="type"?"Zelf typen":"Meerkeuzevragen")));
a.appendChild(c);
var p=el("div","card");p.appendChild(el("div","tag","Spelers"));
var list=el("div","sb");s.players.forEach(function(pl){var r=el("div","sbr"+(pl.pid===B.pid?" me":""));r.appendChild(el("span","sbn",pl.name+(pl.pid===B.pid?" (jij)":"")+(s.players[0]&&pl.pid===s.players[0].pid?" · host":"")));
if(isHost(s)&&pl.pid!==B.pid){var kb=el("button","btn ghost","Verwijder");kb.style.padding="4px 10px";kb.onclick=function(){kb.disabled=true;api("/api/battle/kick",{code:B.code,pid:B.pid,target:pl.pid}).then(function(r){B.screen="";B.round=-1;updateLive(r.state)}).catch(function(e){kb.disabled=false;showErr(e)})};r.appendChild(kb)}
else r.appendChild(el("b","",String(pl.score)));
list.appendChild(r)});
p.appendChild(list);a.appendChild(p);
if(isHost(s)){var st=el("button","btn","Start de battle");st.onclick=function(){st.disabled=true;api("/api/battle/start",{code:B.code,pid:B.pid}).then(function(r){B.screen="";B.round=-1;updateLive(r.state);poll()}).catch(function(e){st.disabled=false;showErr(e)})};a.appendChild(st)}
else a.appendChild(el("div","hint","Wacht tot de host op Start drukt."))}
var ACCENT="é è ê ë à â ç ô î ï ù û œ".split(" ");
function accentBar(inp,locked){
var acc=el("div","acc");acc.setAttribute("aria-label","Speciale letters");
ACCENT.forEach(function(ch){var ab=el("button","accb",ch);ab.type="button";ab.tabIndex=-1;ab.setAttribute("aria-label","Voeg "+ch+" toe");
ab.onmousedown=function(e){e.preventDefault()};
ab.onclick=function(){if(locked())return;var s=inp.selectionStart,v=inp.value;if(s===null||s===undefined){inp.value=v+ch}else{inp.value=v.slice(0,s)+ch+v.slice(inp.selectionEnd);inp.focus();inp.setSelectionRange(s+1,s+1)}};
acc.appendChild(ab)});return acc}
function playUI(s){
B.state=s;B.screen="play";B.round=s.round;keyNext=null;var a=$("app");a.innerHTML="";a.appendChild(scoreBox(s));
var idx=s.round,q=qOf(s.qids[idx]);
if(!q){a.appendChild(el("p","sub","Deze vraag is niet gevonden."));return}
var bar=el("div","bar");var bi=el("i");bi.style.width=(idx/s.qids.length*100)+"%";bar.appendChild(bi);a.appendChild(bar);
var c=el("div","card");var sc=subj(s.subject);c.appendChild(el("div","tag",(sc?sc.T[q[0]]:"Battle")+" · vraag "+(idx+1)+" van "+s.qids.length));c.appendChild(el("div","q",q[1]));
var ans=false,ok=false;
var cb=el("button","btn","Controleer");cb.style.marginTop="6px";
function showResult(text,good){
cb.style.display="none";
c.appendChild(el("div","why"+(good?"":" bad"),text));
var n=el("button","btn","Verstuur antwoord");n.style.marginTop="14px";keyNext=null;var busy=false;
n.onclick=function(){if(busy)return;busy=true;n.disabled=true;api("/api/battle/answer",{code:B.code,pid:B.pid,ok:ok?1:0}).then(function(r){B.answeredRound=idx;B.screen="";B.round=-1;updateLive(r.state);poll()}).catch(function(e){busy=false;n.disabled=false;showErr(e)})};
keyNext=n.onclick;c.appendChild(n);c.appendChild(el("div","hint","Druk op Enter om je antwoord te versturen."))}
if(s.mode==="type"){
if(/welk/i.test(q[1])){var kk=el("div","keus");kk.appendChild(el("b","","Kies uit: "));kk.appendChild(document.createTextNode(sh([q[2],q[3],q[4],q[5]]).join("  ·  ")));c.appendChild(kk)}
var inp=el("input","inp");inp.type="text";inp.placeholder="Typ je antwoord";inp.setAttribute("autocomplete","off");inp.setAttribute("aria-label","Je antwoord");c.appendChild(inp);
var acc=accentBar(inp,function(){return ans});c.appendChild(acc);
var h1=el("div","hint","Typ je antwoord. Snel antwoorden geeft meer punten.");c.appendChild(h1);c.appendChild(cb);
var checkTyped=function(){
if(ans)return;
var v=inp.value.trim();if(!v){inp.focus();return}
ans=true;inp.disabled=true;acc.style.display="none";h1.style.display="none";
var fr=!!(cur&&cur.id==="fr");var exact=fr?strictNorm(v)===strictNorm(q[2]):norm(v)===norm(q[2]);var near=!exact&&similar(v,q[2]);ok=fr?exact:(exact||near);
showResult((exact?"Juist. ":(ok?"Juist, je antwoord lijkt sterk op het juiste antwoord ("+q[2]+"). ":"Niet juist. "+(fr&&near?"Let op de spelling. ":"")+"Het juiste antwoord is: "+q[2]+". "))+q[6],ok)};
cb.onclick=checkTyped;inp.onkeydown=function(e){if(e.key==="Enter")checkTyped()};
setTimeout(function(){if(!ans)inp.focus()},0);
}else{
var opts=sh([0,1,2,3]),btns=[],pick=null;
var h2=el("div","hint","Kies een antwoord en druk op Enter of Ctrl. Snel antwoorden geeft meer punten.");
opts.forEach(function(k){var b=el("button","opt",q[2+k]);btns.push([b,k]);b.onclick=function(){if(ans)return;pick=k;btns.forEach(function(x){x[0].classList.toggle("pick",x[1]===k)});keyNext=confirmMC};c.appendChild(b)});
c.appendChild(h2);c.appendChild(cb);
var confirmMC=function(){
if(ans||pick===null)return;
ans=true;keyNext=null;
var got=null;btns.forEach(function(x){x[0].disabled=true;x[0].classList.remove("pick");if(x[1]===0)x[0].classList.add("ok");if(x[1]===pick)got=x[0]});
ok=pick===0;if(!ok&&got)got.classList.add("bad");
h2.style.display="none";
showResult((ok?"Juist. ":"Niet juist. ")+q[6],ok)};
cb.onclick=confirmMC;
}
a.appendChild(c)}
function waitUI(s){
B.state=s;B.screen="wait";B.round=s.round;keyNext=null;var a=$("app");a.innerHTML="";a.appendChild(scoreBox(s));
var c=el("div","card");c.appendChild(el("div","tag","Vraag "+(s.round+1)+" van "+s.qids.length));c.appendChild(el("div","q","Je antwoord is binnen."));
var list=el("div","sb");s.players.forEach(function(p){var r=el("div","sbr"+(p.pid===B.pid?" me":""));r.appendChild(el("span","sbn",p.name));r.appendChild(el("b","",p.answered?"✓ klaar":"nog niet"));list.appendChild(r)});
c.appendChild(list);c.appendChild(el("p","","De vraag gaat verder als iedereen heeft geantwoord. Dan zie je wie juist was."));a.appendChild(c)}
function revealUI(s){
B.state=s;B.screen="reveal";B.round=s.round;keyNext=null;var a=$("app");a.innerHTML="";a.appendChild(scoreBox(s));
var q=qOf(s.qids[s.round]);
var c=el("div","card");c.appendChild(el("div","tag","Vraag "+(s.round+1)+" van "+s.qids.length));
if(q){c.appendChild(el("div","q",q[1]));c.appendChild(el("div","why","Juist antwoord: "+q[2]+". "+q[6]))}
var list=el("div","sb");list.style.marginTop="12px";
c.appendChild(el("div","tag","Snelste antwoorden"));
var medals=["🥇","🥈","🥉"];
var order=s.players.slice().sort(function(x,y){return (x.at||0)-(y.at||0)});
order.forEach(function(p,i){var r=el("div","sbr"+(p.pid===B.pid?" me":""));r.appendChild(el("span","sbn",(i<3?medals[i]+" ":"")+p.name+(p.pid===B.pid?" (jij)":"")));
var box=el("span","");var v=el("b","",p.ok?"Juist":"Fout");v.style.color=p.ok?"var(--ok)":"var(--bad)";box.appendChild(v);
if(p.ok){var pt=el("b",""," +"+p.pts+" punten");pt.style.color="var(--ok)";box.appendChild(pt)}
r.appendChild(box);list.appendChild(r)});
c.appendChild(list);a.appendChild(c);
if(isHost(s)){var n=el("button","btn",s.round+1>=s.qids.length?"Bekijk de uitslag":"Volgende vraag");n.onclick=function(){n.disabled=true;api("/api/battle/next",{code:B.code,pid:B.pid}).then(function(r){B.screen="";B.round=-1;updateLive(r.state);poll()}).catch(function(e){n.disabled=false;showErr(e)})};a.appendChild(n);a.appendChild(el("div","hint","Als host druk jij op volgende."))}
else a.appendChild(el("div","hint","Wacht tot de host op volgende drukt."))}
function sec(ms){var v=Math.round((Number(ms)||0)/100)/10;return String(v).replace(".",",")+" s"}
function doneUI(s){
B.state=s;B.screen="end";stopPoll();keyNext=null;var a=$("app");a.innerHTML="";
var best=-1,winners=[];s.players.forEach(function(p){if(p.score>best){best=p.score;winners=[p]}else if(p.score===best)winners.push(p)});
var c=el("div","card");c.appendChild(el("div","tag","Uitslag"));
var title=winners.length>1?"Gelijkspel.":(winners[0]&&winners[0].pid===B.pid?"Jij wint!":(winners[0]?winners[0].name+" wint.":"Klaar."));
c.appendChild(el("div","q",title));c.appendChild(scoreBox(s));a.appendChild(c);
if(s.fastest&&s.fastest.length){var fc=el("div","card");fc.appendChild(el("div","tag","Top 3 snelste spelers"));var fl=el("div","sb");var medals=["🥇","🥈","🥉"];s.fastest.forEach(function(f,i){var r=el("div","sbr"+(f.pid===B.pid?" me":""));r.appendChild(el("span","sbn",medals[i]+" "+f.name));r.appendChild(el("b","",sec(f.ms)));fl.appendChild(r)});fc.appendChild(fl);a.appendChild(fc)}
var r=el("div","row");
var nb=el("button","btn","Nieuwe battle");nb.onclick=function(){B=null;battleHome()};r.appendChild(nb);
var back=el("button","btn ghost","Terug naar het vak");back.onclick=function(){stopPoll();var sv=subj(s.subject);if(sv)openSubject(sv);else menu()};r.appendChild(back);
a.appendChild(r)}

var calcExpr="",calcDone=false;
function calcFormat(v){var r=Math.round(v*1e6)/1e6;return String(r).replace(".",",")}
function calcEval(src){
var s=String(src).replace(/,/g,".").replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/\s+/g,""),i=0;
function num(){var st=i;while(i<s.length&&/[0-9.]/.test(s[i]))i++;var t=s.slice(st,i);if(!t||t===".")throw new Error("n");var v=parseFloat(t);if(isNaN(v))throw new Error("n");return v}
function factor(){if(s[i]==="+"){i++;return factor()}if(s[i]==="-"){i++;return -factor()}if(s[i]==="("){i++;var v=sum();if(s[i]!==")")throw new Error("p");i++;return v}return num()}
function term(){var v=factor();while(s[i]==="*"||s[i]==="/"){var op=s[i++],r=factor();if(op==="/"){if(r===0)throw new Error("d");v=v/r}else v=v*r}return v}
function sum(){var v=term();while(s[i]==="+"||s[i]==="-"){var op=s[i++],r=term();v=op==="+"?v+r:v-r}return v}
var out=sum();if(i!==s.length||!isFinite(out))throw new Error("e");return out}
function calcTry(s){if(!s)return "";try{return calcFormat(calcEval(s))}catch(e){return ""}}
function calcRender(){var d=$("calcd"),w=$("calcw");if(!d||!w)return;d.textContent=calcExpr||"0";var r=calcExpr?calcTry(calcExpr):"";w.textContent=r&&r!==calcExpr?"= "+r:""}
(function(){
var b=$("calcb"),p=$("calc"),g=$("calcg"),cx=$("calcx");if(!b||!p||!g)return;
b.onclick=function(){p.hidden=!p.hidden;b.setAttribute("aria-expanded",p.hidden?"false":"true")};
if(cx)cx.onclick=function(){calcExpr="";calcDone=false;calcRender();p.hidden=true;b.setAttribute("aria-expanded","false")};
g.onclick=function(e){var t=e.target&&e.target.closest?e.target.closest("button"):null;if(!t)return;var c=t.getAttribute("data-c");if(!c)return;
if(c==="C"){calcExpr="";calcDone=false}
else if(c==="back"){calcExpr=calcExpr.slice(0,-1)}
else if(c==="eq"){var r=calcTry(calcExpr);if(r!==""){calcExpr=r;calcDone=true}}
else{if(calcDone&&/[0-9(]/.test(c))calcExpr="";calcDone=false;calcExpr+=c}
if(calcExpr==="9999"){calcExpr="";calcDone=false;p.hidden=true;b.setAttribute("aria-expanded","false");var cp=$("chatp"),cb=$("chatb");if(cp&&cp.hidden&&cb)cb.click()}
calcRender()};
calcRender()})();

var COLKEY="oefen-kleuren";
function loadCols(){try{var c=JSON.parse(localStorage.getItem(COLKEY)||"null");return c&&typeof c==="object"?c:null}catch(e){return null}}
function isLight(hex){var h=String(hex||"").replace("#","");if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];if(h.length!==6)return false;var r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);if(isNaN(r)||isNaN(g)||isNaN(b))return false;return (0.299*r+0.587*g+0.114*b)/255>0.62}
function applyCols(c){var r=document.documentElement.style;["--bg","--acc","--ink","--btnink"].forEach(function(k){r.removeProperty(k)});if(!c)return;if(c.bg)r.setProperty("--bg",c.bg);if(c.acc){r.setProperty("--acc",c.acc);r.setProperty("--btnink",isLight(c.acc)?"#122019":"#fff")}if(c.ink)r.setProperty("--ink",c.ink)}
function toHex(v){v=String(v||"").trim();if(/^#[0-9a-f]{6}$/i.test(v))return v;var m=v.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);return m?"#"+m[1]+m[1]+m[2]+m[2]+m[3]+m[3]:"#ffffff"}
(function(){
var b=$("colb"),p=$("colp");if(!b||!p)return;
var bi=$("cbg"),ai=$("cac"),ti=$("cink"),rs=$("creset");
var saved=loadCols();applyCols(saved);
function fill(){var d=getComputedStyle(document.documentElement);bi.value=toHex(saved&&saved.bg?saved.bg:d.getPropertyValue("--bg"));ai.value=toHex(saved&&saved.acc?saved.acc:d.getPropertyValue("--acc"));ti.value=toHex(saved&&saved.ink?saved.ink:d.getPropertyValue("--ink"))}
b.onclick=function(){p.hidden=!p.hidden;b.setAttribute("aria-expanded",p.hidden?"false":"true");if(!p.hidden)fill()};
function upd(){saved={bg:bi.value,acc:ai.value,ink:ti.value};applyCols(saved);try{localStorage.setItem(COLKEY,JSON.stringify(saved))}catch(e){}}
[bi,ai,ti].forEach(function(i){i.oninput=upd;i.onchange=upd});
rs.onclick=function(){saved=null;try{localStorage.removeItem(COLKEY)}catch(e){}applyCols(null);fill()};
})();

var chatSel=null,chatG=null,chatTimer=null,chatFriends=[],chatDot=null,chatBootRefresh=null,lastUnread=null,toastTimer=null,chatBadge=null,chatBadgeCount=null,chatBadgeTxt=null;
function chatToken(){try{return localStorage.getItem("oefen-token")||""}catch(e){return ""}}
function chatOff(){try{return localStorage.getItem("oefen-chatoff")==="1"}catch(e){return false}}
function chatCall(path,opt){
var t=chatToken();opt=opt||{};opt.headers=opt.headers||{};
if(t)opt.headers.Authorization="Bearer "+t;
if(opt.body&&typeof opt.body==="object"){opt.headers["content-type"]="application/json";opt.body=JSON.stringify(opt.body)}
return fetch(path,opt).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok){var e=new Error(j&&j.error||"error");e.code=j&&j.error;e.data=j;throw e}return j})})}
function chatTime(ms){try{return new Date(Number(ms)||Date.now()).toLocaleTimeString("nl-BE",{hour:"2-digit",minute:"2-digit"})}catch(e){return ""}}
function trimUrl(u){var t=u;while(t.length&&/[.,;:!?)]$/.test(t))t=t.slice(0,-1);return t}
function linkify(text){
var frag=document.createDocumentFragment();var s=String(text||"");var re=/(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi;var last=0,m;
while((m=re.exec(s))){
if(m.index>last)frag.appendChild(document.createTextNode(s.slice(last,m.index)));
var shown=trimUrl(m[0]);var href=/^www\./i.test(shown)?"https://"+shown:shown;
var a=el("a","msgurl",shown);a.href=href;a.target="_blank";a.rel="noopener noreferrer";frag.appendChild(a);
last=m.index+shown.length
}
if(last<s.length)frag.appendChild(document.createTextNode(s.slice(last)));
return frag}
var chatB=$("chatb"),chatP=$("chatp"),chatBody=$("chatbody");
var chatList,chatReq,chatFriendsBox,chatMsg,chatSent,chatView,chatMsgs,chatWho,chatInput,chatSendB,chatFriendInput,chatFriendB,chatErr;
var chatGroupsBox,chatNewView,gname,gmembers,gmake,gmsg,chatAddRow,chatAddInp,chatAddBtn;
var chatPhoto=null,chatPhotoPrev=null,chatPhotoImg=null,photoCache={};
var gListBtn=null,gListBox=null,gMemberData=[],chatDelBtn=null,chatSig="",chatStick=false,chatPubBox=null,chatPub=false;
var delModal=null,delTitle=null,delText=null,delAction=null;
if(chatB&&chatP&&chatBody){
chatDot=$("chatdot");
chatBadge=$("chatbadge");chatBadgeCount=$("chatbadgecount");chatBadgeTxt=$("chatbadgetxt");
if(chatBadge)chatBadge.onclick=function(){chatOpen()};
var chatOffB=$("chatoff");
function chatOffSync(){
if(!chatOffB)return;
var off=chatOff();
chatOffB.textContent=off?"Chat uit":"Chat aan";
chatOffB.setAttribute("aria-pressed",off?"true":"false");
chatOffB.title=off?"De chat staat uit. Druk om hem aan te zetten.":"De chat staat aan. Druk om hem uit te zetten."}
if(chatOffB){chatOffB.onclick=function(){
var off=!chatOff();
try{localStorage.setItem("oefen-chatoff",off?"1":"0")}catch(e){}
if(off){chatClose();chatToastHide();if(chatBadge)chatBadge.hidden=true;if(chatDot)chatDot.hidden=true;lastUnread=0;if(typeof callHang==="function")callHang()}
else{lastUnread=null;chatRefresh()}
chatOffSync()};
chatOffSync();if(chatOff()&&chatBadge)chatBadge.hidden=true}
chatList=el("div","");chatList.id="chatlist";
chatFriendInput=el("input","inp");chatFriendInput.placeholder="Naam van je vriend";chatFriendInput.maxLength=20;chatFriendInput.setAttribute("aria-label","Naam van je vriend");
chatFriendB=el("button","btn","Voeg toe");
var addRow=el("div","chatrow");addRow.appendChild(chatFriendInput);addRow.appendChild(chatFriendB);
chatMsg=el("div","warn","");chatMsg.hidden=true;
chatReq=el("div","chatreq");
var tag=el("div","tag","Vrienden");
chatFriendsBox=el("div","sb");
chatSent=el("div","hint","");
chatPubBox=el("div","sb");
var pubRow=el("button","sbr chatfriend pubrow");pubRow.type="button";pubRow.appendChild(el("span","sbn","🌍 Public chat"));pubRow.appendChild(el("span","hint","iedereen"));
pubRow.onclick=openPublic;chatPubBox.appendChild(pubRow);
chatList.appendChild(addRow);chatList.appendChild(chatMsg);chatList.appendChild(chatReq);chatList.appendChild(chatSent);chatList.appendChild(chatPubBox);chatList.appendChild(tag);chatList.appendChild(chatFriendsBox);
var gtag=el("div","tag","Groepen");gtag.style.marginTop="10px";
chatGroupsBox=el("div","sb");
chatList.appendChild(gtag);chatList.appendChild(chatGroupsBox);
var chatVer=el("div","hint","");try{var vsc=document.querySelector('script[src*="data/app.js"]');var vmt=vsc&&vsc.src.match(/[?&]v=([0-9]+)/);chatVer.textContent="Chat versie "+(vmt?vmt[1]:"?");chatVer.style.marginTop="8px"}catch(e){}chatList.appendChild(chatVer);
chatView=el("div","chatview");chatView.hidden=true;
var chatHeadEl=el("div","chathead");var back=el("button","btn ghost","←");chatWho=el("b","","");gListBtn=el("button","btn ghost","Leden");gListBtn.type="button";gListBtn.hidden=true;gListBtn.setAttribute("aria-label","Bekijk de leden van de groep");chatDelBtn=el("button","btn ghost","🗑");chatDelBtn.type="button";chatDelBtn.hidden=true;chatDelBtn.setAttribute("aria-label","Chat verwijderen");
chatHeadEl.appendChild(back);chatHeadEl.appendChild(chatWho);chatHeadEl.appendChild(gListBtn);chatHeadEl.appendChild(chatDelBtn);
gListBox=el("div","glist");gListBox.hidden=true;
chatMsgs=el("div","chatmsgs");
chatErr=el("div","warn","");chatErr.hidden=true;
chatPhotoPrev=el("div","photoprev");chatPhotoPrev.hidden=true;chatPhotoImg=el("img","");chatPhotoImg.alt="Je foto";var photoX=el("button","btn ghost","×");photoX.setAttribute("aria-label","Foto weghalen");photoX.onclick=clearPhoto;chatPhotoPrev.appendChild(chatPhotoImg);chatPhotoPrev.appendChild(photoX);
var camChoice=el("div","campanel camchoose");camChoice.hidden=true;
camChoice.appendChild(el("div","hint","Wil je een foto maken of een foto uploaden?"));
var choiceRow=el("div","chatrow");var makeBtn=el("button","btn","Foto maken");makeBtn.type="button";var uploadBtn=el("button","btn ghost","Foto uploaden");uploadBtn.type="button";var choiceX=el("button","btn ghost","×");choiceX.type="button";choiceX.setAttribute("aria-label","Sluiten");choiceRow.appendChild(makeBtn);choiceRow.appendChild(uploadBtn);choiceRow.appendChild(choiceX);camChoice.appendChild(choiceRow);
var camPanel=el("div","campanel");camPanel.hidden=true;
var camVideo=document.createElement("video");camVideo.autoplay=true;camVideo.muted=true;camVideo.playsInline=true;camVideo.setAttribute("playsinline","");
var camMsg=el("div","warn","");camMsg.hidden=true;
var camRow=el("div","chatrow");var shotBtn=el("button","btn","Maak selfie");shotBtn.type="button";var camStopBtn=el("button","btn ghost","×");camStopBtn.type="button";camStopBtn.setAttribute("aria-label","Camera sluiten");camRow.appendChild(shotBtn);camRow.appendChild(camStopBtn);
camPanel.appendChild(camVideo);camPanel.appendChild(camMsg);camPanel.appendChild(camRow);
var sendRow=el("div","chatrow");var camBtn=el("button","btn ghost","📷");camBtn.type="button";camBtn.setAttribute("aria-label","Foto maken of sturen");camBtn.title="Foto maken of sturen";var fileInp=el("input","hide");fileInp.type="file";fileInp.accept="image/*";
chatInput=el("input","inp");chatInput.placeholder="Typ een bericht";chatInput.maxLength=500;chatInput.setAttribute("aria-label","Bericht");chatSendB=el("button","btn","Stuur");sendRow.appendChild(camBtn);sendRow.appendChild(fileInp);sendRow.appendChild(chatInput);sendRow.appendChild(chatSendB);
gListBtn.onclick=function(){if(!chatG)return;gListBox.hidden=!gListBox.hidden;if(!gListBox.hidden)renderMembers()};
chatDelBtn.onclick=function(){
if(chatSel){askChatDelete(chatSel);return}
if(chatG){askGroupDelete(chatG)}
};
camBtn.onclick=function(){openChoice()};
makeBtn.onclick=function(){camChoice.hidden=true;openCam()};
uploadBtn.onclick=function(){camChoice.hidden=true;fileInp.click()};
choiceX.onclick=function(){camChoice.hidden=true};
shotBtn.onclick=function(){takeShot()};
camStopBtn.onclick=function(){stopCam()};
fileInp.onchange=function(){var f=fileInp.files&&fileInp.files[0];if(!f)return;fileInp.value="";shrinkImage(f,setPhoto)};
chatAddRow=el("div","chatrow");chatAddRow.hidden=true;
chatAddInp=el("input","inp");chatAddInp.placeholder="Iemand toevoegen";chatAddInp.maxLength=20;chatAddInp.setAttribute("aria-label","Iemand toevoegen aan de groep");
chatAddBtn=el("button","btn","+");
chatAddRow.appendChild(chatAddInp);chatAddRow.appendChild(chatAddBtn);
chatView.appendChild(chatHeadEl);chatView.appendChild(camChoice);chatView.appendChild(camPanel);chatView.appendChild(gListBox);chatView.appendChild(chatAddRow);chatView.appendChild(chatMsgs);chatView.appendChild(chatErr);chatView.appendChild(chatPhotoPrev);chatView.appendChild(sendRow);
chatNewView=el("div","");chatNewView.hidden=true;
var nh=el("div","chathead");var nback=el("button","btn ghost","←");nh.appendChild(nback);nh.appendChild(el("b","","Nieuwe groep"));
gname=el("input","inp");gname.placeholder="Naam van de groep (mag leeg blijven)";gname.maxLength=30;gname.setAttribute("aria-label","Naam van de groep");
gmembers=el("input","inp");gmembers.placeholder="Namen van je vrienden, met komma's";gmembers.setAttribute("aria-label","Namen van de leden");
gmsg=el("div","warn","");gmsg.hidden=true;
gmake=el("button","btn","Maak de groep");
chatNewView.appendChild(nh);chatNewView.appendChild(gname);chatNewView.appendChild(gmembers);chatNewView.appendChild(gmsg);chatNewView.appendChild(gmake);
chatNewView.appendChild(el("div","hint","Maximaal 15 leden, jij erbij. Gebruik de namen van hun account."));
chatBody.appendChild(chatList);chatBody.appendChild(chatNewView);chatBody.appendChild(chatView);
delModal=el("div","chatmodal");delModal.hidden=true;
var delCard=el("div","chatmodalcard");delTitle=el("b","","");delText=el("div","hint","");
var delRow=el("div","row");var delYes=el("button","btn","Verwijderen");delYes.type="button";var delNo=el("button","btn ghost","Annuleren");delNo.type="button";delRow.appendChild(delYes);delRow.appendChild(delNo);
delCard.appendChild(delTitle);delCard.appendChild(delText);delCard.appendChild(delRow);delModal.appendChild(delCard);chatP.appendChild(delModal);
delNo.onclick=function(){delModal.hidden=true;delAction=null};
delYes.onclick=function(){var fn=delAction;delModal.hidden=true;delAction=null;if(fn)fn()};
nback.onclick=function(){chatNewView.hidden=true;chatList.hidden=false;chatRefresh()};
gmake.onclick=chatCreate;gmembers.onkeydown=function(e){if(e.key==="Enter")chatCreate()};
chatAddBtn.onclick=chatAddMember;chatAddInp.onkeydown=function(e){if(e.key==="Enter")chatAddMember()};
var chatPlusBtn=$("chatplus");
if(chatPlusBtn)chatPlusBtn.onclick=chatNewGroup;
var chatNewB=$("chatnew");if(chatNewB)chatNewB.onclick=chatNewGroup;
var chatCloseB=$("chatclose");if(chatCloseB)chatCloseB.onclick=chatClose;
var toastEl=$("toast");
if(toastEl)toastEl.onclick=function(){chatToastHide();if(chatP.hidden)chatOpen()};
back.onclick=function(){chatSel=null;chatPub=false;chatView.hidden=true;chatList.hidden=false;chatErr.hidden=true;callBtns(false);chatRefresh()};
chatB.onclick=function(){if(chatOff())return;if(chatP.hidden)chatOpen();else chatClose()};
chatFriendB.onclick=chatAsk;
chatFriendInput.onkeydown=function(e){if(e.key==="Enter")chatAsk()};
chatSendB.onclick=chatSend;
chatInput.onkeydown=function(e){if(e.key==="Enter")chatSend()};
function chatOpen(){if(chatOff())return;chatP.hidden=false;chatB.setAttribute("aria-expanded","true");chatSel=null;chatG=null;chatPub=false;chatView.hidden=true;callBtns(false);chatNewView.hidden=true;chatList.hidden=false;chatAddRow.hidden=true;chatErr.hidden=true;if(delModal)delModal.hidden=true;chatRefresh();chatPoll();setTimeout(function(){chatFriendInput.focus()},0)}
function chatClose(){chatP.hidden=true;chatB.setAttribute("aria-expanded","false");stopCam();chatStop();if(delModal)delModal.hidden=true}
function chatStop(){if(chatTimer){clearInterval(chatTimer);chatTimer=null}}
function chatPoll(){chatStop();if(chatOff())return;chatTimer=setInterval(function(){if(chatP.hidden||document.hidden||chatOff())return;if(chatSel||chatPub)chatLoad();else chatRefresh()},4000)}
function chatToast(t){if(chatOff())return;var e=$("toast");if(!e)return;e.textContent=t;e.hidden=false;if(toastTimer)clearTimeout(toastTimer);toastTimer=setTimeout(function(){e.hidden=true},2000)}
function chatToastHide(){var e=$("toast");if(e)e.hidden=true;if(toastTimer){clearTimeout(toastTimer);toastTimer=null}}
function setDot(n){
n=Math.max(0,Number(n)||0);
if(chatOff())n=0;
var first=lastUnread===null;
if(chatDot){chatDot.textContent=String(n);chatDot.hidden=!n}
if(chatBadge&&chatBadgeCount&&chatBadgeTxt){chatBadgeCount.textContent=String(n);chatBadgeTxt.textContent=n===1?"nieuw bericht":"nieuwe berichten";chatBadge.hidden=!(n&&chatP&&chatP.hidden);chatBadge.setAttribute("aria-label",n===1?"1 nieuw bericht in de chat":n+" nieuwe berichten in de chat")}
if(!first&&n>lastUnread&&chatP&&chatP.hidden)chatToast(n>1?n+" nieuwe berichten in de chat":"Nieuw bericht in de chat");
lastUnread=n}
function chatFlash(t){chatMsg.textContent=t;chatMsg.hidden=false}
function chatRefresh(){
if(chatOff()){setDot(0);return}
if(!chatToken()){setDot(0);chatFriendsBox.innerHTML="";chatReq.innerHTML="";chatSent.textContent="";chatFlash("Log in om te chatten.");return}
chatCall("/api/social/state").then(function(j){
chatFriends=j.friends||[];
var req=j.requests||[],sent=j.sent||[];
chatReq.innerHTML="";
req.forEach(function(r){
var box=el("div","sbr");box.appendChild(el("span","sbn",r.name));
var btns=el("span","row");btns.style.margin="0";
var y=el("button","btn","Accepteer");y.style.padding="6px 10px";
var n=el("button","btn ghost","Weiger");n.style.padding="6px 10px";
y.onclick=function(){chatReply(r.id,true)};n.onclick=function(){chatReply(r.id,false)};
btns.appendChild(y);btns.appendChild(n);box.appendChild(btns);chatReq.appendChild(box)});
chatFriendsBox.innerHTML="";
if(!chatFriends.length)chatFriendsBox.appendChild(el("div","hint","Nog geen vrienden. Vul de naam van je vriend hierboven in."));
chatFriends.forEach(function(f){
var item=el("div","chatitem");
var b=el("button","sbr chatfriend");b.type="button";b.appendChild(el("span","sbn",f.name));
if(f.online)b.appendChild(el("span","online","online"));
if(f.unread)b.appendChild(el("span","dot",String(f.unread)));
b.onclick=function(){chatWith(f)};
var x=el("button","chatx","×");x.type="button";x.setAttribute("aria-label","Chat met "+f.name+" verwijderen");x.title="Chat verwijderen";
x.onclick=function(e){e.stopPropagation();askChatDelete(f)};
item.onmouseenter=function(){item.classList.add("showx")};item.onmouseleave=function(){item.classList.remove("showx")};
item.appendChild(b);item.appendChild(x);chatFriendsBox.appendChild(item)});
chatSent.textContent=sent.length?"In afwachting: "+sent.join(", "):"";
var groups=j.groups||[];
chatGroupsBox.innerHTML="";
if(!groups.length)chatGroupsBox.appendChild(el("div","hint","Nog geen groepen. Druk op ＋ om er een te maken."));
groups.forEach(function(g){
var item=el("div","chatitem");
var b=el("button","sbr chatfriend");b.type="button";b.appendChild(el("span","sbn",g.name+" · "+g.count));
if(g.unread)b.appendChild(el("span","dot",String(g.unread)));
b.onclick=function(){chatGroupOpen(g)};
var x=el("button","chatx","×");x.type="button";x.setAttribute("aria-label","Chat van groep "+g.name+" verwijderen");x.title="Chat verwijderen";
x.onclick=function(e){e.stopPropagation();askGroupDelete(g)};
item.onmouseenter=function(){item.classList.add("showx")};item.onmouseleave=function(){item.classList.remove("showx")};
item.appendChild(b);item.appendChild(x);chatGroupsBox.appendChild(item)});
setDot(chatFriends.reduce(function(a,f){return a+(f.unread||0)},0)+req.length+groups.reduce(function(a,g){return a+(g.unread||0)},0));
if(chatSel)chatFriends.forEach(function(f){if(f.id===chatSel.id)chatWhoSet(f.name,f.online)});
}).catch(function(e){if(e.code==="login")chatFlash("Je sessie is verlopen. Log opnieuw in.")})}
function askDelete(title,text,fn){if(!delModal)return;delTitle.textContent=title;delText.textContent=text;delAction=fn;delModal.hidden=false}
function closeAfterDelete(){chatSel=null;chatG=null;chatView.hidden=true;chatList.hidden=false;chatRefresh();chatPoll()}
function askChatDelete(f){
askDelete("Chat verwijderen?","Alle berichten van deze chat worden gewist, ook bij "+f.name+". "+f.name+" blijft in je lijst.",function(){
chatCall("/api/social/clear",{method:"POST",body:{with:f.id}}).then(function(){closeAfterDelete()}).catch(function(){chatFlash("Verwijderen lukte niet. Probeer opnieuw.")})})}
function askGroupDelete(g){
askDelete("Chat verwijderen?","Alle berichten van deze groep worden gewist, ook bij de andere leden. De groep blijft bestaan.",function(){
chatCall("/api/group/clear",{method:"POST",body:{gid:g.id}}).then(function(){closeAfterDelete()}).catch(function(){chatFlash("Verwijderen lukte niet. Probeer opnieuw.")})})}
function chatReply(id,accept){chatCall("/api/social/reply",{method:"POST",body:{id:id,accept:accept}}).then(function(){chatRefresh()}).catch(function(){})}
function chatAsk(){
var n=chatFriendInput.value.trim();if(!n)return;
chatFriendB.disabled=true;
chatCall("/api/social/ask",{method:"POST",body:{name:n}}).then(function(j){chatFriendInput.value="";chatFriendB.disabled=false;chatFlash(j.now?"Jullie zijn nu vrienden.":"Uitnodiging verstuurd naar "+(j.sent||n)+".");chatRefresh()}).catch(function(e){chatFriendB.disabled=false;chatFlash(e.code==="user_not_found"?"Die naam bestaat niet.":e.code==="self"?"Dat is je eigen naam.":e.code==="already"?"Jullie zijn al vrienden.":"Er ging iets mis. Probeer opnieuw.")})}
function clearPhoto(){chatPhoto=null;if(chatPhotoPrev)chatPhotoPrev.hidden=true;if(chatPhotoImg)chatPhotoImg.removeAttribute("src")}
function renderMembers(){
if(!gListBox)return;
gListBox.innerHTML="";
if(!gMemberData.length){gListBox.appendChild(el("div","hint","Geen leden gevonden."));return}
gMemberData.forEach(function(m){var row=el("div","gitem");row.appendChild(el("span","",m.name));if(user&&m.name===user)row.appendChild(el("span","me","jij"));gListBox.appendChild(row)})}
var camStream=null,camTimer=null;
function stopCam(){if(camTimer){clearTimeout(camTimer);camTimer=null}if(camStream){camStream.getTracks().forEach(function(t){try{t.stop()}catch(e){}});camStream=null}if(camVideo)camVideo.srcObject=null;if(camPanel)camPanel.hidden=true;if(camChoice)camChoice.hidden=true}
function camEncode(cv){var qs=[0.75,0.6,0.45];var i=0;var out=cv.toDataURL("image/jpeg",qs[0]);while(out.length>380000&&i<qs.length-1){i++;out=cv.toDataURL("image/jpeg",qs[i])}return out.length<=380000?out:null}
function setPhoto(data){if(!data){chatErr.textContent="De foto is te groot. Kies een kleinere foto.";chatErr.hidden=false;return}chatPhoto=data;chatPhotoImg.src=data;chatPhotoPrev.hidden=false;chatErr.hidden=true;stopCam();chatInput.focus()}
function openChoice(){if(!camChoice)return;if(!camChoice.hidden){camChoice.hidden=true;return}stopCam();camChoice.hidden=false;if(gListBox)gListBox.hidden=true}
function camReady(s){camStream=s;camVideo.srcObject=s;var p=camVideo.play();if(p&&p.catch)p.catch(function(){});shotBtn.disabled=false;camMsg.hidden=true;if(camTimer){clearTimeout(camTimer);camTimer=null}}
function camFail(msg){shotBtn.disabled=true;camMsg.textContent=msg;camMsg.hidden=false;if(camTimer){clearTimeout(camTimer);camTimer=null}}
function openCam(){
if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){camPanel.hidden=false;camFail("Deze browser kan geen camera gebruiken. Klik op Bestand kiezen.");return}
camChoice.hidden=true;camPanel.hidden=false;camMsg.hidden=true;shotBtn.disabled=true;if(gListBox)gListBox.hidden=true;
if(camStream){shotBtn.disabled=false;return}
camTimer=setTimeout(function(){if(!camStream){camMsg.textContent="De camera wacht op toestemming. Klik op Toestaan in de melding van je browser.";camMsg.hidden=false}},8000);
var md=navigator.mediaDevices;
var ask=md.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:960}},audio:false}).catch(function(e){
if(e&&(e.name==="OverconstrainedError"||e.name==="NotFoundError"))return md.getUserMedia({video:true,audio:false});
throw e});
ask.then(camReady).catch(function(e){
camFail(e&&e.name==="NotAllowedError"?"De camera is geblokkeerd. Klik op het slotje links in de adresbalk en geef de camera toestemming. Of klik op Bestand kiezen.":"Geen camera gevonden. Sluit je camera aan of klik op Bestand kiezen.")})}
function takeShot(){
if(!camStream||!camVideo||!camVideo.videoWidth){camMsg.textContent="De camera is nog niet klaar. Wacht even en probeer opnieuw.";camMsg.hidden=false;return}
var w=camVideo.videoWidth,h=camVideo.videoHeight;var k=Math.min(1,900/Math.max(w,h));var cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));var ctx=cv.getContext("2d");ctx.translate(cv.width,0);ctx.scale(-1,1);ctx.drawImage(camVideo,0,0,cv.width,cv.height);setPhoto(camEncode(cv))}
function shrinkImage(file,cb){
var url=URL.createObjectURL(file);var img=new Image();
img.onload=function(){var w=img.width||800,h=img.height||800;var k=Math.min(1,900/Math.max(w,h));var cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(url);cb(camEncode(cv))};
img.onerror=function(){URL.revokeObjectURL(url);cb(null)};
img.src=url}
function photoElement(id){
var im=el("img","msgimg");im.alt="Foto";var c=photoCache[id];
if(c&&c!=="fail"){im.src=c;return im}
if(c==="fail"||c===null)return im;
photoCache[id]=null;
fetch("/api/social/photo?id="+encodeURIComponent(id),{headers:{Authorization:"Bearer "+chatToken()}}).then(function(r){if(!r.ok)throw new Error("x");return r.blob()}).then(function(b){var u=URL.createObjectURL(b);photoCache[id]=u;im.src=u}).catch(function(){photoCache[id]="fail"});
return im}
function openPublic(){callBtns(false);chatSel=null;chatG=null;chatPub=true;chatList.hidden=true;chatNewView.hidden=true;chatView.hidden=false;chatAddRow.hidden=true;chatWho.textContent="Public chat";chatMsgs.innerHTML="";chatErr.hidden=true;chatInput.value="";clearPhoto();stopCam();gListBtn.hidden=true;gListBox.hidden=true;gMemberData=[];if(camChoice)camChoice.hidden=true;chatDelBtn.hidden=true;chatSig="";chatLoad();setTimeout(function(){chatInput.focus()},0)}
function chatWhoSet(name,online){chatWho.textContent=name;if(online)chatWho.appendChild(el("span","online","online"))}
function chatWith(f){callBtns(true);chatSel=f;chatG=null;chatPub=false;chatList.hidden=true;chatNewView.hidden=true;chatView.hidden=false;chatAddRow.hidden=true;chatWhoSet(f.name,f.online);chatMsgs.innerHTML="";chatErr.hidden=true;chatInput.value="";clearPhoto();stopCam();gListBtn.hidden=true;gListBox.hidden=true;gMemberData=[];if(camChoice)camChoice.hidden=true;chatDelBtn.hidden=false;chatDelBtn.setAttribute("aria-label","Chat verwijderen");chatSig="";chatLoad();setTimeout(function(){chatInput.focus()},0)}
function chatNewGroup(){
if(!chatP.hidden&&!chatNewView.hidden){chatClose();return}
chatP.hidden=false;chatB.setAttribute("aria-expanded","true");callBtns(false);
chatSel=null;chatG=null;chatList.hidden=true;chatView.hidden=true;chatAddRow.hidden=true;chatNewView.hidden=false;
gmsg.hidden=true;gname.value="";gmembers.value="";chatPoll();setTimeout(function(){gname.focus()},0)}
function chatGroupOpen(g){
callBtns(false);chatSel=null;chatG=g;chatPub=false;chatList.hidden=true;chatNewView.hidden=true;chatView.hidden=false;
chatWho.textContent=g.name;chatAddRow.hidden=(g.count||0)>=15;chatMsgs.innerHTML="";chatErr.hidden=true;chatInput.value="";clearPhoto();stopCam();gListBtn.hidden=false;gListBox.hidden=true;gMemberData=[];if(camChoice)camChoice.hidden=true;chatDelBtn.hidden=false;chatDelBtn.setAttribute("aria-label","Chat verwijderen");chatSig="";
chatLoad();setTimeout(function(){chatInput.focus()},0)}
function chatCreate(){
var names=gmembers.value.split(",").map(function(s){return s.trim()}).filter(Boolean);
if(!names.length){gmsg.textContent="Vul minstens één naam in.";gmsg.hidden=false;return}
if(names.length>14){gmsg.textContent="Maximaal 14 anderen, met jou erbij 15.";gmsg.hidden=false;return}
gmake.disabled=true;gmsg.hidden=true;
chatCall("/api/group/create",{method:"POST",body:{name:gname.value,members:names}}).then(function(j){
gmake.disabled=false;chatNewView.hidden=true;chatList.hidden=false;
chatRefresh();chatGroupOpen({id:j.group.id,name:j.group.name,count:names.length+1,unread:0})}).catch(function(e){
gmake.disabled=false;
gmsg.textContent=e.code==="user_not_found"?("Die naam bestaat niet: "+((e.data&&e.data.name)||"?")+"."):e.code==="empty_group"?"Kies minstens één iemand anders.":"De groep maken lukte niet. Probeer opnieuw.";
gmsg.hidden=false})}
function chatAddMember(){
if(!chatG)return;
var n=chatAddInp.value.trim();if(!n)return;
chatAddBtn.disabled=true;chatErr.hidden=true;
chatCall("/api/group/add",{method:"POST",body:{gid:chatG.id,name:n}}).then(function(){
chatAddBtn.disabled=false;chatAddInp.value="";chatLoad();chatRefresh()}).catch(function(e){
chatAddBtn.disabled=false;
chatErr.textContent=e.code==="full"?"De groep is vol (15 leden).":e.code==="user_not_found"?"Die naam bestaat niet.":"Toevoegen lukte niet. Probeer opnieuw.";chatErr.hidden=false})}
function chatLoad(){
if(chatPub){
chatCall("/api/public/chat").then(function(j){
var psig=(j.messages||[]).map(function(m){return m.created+"|"+(m.mine?1:0)+"|"+(m.photo||"")}).join(";")+"#pub";
if(psig===chatSig){chatRefresh();return}
chatSig=psig;
var pstick=chatStick||(chatMsgs.scrollHeight-chatMsgs.scrollTop-chatMsgs.clientHeight<80);var ptop=chatMsgs.scrollTop;chatStick=false;
chatMsgs.innerHTML="";
(j.messages||[]).forEach(function(m){var d=el("div","msg"+(m.mine?" me":""));if(!m.mine)d.appendChild(el("b","msgname",m.name));if(m.body)d.appendChild(linkify(m.body));if(m.photo)d.appendChild(photoElement(m.photo));d.appendChild(el("small","",chatTime(m.created)));chatMsgs.appendChild(d)});
chatMsgs.scrollTop=pstick?chatMsgs.scrollHeight:ptop;
chatRefresh()}).catch(function(){chatErr.textContent="De publieke chat werkt nu niet. Probeer opnieuw.";chatErr.hidden=false});
return}
if(chatG){
chatCall("/api/group/chat?gid="+encodeURIComponent(chatG.id)).then(function(j){
chatWho.textContent=j.name;chatAddRow.hidden=(j.members||[]).length>=15;
gMemberData=(j.members||[]).map(function(m){return{id:m.id,name:m.name}});gListBtn.textContent="Leden ("+gMemberData.length+")";if(!gListBox.hidden)renderMembers();
var gsig=(j.messages||[]).map(function(m){return m.created+"|"+(m.mine?1:0)+"|"+(m.photo||"")+"|"+(m.seenNames?m.seenNames.join(","):"")}).join(";");
if(gsig===chatSig){chatRefresh();return}
chatSig=gsig;
var gstick=chatStick||(chatMsgs.scrollHeight-chatMsgs.scrollTop-chatMsgs.clientHeight<80);var gtop=chatMsgs.scrollTop;chatStick=false;
chatMsgs.innerHTML="";
var lastOwnG=null,lastSeenNames=[];
(j.messages||[]).forEach(function(m){var d=el("div","msg"+(m.mine?" me":""));if(!m.mine)d.appendChild(el("b","msgname",m.name));if(m.body)d.appendChild(linkify(m.body));if(m.photo)d.appendChild(photoElement(m.photo));d.appendChild(el("small","",chatTime(m.created)));if(m.mine){lastOwnG=d;lastSeenNames=m.seenNames||[]}chatMsgs.appendChild(d)});
if(lastOwnG){var st="✓ Verzonden";if(lastSeenNames.length){var ns=lastSeenNames.slice(0,3).join(", ");var rest=lastSeenNames.length-3;if(rest>0)ns+=" en "+rest+(rest===1?" ander":" anderen");st="✓✓ Gezien door "+ns}var sm=el("small","msgstate",st);if(lastSeenNames.length>3)sm.title=lastSeenNames.join(", ");lastOwnG.appendChild(sm)}
chatMsgs.scrollTop=gstick?chatMsgs.scrollHeight:gtop;
chatRefresh()}).catch(function(){chatErr.textContent="De groepschat werkt nu niet. Probeer opnieuw.";chatErr.hidden=false});
return}
if(!chatSel)return;
chatCall("/api/social/chat?with="+encodeURIComponent(chatSel.id)).then(function(j){
var fsig=(j.messages||[]).map(function(m){return m.created+"|"+(m.mine?1:0)+"|"+(m.photo||"")+"|"+(m.seen?1:0)}).join(";")+"#"+(j.name||"");
if(fsig===chatSig){chatRefresh();return}
chatSig=fsig;
var fstick=chatStick||(chatMsgs.scrollHeight-chatMsgs.scrollTop-chatMsgs.clientHeight<80);var ftop=chatMsgs.scrollTop;chatStick=false;
chatMsgs.innerHTML="";
var lastOwn=null,lastSeen=false;
(j.messages||[]).forEach(function(m){var d=el("div","msg"+(m.mine?" me":""));if(m.body)d.appendChild(linkify(m.body));if(m.photo)d.appendChild(photoElement(m.photo));d.appendChild(el("small","",chatTime(m.created)));if(m.mine){lastOwn=d;lastSeen=!!m.seen}chatMsgs.appendChild(d)});
if(lastOwn)lastOwn.appendChild(el("small","msgstate",lastSeen?"✓✓ Gezien door "+(j.name||chatSel.name):"✓ Verzonden"));
chatMsgs.scrollTop=fstick?chatMsgs.scrollHeight:ftop;
chatRefresh()}).catch(function(){chatErr.textContent="De chat werkt nu niet. Probeer opnieuw.";chatErr.hidden=false})}
function chatSend(){
var v=chatInput.value.trim();var img=chatPhoto;if((!v&&!img)||(!chatSel&&!chatG&&!chatPub))return;
chatSendB.disabled=true;chatErr.hidden=true;
var body=chatPub?{body:v}:chatG?{gid:chatG.id,body:v}:{to:chatSel.id,body:v};
if(img)body.image=img;
var req=chatPub?chatCall("/api/public/send",{method:"POST",body:body}):chatG?chatCall("/api/group/send",{method:"POST",body:body}):chatCall("/api/social/send",{method:"POST",body:body});
req.then(function(){chatInput.value="";chatSendB.disabled=false;clearPhoto();chatStick=true;chatLoad()}).catch(function(e){chatSendB.disabled=false;chatErr.textContent=e.code==="bad_image"?"De foto is te groot. Kies een kleinere foto.":(e.code==="not_friend"||e.code==="not_member")?"Je zit niet meer in deze chat.":"Bericht niet verstuurd. Probeer opnieuw.";chatErr.hidden=false})}
setInterval(function(){if(chatOff()||!chatToken()||document.hidden)return;chatCall("/api/social/state").then(function(j){setDot((j.friends||[]).reduce(function(a,f){return a+(f.unread||0)},0)+(j.requests||[]).length+(j.groups||[]).reduce(function(a,g){return a+(g.unread||0)},0))}).catch(function(){})},20000);
var callBtnA=el("button","btn ghost","📞"),callBtnV=el("button","btn ghost","📹");
callBtnA.type="button";callBtnV.type="button";
callBtnA.title="Bellen";callBtnV.title="Video bellen";
callBtnA.setAttribute("aria-label","Bellen");callBtnV.setAttribute("aria-label","Video bellen");
callBtnA.hidden=true;callBtnV.hidden=true;
chatHeadEl.insertBefore(callBtnA,chatDelBtn);chatHeadEl.insertBefore(callBtnV,chatDelBtn);
function callBtns(on){callBtnA.hidden=!on;callBtnV.hidden=!on}
var callPanel=el("div","callpanel");callPanel.hidden=true;
var callVideo=document.createElement("video");callVideo.autoplay=true;callVideo.playsInline=true;callVideo.setAttribute("playsinline","");
var callLocal=document.createElement("video");callLocal.className="calllocal";callLocal.autoplay=true;callLocal.muted=true;callLocal.playsInline=true;callLocal.setAttribute("playsinline","");
var callName=el("b","","");var callState=el("div","hint","Verbinden…");
var callBtnsRow=el("div","chatrow");var callMute=el("button","btn ghost","🔇 Geluid uit");callMute.type="button";var callHangBtn=el("button","btn","Ophangen");callHangBtn.type="button";callBtnsRow.appendChild(callMute);callBtnsRow.appendChild(callHangBtn);
callPanel.appendChild(callVideo);callPanel.appendChild(callLocal);callPanel.appendChild(callName);callPanel.appendChild(callState);callPanel.appendChild(callBtnsRow);
document.body.appendChild(callPanel);
var callBanner=el("div","callbanner");callBanner.hidden=true;var callBannerText=el("b","","");
var callBannerRow=el("div","chatrow");var callYes=el("button","btn","Aannemen");callYes.type="button";var callNo=el("button","btn ghost","Weigeren");callNo.type="button";callBannerRow.appendChild(callYes);callBannerRow.appendChild(callNo);
callBanner.appendChild(callBannerText);callBanner.appendChild(callBannerRow);document.body.appendChild(callBanner);
var callPc=null,callStream=null,callId=null,callKind="audio",callMode="",callMuted=false,callIceGot=0,callStarting=false,callBannerJob=null,callPollT=null,callTimeT=null;
function callFailText(e){
if(e&&e.name==="NotAllowedError")return "Je moet de microfoon toestaan. Klik op Toestaan in de melding van je browser.";
if(e&&e.name==="NotFoundError")return "Er is geen microfoon gevonden.";
return "Bellen lukt niet in deze browser."}
function callCleanup(){
if(callTimeT){clearTimeout(callTimeT);callTimeT=null}
if(callPollT){clearInterval(callPollT);callPollT=null}
if(callPc){try{callPc.close()}catch(e){}callPc=null}
if(callStream){callStream.getTracks().forEach(function(t){try{t.stop()}catch(e){}});callStream=null}
callVideo.srcObject=null;callLocal.srcObject=null;
callPanel.hidden=true;callBanner.hidden=true;
callBannerJob=null;callId=null;callMode="";callKind="audio";callMuted=false;callIceGot=0;callStarting=false;
callMute.textContent="🔇 Geluid uit"}
function callHang(){
var id=callId;callCleanup();
if(id)chatCall("/api/call/end",{method:"POST",body:{id:id}}).catch(function(){})}
function callMedia(kind){
var md=navigator.mediaDevices;
if(!md||!md.getUserMedia)return Promise.reject(new Error("no_media"));
if(kind!=="video")return md.getUserMedia({audio:true});
return md.getUserMedia({audio:true,video:{facingMode:"user"}}).catch(function(e){
if(e&&(e.name==="OverconstrainedError"||e.name==="NotFoundError"))return md.getUserMedia({audio:true,video:true});
throw e})}
function callNewPc(stream){
var pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});
callPc=pc;
pc.onicecandidate=function(e){
if(e&&e.candidate&&callId)chatCall("/api/call/ice",{method:"POST",body:{id:callId,ice:JSON.stringify(e.candidate)}}).catch(function(){})};
pc.ontrack=function(e){
if(e.streams&&e.streams[0]){callVideo.srcObject=e.streams[0];var p=callVideo.play();if(p&&p.catch)p.catch(function(){})}};
pc.onconnectionstatechange=function(){
if(!callPc)return;
var s=pc.connectionState;
if(s==="connected")callState.textContent="Verbonden";
else if(s==="failed")callState.textContent="De verbinding is weg."};
stream.getTracks().forEach(function(t){try{pc.addTrack(t,stream)}catch(e){}});
return pc}
function callPollOnce(){
if(!chatToken())return;
chatCall("/api/call/state").then(function(j){
var c=j.call;
if(!callId){
if(c&&c.incoming&&c.offer&&!chatOff()){
callBannerJob={id:c.id,name:c.name,kind:c.kind,offer:c.offer};
callBannerText.textContent=c.name+(c.kind==="video"?" videobelt":" belt");
callBanner.hidden=false}
return}
if(!c||c.status==="end"){callHang();return}
if(callMode==="out"&&callPc&&c.answer&&!callPc.remoteDescription){
try{callPc.setRemoteDescription(JSON.parse(c.answer)).catch(function(){})}catch(e){}}
if(!callPc||!callPc.remoteDescription)return;
var list=c.ice||[];
while(callIceGot<list.length){
var raw=list[callIceGot];callIceGot++;
try{callPc.addIceCandidate(JSON.parse(raw)).catch(function(){})}catch(e){}
}
}).catch(function(){})}
function callPollStart(){if(callPollT)return;callPollT=setInterval(callPollOnce,1500);callPollOnce()}
function callStart(kind){
if(!chatSel||callId||callStarting)return;
var who=chatSel;
callStarting=true;callKind=kind;callMode="out";
callName.textContent=who.name;callState.textContent="Verbinden…";
callVideo.style.display=kind==="video"?"":"none";
callLocal.style.display=kind==="video"?"":"none";
callPanel.hidden=false;
callMedia(kind).then(function(s){
callStream=s;callLocal.srcObject=s;
var p=callLocal.play();if(p&&p.catch)p.catch(function(){});
var pc=callNewPc(s);
return pc.createOffer().then(function(o){return pc.setLocalDescription(o)}).then(function(){
return chatCall("/api/call/start",{method:"POST",body:{to:who.id,kind:kind,offer:JSON.stringify(pc.localDescription)}})}).then(function(j){
callStarting=false;callId=j.id;callPollStart();
callTimeT=setTimeout(function(){if(callMode==="out"&&callId&&callPc&&!callPc.remoteDescription){callState.textContent="Geen antwoord.";callHang()}},60000)})
}).catch(function(e){
callStarting=false;callState.textContent=callFailText(e);
setTimeout(function(){if(!callId)callCleanup()},4000)})}
function callAnswer(){
var job=callBannerJob;if(!job||callId)return;
callBanner.hidden=true;callBannerJob=null;
callId=job.id;callKind=job.kind;callMode="in";
callName.textContent=job.name;callState.textContent="Verbinden…";
callVideo.style.display=job.kind==="video"?"":"none";
callLocal.style.display=job.kind==="video"?"":"none";
callPanel.hidden=false;
callMedia(job.kind).then(function(s){
callStream=s;callLocal.srcObject=s;
var p=callLocal.play();if(p&&p.catch)p.catch(function(){});
var pc=callNewPc(s);
return pc.setRemoteDescription(JSON.parse(job.offer)).then(function(){return pc.createAnswer()}).then(function(a){return pc.setLocalDescription(a)}).then(function(){
return chatCall("/api/call/accept",{method:"POST",body:{id:job.id,answer:JSON.stringify(pc.localDescription)}})}).then(function(){callPollStart()})
}).catch(function(e){callState.textContent=callFailText(e);setTimeout(callHang,4000)})}
function callDecline(){
var job=callBannerJob;if(!job)return;
callBanner.hidden=true;callBannerJob=null;
chatCall("/api/call/end",{method:"POST",body:{id:job.id}}).catch(function(){})}
callHangBtn.onclick=callHang;
callMute.onclick=function(){
if(!callStream)return;
callMuted=!callMuted;
callStream.getAudioTracks().forEach(function(t){t.enabled=!callMuted});
callMute.textContent=callMuted?"🔊 Geluid aan":"🔇 Geluid uit"};
callYes.onclick=callAnswer;callNo.onclick=callDecline;
callBtnA.onclick=function(){callStart("audio")};
callBtnV.onclick=function(){callStart("video")};
setInterval(function(){
if(chatOff()||!chatToken()||document.hidden||callId)return;
chatCall("/api/call/state").then(function(j){
var c=j.call;
if(c&&c.incoming&&c.offer&&!callId){
callBannerJob={id:c.id,name:c.name,kind:c.kind,offer:c.offer};
callBannerText.textContent=c.name+(c.kind==="video"?" videobelt":" belt");
callBanner.hidden=false}
else if(callBannerJob&&!callId){callBanner.hidden=true;callBannerJob=null}
}).catch(function(){})},4000);
chatBootRefresh=chatRefresh;
}
var BUILD=(function(){var s=document.querySelector('script[src*="data/app.js"]');var m=s&&s.src.match(/[?&]v=([0-9]+)/);return m?m[1]:"0"})();
var updBox=el("div","update");updBox.id="updatebox";updBox.hidden=true;
var updText=el("div","");updText.appendChild(el("b","","Er is een update."));updText.appendChild(el("small","","Herlaad de pagina om de nieuwe versie te gebruiken."));
var updBtn=el("button","btn","Herlaad");updBtn.onclick=function(){var u=new URL(location.href);u.searchParams.set("u",String(Date.now()));location.replace(u.toString())};
var updDismissed=false;
var updX=el("button","btn ghost","×");updX.setAttribute("aria-label","Sluit de melding");updX.onclick=function(){updDismissed=true;updBox.hidden=true};
updBox.appendChild(updText);updBox.appendChild(updBtn);updBox.appendChild(updX);
document.body.appendChild(updBox);
function applyUpdate(html){
var m=String(html||"").match(/data\/app\.js\?v=([0-9]+)/);
if(!m)return;
if(m[1]!==BUILD&&!updDismissed)updBox.hidden=false}
function checkUpdate(){
fetch(location.pathname,{cache:"reload"}).then(function(r){if(!r.ok)throw new Error("x");return r.text()}).then(applyUpdate).catch(function(){
fetch("/?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.text()}).then(applyUpdate).catch(function(){})})}
setTimeout(checkUpdate,8000);
setInterval(checkUpdate,60000);

boot();
