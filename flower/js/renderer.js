/* Art Tap botanical renderer. Local Canvas 2D artwork; no network or dependencies. */
(() => {
  'use strict';
  const W = 900, H = 1000, TAU = Math.PI * 2;
  const headCache = new Map();
  const palette = {
    paper: { top: '#f3f0e7', bottom: '#e5e3d7', floor: '#dcdccd', ink: '#596555', light: '#fffdf6' },
    sage: { top: '#dfe5d9', bottom: '#c6d2c2', floor: '#bdcbb8', ink: '#53664f', light: '#f3f8e9' },
    dusk: { top: '#374843', bottom: '#647366', floor: '#59675b', ink: '#e1ddca', light: '#d7e0c5' }
  };
  const radii = { camellia: 67, magnolia: 76, chrysanthemum: 65, plum: 112, hydrangea: 76, eucalyptus: 112, fern: 128, willow: 142 };

  function random(seed) {
    let v = ((Number(seed) || 1) * 2654435761) >>> 0;
    return () => { v ^= v << 13; v ^= v >>> 17; v ^= v << 5; return (v >>> 0) / 4294967296; };
  }
  function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rotation, 0, TAU); ctx.fillStyle = fill; ctx.fill();
  }
  function line(ctx, x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function gradient(ctx, x1, y1, x2, y2, colors) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => g.addColorStop(i / Math.max(1, colors.length - 1), color));
    return g;
  }
  function petal(ctx, x, y, angle, length, width, colors, vein = false) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.beginPath(); ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-width * .85, -length * .27, -width * .78, -length * .91, -width * .16, -length);
    ctx.bezierCurveTo(width * .18, -length * 1.06, width * .92, -length * .75, width * .64, -length * .37);
    ctx.bezierCurveTo(width * .48, -length * .08, width * .1, 4, 0, 5);
    ctx.fillStyle = gradient(ctx, -width * .4, 0, width * .4, -length, colors); ctx.fill();
    ctx.strokeStyle = 'rgba(83,74,53,.07)'; ctx.lineWidth = .7; ctx.stroke();
    if (vein) {
      ctx.beginPath(); ctx.moveTo(0, 1); ctx.quadraticCurveTo(-width * .12, -length * .5, -width * .06, -length * .84);
      ctx.strokeStyle = 'rgba(255,255,244,.28)'; ctx.lineWidth = .8; ctx.stroke();
    }
    ctx.restore();
  }
  function leaf(ctx, x, y, angle, length, width, colors, round = false) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    const g = gradient(ctx, -width, 0, width, -length, colors);
    ctx.beginPath(); ctx.moveTo(0, 0);
    if (round) {
      ctx.bezierCurveTo(-width * 1.25, -length * .2, -width * 1.15, -length * .91, 0, -length);
      ctx.bezierCurveTo(width * 1.15, -length * .91, width * 1.25, -length * .2, 0, 0);
    } else {
      ctx.bezierCurveTo(-width, -length * .24, -width * .56, -length * .72, 0, -length);
      ctx.bezierCurveTo(width * .65, -length * .68, width * .88, -length * .25, 0, 0);
    }
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(-width * .08, -length * .48, 0, -length * .9);
    ctx.strokeStyle = 'rgba(225,234,198,.42)'; ctx.lineWidth = .85; ctx.stroke();
    if (length > 35 && !round) {
      for (let j = 2; j < 7; j++) {
        const yy = -length * j / 9;
        line(ctx, 0, yy, -width * .4 * Math.sin(j / 9 * Math.PI), yy - length * .12, 'rgba(225,234,198,.16)', .5);
        line(ctx, 0, yy, width * .4 * Math.sin(j / 9 * Math.PI), yy - length * .1, 'rgba(225,234,198,.16)', .5);
      }
    }
    ctx.restore();
  }

  function camellia(ctx, rng) {
    ellipse(ctx, 0, 3, 53, 48, '#a54e5b');
    const layers = [[13, 61, 24], [12, 50, 24], [9, 39, 21], [7, 29, 18], [6, 19, 12]];
    layers.forEach(([count, len, width], layer) => {
      for (let i = 0; i < count; i++) {
        const angle = i / count * TAU + layer * .47 + (rng() - .5) * .13;
        const colors = layer < 2 ? ['#b7616e', '#dda1a4', '#efc4bd'] : ['#a84f61', '#d98b96', '#e9b0ae'];
        petal(ctx, Math.sin(angle) * (5 - layer), -Math.cos(angle) * (5 - layer), angle, len * (.91 + rng() * .17), width, colors, true);
      }
    });
    for (let i = 0; i < 17; i++) {
      const a = rng() * TAU, r = rng() * 8;
      ellipse(ctx, Math.cos(a) * r, Math.sin(a) * r, 1.4, 2, i % 3 ? '#d3a35c' : '#efcf92', a);
    }
  }
  function magnolia(ctx, rng) {
    const angles = [.08, 1.1, 2.0, 3.0, 4.0, 5.1];
    angles.forEach((a, i) => petal(ctx, 0, 4, a, 72 + rng() * 9, 26 + rng() * 7, ['#c7bca3', '#f4eee1', '#fffdf3'], true));
    [0.5, 2.7, 4.65].forEach(a => petal(ctx, 0, 3, a, 48 + rng() * 4, 20, ['#d6c2aa', '#f4e5dc', '#fff9ed'], true));
    ellipse(ctx, 0, 0, 8, 11, '#a69b61', -.2);
    for (let i = 0; i < 25; i++) {
      const a = i / 25 * TAU, r = 8 + rng() * 7;
      line(ctx, Math.sin(a) * 5, Math.cos(a) * 5, Math.sin(a) * r, Math.cos(a) * r, '#c7b16f', 1.3);
      ellipse(ctx, Math.sin(a) * r, Math.cos(a) * r, 1.8, 2.5, '#c6a45a', -a);
    }
    ellipse(ctx, -2, -3, 4, 7, '#d5c997', -.2);
  }
  function chrysanthemum(ctx, rng) {
    ellipse(ctx, 0, 2, 47, 45, '#b98b35');
    for (let layer = 0; layer < 5; layer++) {
      const count = 29 - layer * 3, len = 64 - layer * 10, width = 7.5 - layer * .65;
      for (let i = 0; i < count; i++) {
        const a = i / count * TAU + layer * .64;
        petal(ctx, Math.sin(a) * 3, -Math.cos(a) * 3, a, len * (.9 + rng() * .19), width,
          ['#a67631', '#d9ac53', layer < 2 ? '#f3d68e' : '#e7bf65']);
      }
    }
    for (let i = 0; i < 55; i++) {
      const a = i * 2.399, r = Math.sqrt(i) * 1.6;
      ellipse(ctx, Math.cos(a) * r, Math.sin(a) * r, 1.8, 2.2, i % 3 ? '#b58c3f' : '#e6c56e', a);
    }
  }
  function smallBlossom(ctx, x, y, size, rng, white = false) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rng() * 2);
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU;
      petal(ctx, 0, 0, a, size, size * .68, white ? ['#c7bcc0', '#eee5e8', '#fdf9f1'] : ['#ba6578', '#df9ba9', '#f2c9cc']);
    }
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, r = size * .36;
      line(ctx, 0, 0, Math.sin(a) * r, Math.cos(a) * r, '#d2ac79', .55);
      ellipse(ctx, Math.sin(a) * r, Math.cos(a) * r, .9, .9, '#b89a5c');
    }
    ctx.restore();
  }
  function plum(ctx, rng) {
    ctx.lineCap = 'round';
    const branches = [
      [[6, 62], [-5, 8], [-38, -48], [-64, -92]],
      [[0, 40], [34, 10], [45, -27], [72, -51]],
      [[-20, -20], [-58, -32], [-81, -25], [-104, -40]],
      [[22, 14], [59, 13], [85, -2], [106, -10]]
    ];
    branches.forEach((p, i) => {
      ctx.beginPath(); ctx.moveTo(...p[0]); ctx.bezierCurveTo(...p[1], ...p[2], ...p[3]);
      ctx.strokeStyle = '#695a45'; ctx.lineWidth = i ? 2.2 : 4; ctx.stroke();
      ctx.strokeStyle = 'rgba(175,149,112,.6)'; ctx.lineWidth = .8; ctx.stroke();
    });
    [[-58,-80],[-33,-40],[-10,1],[34,-7],[61,-39],[-77,-31],[85,-6],[8,37]].forEach(([x,y], i) => smallBlossom(ctx, x, y, 13 + rng() * 7, rng, i % 5 === 0));
    [[-66,-94],[73,-53],[-105,-42],[107,-11],[-42,-64],[48,-28]].forEach(([x,y]) => ellipse(ctx,x,y,3.5,5.5,'#b77b8c',-.3));
    leaf(ctx, -18, -8, -.9, 22, 6, ['#4c6251','#84936b']);
  }
  function hydrangea(ctx, rng) {
    ellipse(ctx, 0, 2, 64, 56, '#6c8397');
    const points = [];
    for (let i = 0; i < 52; i++) { const a = i * 2.399, r = Math.sqrt(i / 52) * 57; points.push([Math.cos(a)*r,Math.sin(a)*r*.88]); }
    points.sort((a,b) => a[1]-b[1]);
    points.forEach(([x,y], i) => {
      ctx.save(); ctx.translate(x,y); ctx.rotate(rng()*TAU);
      const size=10+rng()*6, tone=i%3;
      for(let k=0;k<4;k++) petal(ctx,0,0,k*Math.PI/2,size,size*.67,tone===0?['#6e839d','#aebbd3','#ced3df']:tone===1?['#698792','#9db9c1','#c5d6d4']:['#7c83a3','#b7b8d2','#d4d1e2']);
      ellipse(ctx,0,0,1.6,1.6,'#d7d5bc'); ctx.restore();
    });
  }
  function eucalyptus(ctx, rng) {
    ctx.beginPath(); ctx.moveTo(4,85);ctx.bezierCurveTo(-4,29,18,-55,-7,-127);
    ctx.strokeStyle='#798568';ctx.lineWidth=2;ctx.stroke();
    for(let i=0;i<8;i++) {
      const y=65-i*24, x=Math.sin(i*.65)*9, len=40-i*2+rng()*4;
      const left=-.9-i*.035,right=.95+i*.025;
      line(ctx,x,y,x-12,y-7,'#82917b',1);
      line(ctx,x,y,x+14,y-9,'#82917b',1);
      leaf(ctx,x-10,y-4,left,len,len*.5,['#53716b','#7e9a8b','#a7b8a0'],true);
      leaf(ctx,x+9,y-7,right,len*.9,len*.47,['#627f75','#9ab2a0','#b4c3ab'],true);
    }
    leaf(ctx,-4,-103,-.1,34,15,['#789586','#b0c4ac'],true);
  }
  function fern(ctx, rng) {
    [-.42,.25,.82].forEach((rot, branch) => {
      ctx.save();ctx.translate(branch===0?-8:branch===2?10:0,35+branch*8);ctx.rotate(rot);
      const len=branch===1?192:155;
      ctx.beginPath();ctx.moveTo(0,25);ctx.quadraticCurveTo(-7,-len*.5,13,-len);
      ctx.strokeStyle='#71835a';ctx.lineWidth=1.6;ctx.stroke();
      for(let i=0;i<16;i++) {
        const y=8-i*(len/17), f=Math.sin((i+2)/20*Math.PI), x=(i/16)**2*12-2;
        const size=(31-branch*2)*f*(1-i/23);
        leaf(ctx,x,y,-1.08,size,size*.19,['#45694c','#789461','#a1b07d']);
        leaf(ctx,x,y-4,1.08,size*.96,size*.19,['#507453','#8da575','#b3bf91']);
      }
      ctx.restore();
    });
  }
  function willow(ctx, rng) {
    const lines=[[-6,58,-30,-67,28,-136],[0,53,71,-49,111,-75],[-5,40,-96,-10,-126,-77],[0,20,46,-85,69,-130]];
    lines.forEach((p,k)=>{
      ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.quadraticCurveTo(p[2],p[3],p[4],p[5]);ctx.strokeStyle='#8d8966';ctx.lineWidth=k?1.4:2.2;ctx.stroke();
      for(let i=1;i<9;i++) {
        const t=i/9, u=1-t, x=u*u*p[0]+2*u*t*p[2]+t*t*p[4],y=u*u*p[1]+2*u*t*p[3]+t*t*p[5];
        const dx=2*u*(p[2]-p[0])+2*t*(p[4]-p[2]),dy=2*u*(p[3]-p[1])+2*t*(p[5]-p[3]);
        const a=Math.atan2(dy,dx)+Math.PI/2;
        leaf(ctx,x,y,a+(i%2?-.8:.8),29+rng()*17,6,['#6b7950','#9daa73','#c0c998']);
      }
    });
  }
  const flowers = {camellia,magnolia,chrysanthemum,plum,hydrangea,eucalyptus,fern,willow};
  function flowerImage(type, seed) {
    const key=`${type}:${Number(seed)||1}`;
    if(headCache.has(key))return headCache.get(key);
    const c=document.createElement('canvas');c.width=560;c.height=560;
    const ctx=c.getContext('2d');ctx.translate(280,280);ctx.scale(1.8,1.8);
    (flowers[type]||camellia)(ctx,random(seed));
    if(headCache.size>100)headCache.delete(headCache.keys().next().value);
    headCache.set(key,c);return c;
  }
  function getMouth(vase) {
    return {x:450,y:745,spread:vase==='basket'?90:vase==='celadon'?41:vase==='ivory'?33:24};
  }
  function drawStem(ctx, stem, vase) {
    const mouth=getMouth(vase), rng=random(stem.seed), scale=Number(stem.scale)||1;
    const dx=stem.x-mouth.x, dy=stem.y-mouth.y;
    const offset=(rng()-.5)*mouth.spread;
    const bend=(rng()-.5)*55;
    ctx.beginPath();ctx.moveTo(mouth.x+offset,mouth.y+24);
    ctx.bezierCurveTo(mouth.x+offset+dx*.28,mouth.y+dy*.28,stem.x+bend,stem.y-dy*.13,stem.x,stem.y+9);
    ctx.lineWidth=(stem.type==='plum'?4.5:stem.type==='hydrangea'?4:2.5)*Math.min(scale,1.3);
    ctx.lineCap='round';ctx.strokeStyle=stem.type==='plum'?'#74634b':'#758661';ctx.stroke();
    ctx.lineWidth=.8;ctx.strokeStyle=stem.type==='plum'?'#aa9674':'#b1bc87';ctx.stroke();
    if(['camellia','magnolia','hydrangea','chrysanthemum'].includes(stem.type)) {
      const a=Math.atan2(dy,dx)+Math.PI/2;
      const t=.68;const lx=mouth.x+dx*t+bend*.3,ly=mouth.y+dy*t;
      leaf(ctx,lx,ly,a-.9,49*scale,17*scale,['#3f6651','#6e8c66','#9cac7d']);
      if(stem.type!=='chrysanthemum')leaf(ctx,stem.x+dx*.02,stem.y+64*scale,a+1,40*scale,16*scale,['#456d56','#81996f','#a8b68c']);
    }
  }
  function headTransform(ctx,stem,draw) {
    ctx.save();ctx.translate(stem.x,stem.y);ctx.rotate((Number(stem.rotation)||0)*Math.PI/180);
    const scale=Number(stem.scale)||1;ctx.scale(stem.flip?-scale:scale,scale);draw();ctx.restore();
  }
  function drawFlower(ctx, stem) {
    const img=flowerImage(stem.type,stem.seed);
    headTransform(ctx,stem,()=>ctx.drawImage(img,-155.5556,-155.5556,311.1112,311.1112));
  }

  function vasePath(ctx, type) {
    ctx.beginPath();
    if(type==='ivory') {
      ctx.moveTo(-48,0);ctx.bezierCurveTo(-44,38,-64,91,-58,170);ctx.quadraticCurveTo(-55,190,0,192);
      ctx.quadraticCurveTo(55,190,58,170);ctx.bezierCurveTo(64,91,44,38,48,0);ctx.closePath();
    } else if(type==='ink') {
      ctx.moveTo(-35,0);ctx.bezierCurveTo(-30,35,-36,65,-54,98);ctx.bezierCurveTo(-65,123,-62,167,-44,180);
      ctx.quadraticCurveTo(0,192,44,180);ctx.bezierCurveTo(62,167,65,123,54,98);ctx.bezierCurveTo(36,65,30,35,35,0);ctx.closePath();
    } else if(type==='basket') {
      ctx.moveTo(-119,0);ctx.bezierCurveTo(-121,45,-110,112,-92,151);ctx.quadraticCurveTo(0,173,92,151);
      ctx.bezierCurveTo(110,112,121,45,119,0);ctx.closePath();
    } else {
      ctx.moveTo(-54,0);ctx.bezierCurveTo(-55,29,-106,51,-114,99);ctx.bezierCurveTo(-122,136,-94,166,-72,173);
      ctx.quadraticCurveTo(0,192,72,173);ctx.bezierCurveTo(94,166,122,136,114,99);ctx.bezierCurveTo(106,51,55,29,54,0);ctx.closePath();
    }
  }
  function drawVase(ctx, type, thumb = false) {
    ctx.save();ctx.translate(450,745);
    const width=type==='basket'?119:type==='celadon'?114:type==='ivory'?60:64;
    const colors=type==='ivory'?['#bdb6a4','#eee9dc','#f8f4e8','#d6cebb','#aaa58f']:
      type==='ink'?['#293731','#53665c','#66796b','#3b5046','#23362d']:
      type==='basket'?['#8f7247','#c3a477','#d2b58a','#b49669','#866d43']:
      ['#758e7e','#b3c5af','#d2dcc2','#9cb59c','#708b78'];
    vasePath(ctx,type);ctx.fillStyle=gradient(ctx,-width,0,width,50,colors);ctx.fill();
    ctx.save();vasePath(ctx,type);ctx.clip();
    if(type==='basket') {
      for(let y=5;y<174;y+=6) {
        ctx.beginPath();ctx.moveTo(-128,y-6);ctx.quadraticCurveTo(0,y+20,128,y-6);ctx.strokeStyle=y%12?'rgba(245,221,175,.5)':'rgba(92,67,31,.26)';ctx.lineWidth=2;ctx.stroke();
      }
      for(let x=-125;x<130;x+=9) {
        ctx.beginPath();ctx.moveTo(x,0);ctx.quadraticCurveTo(x*.92,70,x*.76,168);ctx.strokeStyle='rgba(83,64,36,.28)';ctx.lineWidth=2;ctx.stroke();
        ctx.beginPath();ctx.moveTo(x+2,0);ctx.quadraticCurveTo(x*.92+2,70,x*.76+2,168);ctx.strokeStyle='rgba(247,221,169,.32)';ctx.lineWidth=1;ctx.stroke();
      }
      for(let y=12;y<162;y+=12)for(let x=-120;x<120;x+=18){line(ctx,x+(y%24?9:0),y,x+7+(y%24?9:0),y+1,'rgba(248,224,181,.4)',1.7);}
    } else {
      const r=random(type==='celadon'?92:type==='ivory'?32:61);
      for(let i=0;i<580;i++) {
        const x=(r()-.5)*width*2.15,y=r()*200;
        ellipse(ctx,x,y,.3+r()*.75,.3+r()*.7,type==='ink'?'rgba(221,223,182,.11)':'rgba(66,84,57,.09)');
      }
      if(type==='ivory') {
        for(let x=-56;x<=56;x+=7){ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x*.85,40,x*1.13,112,x,183);ctx.strokeStyle='rgba(119,107,82,.065)';ctx.lineWidth=1;ctx.stroke();}
      }
      const shine=ctx.createRadialGradient(-width*.4,43,0,-width*.4,65,width*1.2);shine.addColorStop(0,'rgba(255,255,235,.21)');shine.addColorStop(1,'rgba(255,255,235,0)');ctx.fillStyle=shine;ctx.fillRect(-width,0,width*2,195);
      ctx.beginPath();ctx.moveTo(-width*.67,65);ctx.quadraticCurveTo(-width*.8,112,-width*.5,143);ctx.strokeStyle='rgba(255,255,235,.16)';ctx.lineWidth=2;ctx.stroke();
    }
    ctx.restore();
    const rim=type==='basket'?119:type==='celadon'?54:type==='ivory'?48:35;
    const rimH=type==='basket'?17:9;
    ellipse(ctx,0,0,rim,rimH,type==='basket'?'#b49a6e':type==='ivory'?'#e7dfcd':type==='ink'?'#65796a':'#b8cbb0');
    ellipse(ctx,0,-1,rim-5,rimH-3,type==='basket'?'#766c49':type==='ink'?'#293a30':'#647967');
    ctx.beginPath();ctx.ellipse(0,0,rim,rimH,0,0,Math.PI);ctx.strokeStyle=type==='basket'?'#d0b88b':type==='ink'?'#81927b':'#d4e0c6';ctx.lineWidth=type==='basket'?4:2.5;ctx.stroke();
    // A hand-drawn glaze mark keeps the ceramic surface subtle rather than logo-like.
    if(type==='celadon') {
      ctx.save();ctx.translate(27,107);ctx.rotate(.16);ctx.strokeStyle='rgba(63,100,76,.2)';ctx.lineWidth=.8;
      ctx.beginPath();ctx.moveTo(0,30);ctx.quadraticCurveTo(-6,0,0,-21);ctx.stroke();
      for(let i=0;i<4;i++){leaf(ctx,0,19-i*10,i%2?.7:-.8,14,3,['rgba(76,111,78,.17)','rgba(105,132,88,.12)']);}ctx.restore();
    }
    ctx.restore();
  }
  function drawBackground(ctx, background, time) {
    const p=palette[background]||palette.paper;
    ctx.fillStyle=gradient(ctx,0,0,0,H,[p.top,p.bottom]);ctx.fillRect(0,0,W,H);
    const light=ctx.createRadialGradient(170,140,0,190,190,730);light.addColorStop(0,background==='dusk'?'rgba(244,238,199,.12)':'rgba(255,255,247,.65)');light.addColorStop(1,'rgba(255,255,247,0)');ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
    // An off-frame window casts soft, oblique light into the quiet studio.
    ctx.save();ctx.globalAlpha=background==='dusk'?.07:.24;ctx.fillStyle=p.light;
    [[-190,0,155,0,600,725,365,725],[188,0,311,0,754,725,634,725]].forEach(points=>{ctx.beginPath();ctx.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);ctx.closePath();ctx.fill();});ctx.restore();
    const table=ctx.createLinearGradient(0,780,0,H);table.addColorStop(0,'rgba(0,0,0,0)');table.addColorStop(.28,background==='dusk'?'rgba(39,49,39,.13)':'rgba(114,111,84,.035)');table.addColorStop(1,background==='dusk'?'rgba(26,35,28,.21)':'rgba(114,111,84,.08)');ctx.fillStyle=table;ctx.fillRect(0,780,W,220);
    const rng=random(100);
    ctx.fillStyle=background==='dusk'?'rgba(235,234,202,.035)':'rgba(89,92,65,.04)';
    for(let i=0;i<1100;i++){const x=rng()*W,y=rng()*H;ctx.fillRect(x,y,.6+rng(),.6+rng());}
    // Airy glints remain still unless the host explicitly supplies a time value.
    for(let i=0;i<8;i++) {
      const x=90+rng()*720+Math.sin((Number(time)||0)*.0003+i)*2,y=100+rng()*570;
      ellipse(ctx,x,y,.8,1.2,background==='dusk'?'rgba(232,228,181,.22)':'rgba(255,255,242,.75)');
    }
  }
  function drawShadow(ctx, vase, stems) {
    ctx.save();ctx.translate(450,938);ctx.scale(1,.17);
    const radius=vase==='basket'?184:vase==='celadon'?170:133;
    const s=ctx.createRadialGradient(0,0,9,0,0,radius);s.addColorStop(0,'rgba(38,53,32,.23)');s.addColorStop(.5,'rgba(48,61,37,.1)');s.addColorStop(1,'rgba(48,61,37,0)');
    ctx.fillStyle=s;ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.fill();ctx.restore();
  }
  function render(canvas, state, options = {}) {
    if(!canvas||!state)return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.save();ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.clearRect(0,0,W,H);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    drawBackground(ctx,state.background,options.time);
    if(options.guides) {
      ctx.save();ctx.setLineDash([3,9]);ctx.lineWidth=1;ctx.strokeStyle=state.background==='dusk'?'rgba(229,230,203,.2)':'rgba(101,119,85,.18)';
      ctx.beginPath();ctx.ellipse(450,410,275,280,0,0,TAU);ctx.moveTo(450,105);ctx.lineTo(450,720);ctx.stroke();ctx.restore();
    }
    const stems=Array.isArray(state.stems)?state.stems:[];
    drawShadow(ctx,state.vase,stems);
    stems.forEach(stem=>drawStem(ctx,stem,state.vase));
    stems.forEach(stem=>drawFlower(ctx,stem));
    drawVase(ctx,state.vase);
    if(options.selectedId&&!options.export) {
      const stem=stems.find(s=>s.id===options.selectedId);
      if(stem) {
        const radius=(radii[stem.type]||70)*(Number(stem.scale)||1)+14;
        ctx.save();ctx.translate(stem.x,stem.y);ctx.setLineDash([4,6]);ctx.lineWidth=1.4;ctx.strokeStyle=state.background==='dusk'?'#ecdfb2':'#728364';
        ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.stroke();ctx.setLineDash([]);
        ellipse(ctx,0,radius,5,5,state.background==='dusk'?'#e7d6a8':'#7b8a6b');ellipse(ctx,0,radius,2,2,'#f7f5e9');ctx.restore();
      }
    }
    ctx.restore();
  }
  function drawThumbnail(canvas,type) {
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.translate(canvas.width/2,canvas.height/2);
    const leafy=['plum','eucalyptus','fern','willow'].includes(type), size=Math.min(canvas.width,canvas.height)/(leafy?250:175);
    ctx.scale(size,size);if(leafy)ctx.translate(0,25);
    if(!leafy){line(ctx,0,45,0,79,'#758661',2);leaf(ctx,0,64,-.8,28,9,['#57765b','#a8b487']);}
    const img=flowerImage(type,7);ctx.drawImage(img,-155.5556,-155.5556,311.1112,311.1112);ctx.restore();
  }
  function drawVaseThumbnail(canvas,vase) {
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();
    const scale=Math.min(canvas.width/280,canvas.height/235);
    ctx.translate(canvas.width/2,canvas.height/2-95*scale);ctx.scale(scale,scale);ctx.translate(-450,-745);
    drawVase(ctx,vase,true);ctx.restore();
  }
  function hitTest(state,x,y) {
    const stems=Array.isArray(state.stems)?state.stems:[];
    // Search front to back; a transparent bounding square must not steal a bloom.
    for(let i=stems.length-1;i>=0;i--) {
      const stem=stems[i],scale=Number(stem.scale)||1,a=-(Number(stem.rotation)||0)*Math.PI/180;
      const dx=x-stem.x,dy=y-stem.y,xx=(dx*Math.cos(a)-dy*Math.sin(a))/scale*(stem.flip?-1:1),yy=(dx*Math.sin(a)+dy*Math.cos(a))/scale;
      const img=flowerImage(stem.type,stem.seed),px=Math.floor((xx+155.5556)*1.8),py=Math.floor((yy+155.5556)*1.8);
      if(px>=0&&py>=0&&px<img.width&&py<img.height) {
        const data=img.getContext('2d').getImageData(Math.max(0,px-5),Math.max(0,py-5),Math.min(11,img.width-Math.max(0,px-5)),Math.min(11,img.height-Math.max(0,py-5))).data;
        for(let q=3;q<data.length;q+=4)if(data[q]>35)return stem.id;
      }
    }
    // Touch selection also works near thin stems and sparse leaves.
    let best=null, bestDistance=28;
    for(let i=stems.length-1;i>=0;i--){const s=stems[i],d=Math.hypot(x-s.x,y-s.y);if(d<bestDistance){best=s.id;bestDistance=d;}}
    return best;
  }
  window.FlowerRenderer={W,H,render,drawThumbnail,drawVaseThumbnail,hitTest,getMouth};
})();
