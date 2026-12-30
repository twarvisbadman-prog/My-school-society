(()=>{const init=()=>{
const root=document.documentElement;if(root.dataset.shSidebarReady)return;root.dataset.shSidebarReady="1";
const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const I={home:'<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',upload:'<path d="M12 5v14M5 12h14"/>',grid:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',spark:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 5a3.5 3.5 0 0 1 0 7M18 15c2 1 3 3 3 5"/>',mail:'<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',book:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',scan:'<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16"/>',chat:'<path d="M21 12a9 9 0 0 1-13 8l-5 1 1-5a9 9 0 1 1 17-4z"/>',calc:'<path d="M5 3h14v18H5zM8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1M16 16h0"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>',heart:'<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
// read sign-in state from the page before the old menu is replaced
const pill=document.querySelector('.mainnav .profile-pill,.mobile-user-card,.profile-edit-link');
const loggedIn=!!(pill||document.getElementById("userPillBtn"));
const loggedOut=!loggedIn&&!!document.querySelector('a[href^="/login/"]');
const profile=pill&&pill.getAttribute("href");
const item=(h,l)=>'<a href="'+h+'"><span>'+l+'</span></a>';
const group=t=>'<p class="sh-label">'+t+'</p>';
let overlay=document.querySelector("#sidebarOverlay,.sidebar-overlay");if(!overlay){overlay=document.createElement("div");overlay.className="sidebar-overlay";document.body.appendChild(overlay)}overlay.id=overlay.id||"sidebarOverlay";
let sidebar=document.querySelector("#studentHubSidebar,#sidebar,.sidebar");
if(!sidebar){sidebar=document.createElement("aside");sidebar.id="studentHubSidebar";sidebar.className="sidebar";document.body.appendChild(sidebar)}
sidebar.innerHTML='<div class="sh-head"><img src="/logo2.png" alt=""><strong>Student Hub</strong><button type="button" class="sh-close" aria-label="Close menu">'+svg(I.close)+'</button></div><nav class="sh-nav">'
+item("/","Home","home")+item("/browse/","Browse","search")+item("/upload/","Upload","upload")
+(loggedIn?item("/dashboard/","Dashboard","grid"):"")
+group("Study")+item("/quiz/","Daily Quiz","bolt")+item("/autoquiz/","AutoQuiz AI","spark")+item("/leaderboard/","Leaderboard","trophy")+group("Connect")+item("/community/","Community","users")
+(loggedIn?item("/social/","Messages","mail"):"")
+item("/chat/","Chat","chat")+group("More")+item("/free_course/","Free Courses","book")+item("/scanner/","Scanner","scan")+item("/calculator/","Calculator","calc")
+(profile?item(profile,"Profile","user"):"")
+item("/about/","About","info")+item("/aboutcreator/","About Creator","user")+item("/privacy/","Privacy Policy","info")+item("/terms/","Terms","info")
+'<p class="sh-label">Preferences</p><button type="button" class="sh-theme"><span></span></button><hr>'
+item("https://wa.me/255740706007","Chat on WhatsApp","chat")+item("https://snippe.me/pay/support-student-hub","Support Us","heart")
+(loggedOut?'<div class="sh-auth"><a class="sh-in" href="/login/">Sign In</a><a class="sh-up" href="/signup/">Sign Up</a></div>':"")
+(loggedIn?'<a class="sh-out" href="/logout/">Log out</a>':"")+'<hr><small>© '+new Date().getFullYear()+' Student Hub · All rights reserved.</small></nav>'
+'<svg class="sh-lines" viewBox="0 0 320 200" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 150C40 90 110 190 180 135S290 90 360 130"/><path d="M-20 172C50 118 110 205 190 158S290 118 360 156"/><path d="M-20 192C60 150 120 220 200 182S300 150 360 180"/></svg>';
let trigger=document.getElementById("menuToggle");
if(!trigger){trigger=document.createElement("button");trigger.type="button";trigger.className="sh-menu-trigger";if(!document.querySelector("nav#nav"))document.body.appendChild(trigger)}
trigger.classList.add("sh-burger");trigger.setAttribute("aria-label","Open menu");trigger.innerHTML=svg(I.menu);
// one top bar for every page: logo, messages, notifications, streak, profile, menu
if(!/^\/(login|signup|forgot-password|reset-password|auth|chat|social|scanner|view|text)(\/|$)/.test(location.pathname)){
const el=(tag,cls,html)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(html)n.innerHTML=html;return n};
let nav=document.querySelector("nav.mainnav");
if(!nav){nav=el("nav","mainnav sh-made");const old=document.querySelector("nav#nav");if(old)old.style.display="none";document.body.prepend(nav);document.body.classList.add("sh-has-header")}
const bar=el("div","sh-bar",'<a class="sh-logo" href="/"><img src="/student-hub-header.svg?v=3" alt="Student Hub"></a><div class="sh-actions"></div>'),acts=bar.lastChild;
nav.appendChild(bar);nav.classList.add("sh-ready");acts.appendChild(trigger);trigger.classList.remove("sh-menu-trigger");
const mode=el("button","sh-icon sh-mode");mode.type="button";mode.setAttribute("aria-label","Switch light or dark mode");
const logo=bar.querySelector(".sh-logo img");const paint=()=>{const d=root.getAttribute("data-theme")==="dark";mode.innerHTML=svg(d?I.sun:I.moon)+"<span>"+(d?"Light":"Dark")+"</span>";logo.src=d?"/student-hub-header-dark.svg?v=1":"/student-hub-header.svg?v=3"};
mode.addEventListener("click",()=>themeBtn.click());new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:["data-theme"]});acts.insertBefore(mode,trigger);paint();
const bell='<path d="M6 9a6 6 0 0 1 12 0c0 7 3 7 3 8H3c0-1 3-1 3-8M10 21h4"/>';
fetch("/api/me/",{credentials:"same-origin"}).then(r=>r.json()).then(d=>{
if(!d.logged_in){
const guest=document.createElement("div");guest.className="sh-guest-cta";guest.setAttribute("role","group");guest.setAttribute("aria-label","Account access");
guest.innerHTML='<a class="sh-guest-login" href="/login/"><span>Already have an account?</span> Sign in</a><a class="sh-guest-signup" href="/signup/">Create account <span aria-hidden="true">→</span></a>';
document.body.appendChild(guest);return;
}
if(!d.profile)return;const p=d.profile,name=p.username||p.full_name||"S";
const msg=el("a","sh-icon",svg(I.mail));msg.href="/social/";msg.setAttribute("aria-label","Messages");
const bb=el("button","sh-icon",svg(bell)+'<b hidden></b>');bb.type="button";bb.setAttribute("aria-label","Notifications");
const streak=el("a","sh-streak");streak.href="/quiz/";streak.textContent=(p.current_streak||0)+(p.current_streak===1?" day":" days");
const me=el("a","sh-avatar");me.href=p.username?"/profile/"+encodeURIComponent(p.username)+"/":"/dashboard/";me.setAttribute("aria-label","Profile");
if(p.avatar_url){const im=el("img");im.src=p.avatar_url;im.alt="";me.appendChild(im)}else me.textContent=name[0].toUpperCase();
[msg,bb].forEach(n=>acts.insertBefore(n,mode));[streak,me].forEach(n=>acts.insertBefore(n,trigger));
const panel=el("div","sh-notifs");panel.hidden=true;nav.appendChild(panel);
const badge=bb.querySelector("b"),csrf=()=>(document.cookie.match(/csrftoken=([^;]+)/)||[])[1]||"";
const read=body=>fetch("/api/notifications/read/",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","X-CSRFToken":csrf()},body:JSON.stringify(body)}).catch(()=>{});
const load=()=>fetch("/api/notifications/",{credentials:"same-origin"}).then(r=>r.ok?r.json():null).then(data=>{if(!data)return;
badge.hidden=!data.unread_count;badge.textContent=data.unread_count>99?"99+":data.unread_count;panel.textContent="";
const list=data.notifications||[];if(!list.length){panel.appendChild(el("p")).textContent="No notifications yet";return}
list.forEach(n=>{const a=el("a",n.is_read?"":"unread"),u=n.actor&&n.actor.username;a.href=n.type==="message"&&n.reference_id?"/social/?user="+encodeURIComponent(n.reference_id):u?"/profile/"+encodeURIComponent(u)+"/":"#";a.textContent=n.message||"Interaction";
a.addEventListener("click",e=>{e.preventDefault();read({notification_id:n.id}).then(()=>{location.href=a.href})});panel.appendChild(a)})}).catch(()=>{});
bb.addEventListener("click",e=>{e.stopPropagation();panel.hidden=!panel.hidden;if(!panel.hidden)load()});
document.addEventListener("click",e=>{if(!panel.contains(e.target))panel.hidden=true});
load();
}).catch(()=>{});
}
const path=location.pathname.replace(/\/+$/,"")||"/";
sidebar.querySelectorAll(".sh-nav>a").forEach(a=>{if((a.getAttribute("href").replace(/\/+$/,"")||"/")===path)a.setAttribute("aria-current","page")});
const themeBtn=sidebar.querySelector(".sh-theme"),label=themeBtn.querySelector("span");
const sync=()=>{label.textContent=root.getAttribute("data-theme")==="dark"?"Light Mode":"Dark Mode"};
themeBtn.addEventListener("click",()=>{const page=document.getElementById("themeToggle");if(page)page.click();else{const next=root.getAttribute("data-theme")==="dark"?"light":"dark";root.setAttribute("data-theme",next);try{localStorage.setItem("sh-theme",next)}catch(e){}}sync()});
// pages with no header of their own still get a light/dark button
if(!document.querySelector(".sh-mode,#themeToggle")){const f=document.createElement("button");f.type="button";f.className="sh-float-mode";f.setAttribute("aria-label","Switch light or dark mode");const t=()=>{f.textContent=root.getAttribute("data-theme")==="dark"?"Light":"Dark"};f.addEventListener("click",()=>themeBtn.click());new MutationObserver(t).observe(root,{attributes:true,attributeFilter:["data-theme"]});if(!/^\/(login|signup|forgot-password|chat|scanner)(\/|$)/.test(location.pathname)){document.body.appendChild(f);t()}}
// pages without their own theme code still follow the saved choice
if(!document.getElementById("themeToggle")){try{const s=localStorage.getItem("sh-theme");if(s)root.setAttribute("data-theme",s)}catch(e){}}
sync();
// First visit defaults to light. Existing saved light/dark preferences are preserved.
try{if(!localStorage.getItem("sh-theme")){localStorage.setItem("sh-theme","light");root.setAttribute("data-theme","light")}}catch(e){root.setAttribute("data-theme","light")}
// first visit: let the person pick light or dark
let chosen=true;try{chosen=!!(localStorage.getItem("sh-theme-asked")||localStorage.getItem("sh-theme"))}catch(e){}
if(!chosen&&!/^\/(login|signup|forgot-password|reset-password|auth|chat|scanner|view)(\/|$)/.test(location.pathname)){
const g=document.createElement("div");g.className="sh-gate";g.setAttribute("role","dialog");g.setAttribute("aria-modal","true");g.setAttribute("aria-label","Choose light or dark mode");
g.innerHTML='<div class="sh-gate-in"><img src="/logo2.png" alt="Student Hub"><h2>How do you like to read?</h2><p>Pick one. You can change it any time.</p><button type="button" data-t="dark" class="sh-pick-dark">Dark mode</button><button type="button" data-t="light" class="sh-pick-light">Light mode</button></div>';
document.body.appendChild(g);g.querySelector("button").focus();
g.addEventListener("keydown",e=>{e.stopPropagation();if(e.key!=="Tab")return;const b=g.querySelectorAll("button"),i=document.activeElement===b[0]?1:0;e.preventDefault();b[i].focus()});
g.querySelectorAll("button").forEach(btn=>btn.addEventListener("click",ev=>{
ev.stopPropagation();if(g.dataset.done)return;g.dataset.done=1;const want=btn.dataset.t;
if((root.getAttribute("data-theme")||"light")!==want)themeBtn.click();
try{localStorage.setItem("sh-theme",want);localStorage.setItem("sh-theme-asked","1")}catch(e){}
if(matchMedia("(prefers-reduced-motion: reduce)").matches){g.remove();return}
const r=btn.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,max=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+80;
const ring=document.createElement("i");ring.className="sh-ring";document.body.appendChild(ring);
const sparks=[];for(let k=0;k<26;k++){const d=document.createElement("i");d.className="sh-spark";document.body.appendChild(d);sparks.push({d,a:k/26*6.283+Math.random()*.3,v:.75+Math.random()*.4})}
let t0;requestAnimationFrame(function step(t){t0=t0||t;const q=Math.min((t-t0)/1100,1),e=q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2,R=e*max;
const m="radial-gradient(circle at "+x+"px "+y+"px,transparent "+R+"px,#000 "+(R+2)+"px)";g.style.webkitMaskImage=m;g.style.maskImage=m;
ring.style.cssText="left:"+(x-R)+"px;top:"+(y-R)+"px;width:"+2*R+"px;height:"+2*R+"px;opacity:"+(1-q*q);
sparks.forEach(s=>{const rr=R*s.v+12;s.d.style.cssText="left:"+(x+Math.cos(s.a+q)*rr)+"px;top:"+(y+Math.sin(s.a+q)*rr)+"px;opacity:"+(1-q)});
if(q<1)requestAnimationFrame(step);else{g.remove();ring.remove();sparks.forEach(s=>s.d.remove())}});
}));
}
const open=()=>{sync();sidebar.classList.add("open");overlay.classList.add("active");document.body.classList.add("sh-sidebar-open");trigger.setAttribute("aria-expanded","true")};
const shut=()=>{sidebar.classList.remove("open");overlay.classList.remove("active");document.body.classList.remove("sh-sidebar-open");trigger.setAttribute("aria-expanded","false")};
trigger.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();open()},true);
sidebar.querySelector(".sh-close").addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();shut()},true);
overlay.addEventListener("click",e=>{e.stopImmediatePropagation();shut()},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape")shut()});
};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init()})();
