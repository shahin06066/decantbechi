import{f as k}from"./ui-DCUleJbU.js";function C(t,{eager:l=!1,priority:s=!1,className:a=""}={}){const e=s||l?"":'loading="lazy"',d=s?'fetchpriority="high"':"";return`<img class="packshot ${a}" src="${t.image}" alt="${t.title}" width="900" height="900" decoding="async" ${e} ${d} onerror="this.hidden=true;this.nextElementSibling&&(this.nextElementSibling.hidden=false)">`}function D(t,{eager:l=!1,priority:s=!1,className:a=""}={}){return`${C(t,{eager:l,priority:s,className:a})}${F(t,{className:"bottle-fallback"}).replace("<svg ","<svg hidden ")}`}const y=(t,l)=>{const s=parseInt(t.slice(1),16),a=e=>Math.round(l>0?e+(255-e)*l:e*(1+l));return"#"+[s>>16,s>>8&255,s&255].map(e=>a(e).toString(16).padStart(2,"0")).join("")},w={gold:["#F1DDB0","#C5A572","#7E6036"],silver:["#FFFFFF","#C9CDD2","#6E757D"],black:["#4A4A4E","#161618","#040405"],rose:["#F0D2C6","#C98A7A","#7E4B40"]},_={rect:{body:'<rect x="56" y="116" width="88" height="164" rx="14"/>',top:116,liquidTop:160,neck:{x:86,y:98,w:28,h:22},cap:{x:74,y:48,w:52,h:54,rx:5},labelY:198,hl:{x:64,y:128,h:140}},round:{body:'<path d="M100 108C146 108 160 150 160 196C160 250 134 284 100 284C66 284 40 250 40 196C40 150 54 108 100 108Z"/>',top:108,liquidTop:168,neck:{x:86,y:92,w:28,h:20},cap:{x:78,y:40,w:44,h:56,rx:22},labelY:204,hl:{x:52,y:132,h:130}},flask:{body:'<path d="M62 128H138L152 146V266L140 282H60L48 266V146Z"/>',top:128,liquidTop:170,neck:{x:86,y:102,w:28,h:28},cap:{x:76,y:44,w:48,h:62,rx:4},labelY:200,hl:{x:56,y:150,h:120}},tall:{body:'<rect x="66" y="96" width="68" height="184" rx="8"/>',top:96,liquidTop:150,neck:{x:88,y:80,w:24,h:18},cap:{x:80,y:28,w:40,h:56,rx:4},labelY:192,hl:{x:73,y:108,h:150}}};function F(t,{label:l=!0,className:s=""}={}){const a="b"+t.id.replace(/[^a-z0-9]/gi,""),e=_[t.shape]||_.rect,[d,x,f]=w[t.cap]||w.gold,g=["#2B2F36","#3A2418","#2A2E33","#3B1A14"].includes(t.liquid)?"#D9DDE3":"#F5F0E8",h=t.liquid||"#8C512D",o=t.name.split(" ");let $=[t.name];if(t.name.length>12&&o.length>1){let r=1,p=1/0;for(let c=1;c<o.length;c++){const m=o.slice(0,c).join(" ").length,b=o.slice(c).join(" ").length;Math.abs(m-b)<p&&(p=Math.abs(m-b),r=c)}$=[o.slice(0,r).join(" "),o.slice(r).join(" ")]}const u=$.length>1?14:t.name.length>9?17:20,v=$.map((r,p)=>`<text x="100" y="${e.labelY+18+p*(u+2)}" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="${u}" fill="${g}">${r}</text>`).join(""),i=e.cap,n=e.neck;return`
<svg class="bottle-svg ${s}" viewBox="0 0 200 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t.fullName}">
  <defs>
    <linearGradient id="${a}-l" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${y(h,.28)}"/>
      <stop offset="1" stop-color="${y(h,-.35)}"/>
    </linearGradient>
    <linearGradient id="${a}-g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity=".30"/>
      <stop offset=".28" stop-color="#fff" stop-opacity=".05"/>
      <stop offset=".62" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".88" stop-color="#fff" stop-opacity=".10"/>
      <stop offset="1" stop-color="#fff" stop-opacity=".26"/>
    </linearGradient>
    <linearGradient id="${a}-c" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${f}"/>
      <stop offset=".35" stop-color="${x}"/>
      <stop offset=".55" stop-color="${d}"/>
      <stop offset=".8" stop-color="${x}"/>
      <stop offset="1" stop-color="${f}"/>
    </linearGradient>
    <clipPath id="${a}-clip">${e.body}</clipPath>
    <filter id="${a}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>

  <ellipse cx="100" cy="293" rx="60" ry="7" fill="#000" opacity=".6" filter="url(#${a}-blur)"/>

  <!-- liquid -->
  <g clip-path="url(#${a}-clip)">
    <rect x="0" y="${e.liquidTop}" width="200" height="${320-e.liquidTop}" fill="url(#${a}-l)"/>
    <ellipse cx="100" cy="${e.liquidTop}" rx="60" ry="5" fill="${y(h,.45)}" opacity=".55"/>
  </g>

  <!-- glass body -->
  ${e.body.replace("/>",` fill="url(#${a}-g)" stroke="rgba(255,255,255,.30)" stroke-width="1"/>`)}
  <g clip-path="url(#${a}-clip)">
    <rect x="${e.hl.x}" y="${e.hl.y}" width="7" height="${e.hl.h}" rx="3.5" fill="#fff" opacity=".20"/>
    <rect x="${e.hl.x+11}" y="${e.hl.y+10}" width="2" height="${e.hl.h-30}" rx="1" fill="#fff" opacity=".12"/>
  </g>

  <!-- neck & cap -->
  <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" fill="url(#${a}-g)" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
  <rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" rx="${i.rx}" fill="url(#${a}-c)"/>
  <rect x="${i.x+7}" y="${i.y+8}" width="5" height="${i.h-16}" rx="2.5" fill="#fff" opacity=".38"/>
  <rect x="${i.x-2}" y="${i.y+i.h-4}" width="${i.w+4}" height="4" rx="2" fill="${f}" opacity=".9"/>

  <!-- label -->
  ${l?`
  <g text-anchor="middle" font-family="Manrope, system-ui, sans-serif">
    <rect x="86" y="${e.labelY-22}" width="28" height="1" fill="#C5A572" opacity=".9"/>
    <text x="100" y="${e.labelY-6}" font-size="8.5" letter-spacing="2.4" fill="${g}" opacity=".85">${t.brand.toUpperCase()}</text>
    ${v}
  </g>`:""}
</svg>`}function q(t,{showValue:l=!0}={}){const s=Math.round(t);let a="";for(let e=1;e<=5;e++)a+=`<span class="star ${e<=s?"is-on":""}">★</span>`;return`<span class="stars" aria-label="${t} out of 5">${a}${l?`<em>${t.toFixed(1)}</em>`:""}</span>`}function A(t,{index:l=0}={}){const s=l<4;return`
<article class="pcard" data-reveal style="--d:${l%4*.08}s">
  <a class="pcard__stage" href="product.html?p=${t.id}" aria-label="${t.title} decant">
    ${D(t,{eager:s})}
    ${t.badge?`<span class="pcard__badge">${t.badge}</span>`:""}
    <span class="pcard__view">View decant <i>→</i></span>
  </a>
  <div class="pcard__meta">
    <div class="pcard__top">
      <span class="pcard__brand">${t.brand}</span>
      ${q(t.rating)}
    </div>
    <h3 class="pcard__name"><a href="product.html?p=${t.id}">${t.name}</a></h3>
    <p class="pcard__family">Decant · ${t.concentration} · ${t.family}</p>
    <p class="pcard__notes">${t.scentLine}</p>
    <div class="pcard__row">
      <span class="pcard__price">5 ml · ${k(t.prices[5])}<small>also 10, 15, 30 ml</small></span>
    </div>
  </div>
  <a class="pcard__choose" href="product.html?p=${t.id}"><span>Choose size</span><i class="pcard__choose-arrow">→</i></a>
</article>`}function S(t,l){t.innerHTML=l.map((s,a)=>A(s,{index:a})).join("")}function T(t,l){return`<div class="empty" data-reveal>
    <span class="empty__mark">✦</span>
    <h3>${t}</h3>
    <p>${l}</p>
  </div>`}export{A as a,T as e,S as m,D as p,q as s};
