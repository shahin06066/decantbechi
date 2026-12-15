import{f as k}from"./ui-xKDTJMlV.js";function C(t,{eager:a=!1,className:i=""}={}){return`<img class="packshot ${i}" src="${t.image}" alt="${t.title}" width="900" height="900" decoding="async" ${a?'fetchpriority="high"':'loading="lazy"'} onerror="this.hidden=true;this.nextElementSibling&&(this.nextElementSibling.hidden=false)">`}function D(t,{eager:a=!1,className:i=""}={}){return`${C(t,{eager:a,className:i})}${F(t,{className:"bottle-fallback"}).replace("<svg ","<svg hidden ")}`}const $=(t,a)=>{const i=parseInt(t.slice(1),16),l=e=>Math.round(a>0?e+(255-e)*a:e*(1+a));return"#"+[i>>16,i>>8&255,i&255].map(e=>l(e).toString(16).padStart(2,"0")).join("")},b={gold:["#F1DDB0","#C5A572","#7E6036"],silver:["#FFFFFF","#C9CDD2","#6E757D"],black:["#4A4A4E","#161618","#040405"],rose:["#F0D2C6","#C98A7A","#7E4B40"]},w={rect:{body:'<rect x="56" y="116" width="88" height="164" rx="14"/>',top:116,liquidTop:160,neck:{x:86,y:98,w:28,h:22},cap:{x:74,y:48,w:52,h:54,rx:5},labelY:198,hl:{x:64,y:128,h:140}},round:{body:'<path d="M100 108C146 108 160 150 160 196C160 250 134 284 100 284C66 284 40 250 40 196C40 150 54 108 100 108Z"/>',top:108,liquidTop:168,neck:{x:86,y:92,w:28,h:20},cap:{x:78,y:40,w:44,h:56,rx:22},labelY:204,hl:{x:52,y:132,h:130}},flask:{body:'<path d="M62 128H138L152 146V266L140 282H60L48 266V146Z"/>',top:128,liquidTop:170,neck:{x:86,y:102,w:28,h:28},cap:{x:76,y:44,w:48,h:62,rx:4},labelY:200,hl:{x:56,y:150,h:120}},tall:{body:'<rect x="66" y="96" width="68" height="184" rx="8"/>',top:96,liquidTop:150,neck:{x:88,y:80,w:24,h:18},cap:{x:80,y:28,w:40,h:56,rx:4},labelY:192,hl:{x:73,y:108,h:150}}};function F(t,{label:a=!0,className:i=""}={}){const l="b"+t.id.replace(/[^a-z0-9]/gi,""),e=w[t.shape]||w.rect,[_,y,d]=b[t.cap]||b.gold,x=["#2B2F36","#3A2418","#2A2E33","#3B1A14"].includes(t.liquid)?"#D9DDE3":"#F5F0E8",h=t.liquid||"#8C512D",o=t.name.split(" ");let f=[t.name];if(t.name.length>12&&o.length>1){let r=1,p=1/0;for(let c=1;c<o.length;c++){const u=o.slice(0,c).join(" ").length,m=o.slice(c).join(" ").length;Math.abs(u-m)<p&&(p=Math.abs(u-m),r=c)}f=[o.slice(0,r).join(" "),o.slice(r).join(" ")]}const g=f.length>1?14:t.name.length>9?17:20,v=f.map((r,p)=>`<text x="100" y="${e.labelY+18+p*(g+2)}" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="${g}" fill="${x}">${r}</text>`).join(""),s=e.cap,n=e.neck;return`
<svg class="bottle-svg ${i}" viewBox="0 0 200 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t.fullName}">
  <defs>
    <linearGradient id="${l}-l" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${$(h,.28)}"/>
      <stop offset="1" stop-color="${$(h,-.35)}"/>
    </linearGradient>
    <linearGradient id="${l}-g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity=".30"/>
      <stop offset=".28" stop-color="#fff" stop-opacity=".05"/>
      <stop offset=".62" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".88" stop-color="#fff" stop-opacity=".10"/>
      <stop offset="1" stop-color="#fff" stop-opacity=".26"/>
    </linearGradient>
    <linearGradient id="${l}-c" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${d}"/>
      <stop offset=".35" stop-color="${y}"/>
      <stop offset=".55" stop-color="${_}"/>
      <stop offset=".8" stop-color="${y}"/>
      <stop offset="1" stop-color="${d}"/>
    </linearGradient>
    <clipPath id="${l}-clip">${e.body}</clipPath>
    <filter id="${l}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>

  <ellipse cx="100" cy="293" rx="60" ry="7" fill="#000" opacity=".6" filter="url(#${l}-blur)"/>

  <!-- liquid -->
  <g clip-path="url(#${l}-clip)">
    <rect x="0" y="${e.liquidTop}" width="200" height="${320-e.liquidTop}" fill="url(#${l}-l)"/>
    <ellipse cx="100" cy="${e.liquidTop}" rx="60" ry="5" fill="${$(h,.45)}" opacity=".55"/>
  </g>

  <!-- glass body -->
  ${e.body.replace("/>",` fill="url(#${l}-g)" stroke="rgba(255,255,255,.30)" stroke-width="1"/>`)}
  <g clip-path="url(#${l}-clip)">
    <rect x="${e.hl.x}" y="${e.hl.y}" width="7" height="${e.hl.h}" rx="3.5" fill="#fff" opacity=".20"/>
    <rect x="${e.hl.x+11}" y="${e.hl.y+10}" width="2" height="${e.hl.h-30}" rx="1" fill="#fff" opacity=".12"/>
  </g>

  <!-- neck & cap -->
  <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" fill="url(#${l}-g)" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
  <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.rx}" fill="url(#${l}-c)"/>
  <rect x="${s.x+7}" y="${s.y+8}" width="5" height="${s.h-16}" rx="2.5" fill="#fff" opacity=".38"/>
  <rect x="${s.x-2}" y="${s.y+s.h-4}" width="${s.w+4}" height="4" rx="2" fill="${d}" opacity=".9"/>

  <!-- label -->
  ${a?`
  <g text-anchor="middle" font-family="Manrope, system-ui, sans-serif">
    <rect x="86" y="${e.labelY-22}" width="28" height="1" fill="#C5A572" opacity=".9"/>
    <text x="100" y="${e.labelY-6}" font-size="8.5" letter-spacing="2.4" fill="${x}" opacity=".85">${t.brand.toUpperCase()}</text>
    ${v}
  </g>`:""}
</svg>`}function q(t,{showValue:a=!0}={}){const i=Math.round(t);let l="";for(let e=1;e<=5;e++)l+=`<span class="star ${e<=i?"is-on":""}">★</span>`;return`<span class="stars" aria-label="${t} out of 5">${l}${a?`<em>${t.toFixed(1)}</em>`:""}</span>`}function A(t,{index:a=0}={}){return`
<article class="pcard" data-reveal style="--d:${a%4*.08}s">
  <a class="pcard__stage" href="product.html?p=${t.id}" aria-label="${t.title} decant">
    ${D(t)}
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
</article>`}function S(t,a){t.innerHTML=a.map((i,l)=>A(i,{index:l})).join("")}function T(t,a){return`<div class="empty" data-reveal>
    <span class="empty__mark">✦</span>
    <h3>${t}</h3>
    <p>${a}</p>
  </div>`}export{A as a,T as e,S as m,D as p,q as s};
