const fs = require('fs');
const path = require('path');

const iconsDir = path.join(__dirname, 'icons');

// Create icons directory if it doesn't exist
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// SVG Template
const generateSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="${size}" height="${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0a0a1f"/>
      <stop offset="100%" stop-color="#1a0a3f"/>
    </linearGradient>
    <linearGradient id="hex" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#00f5ff"/>
      <stop offset="100%" stop-color="#7c3aed"/>
    </linearGradient>
    <linearGradient id="text" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#00f5ff"/>
      <stop offset="100%" stop-color="#7c3aed"/>
    </linearGradient>
  </defs>
  <rect width="192" height="192" rx="38" fill="url(#bg)"/>
  <polygon points="96,20 160,56 160,136 96,172 32,136 32,56" fill="none" stroke="url(#hex)" stroke-width="3" opacity="0.8"/>
  <polygon points="96,40 140,64 140,128 96,152 52,128 52,64" fill="none" stroke="url(#hex)" stroke-width="1.5" opacity="0.3"/>
  <text x="96" y="108" text-anchor="middle" font-size="60" font-family="serif">🧠</text>
  <text x="96" y="178" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="url(#text)" letter-spacing="2">BM</text>
</svg>`;

// 1. Write SVGs
['192', '512'].forEach(size => {
  fs.writeFileSync(path.join(iconsDir, `icon-${size}.svg`), generateSvg(size));
  console.log(`✅ Created icons/icon-${size}.svg`);
});

// 2. Write HTML Generator (for PNGs)
const htmlContent = `<!DOCTYPE html>
<html>
<head><title>Brain Matrix Icon Generator</title></head>
<body style="background: #03030f; color: white; font-family: sans-serif; text-align: center; padding: 40px;">
  <h2>PNG Icon Generator</h2>
  <div style="display: flex; justify-content: center; gap: 30px; flex-wrap: wrap; margin-top: 30px;">
    <div>
      <canvas id="c192" width="192" height="192" style="border-radius: 20px; box-shadow: 0 10px 30px rgba(0,245,255,0.2);"></canvas><br>
      <a id="d192" style="display:inline-block; margin-top: 15px; padding: 12px 20px; background: #00f5ff; color: #000; text-decoration: none; border-radius: 8px; font-weight: bold;" download="icon-192.png">Download 192x192</a>
    </div>
    <div>
      <canvas id="c512" width="512" height="512" style="border-radius: 38px; box-shadow: 0 10px 40px rgba(124,58,237,0.3); max-width: 256px; max-height: 256px;"></canvas><br>
      <a id="d512" style="display:inline-block; margin-top: 15px; padding: 12px 20px; background: #7c3aed; color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold;" download="icon-512.png">Download 512x512</a>
    </div>
  </div>
  <script>
  function drawIcon(canvas, size) {
    const ctx = canvas.getContext('2d');
    const s = size;
    const bg = ctx.createLinearGradient(0,0,s,s);
    bg.addColorStop(0, '#0a0a1f'); bg.addColorStop(1, '#1a0a3f');
    ctx.fillStyle = bg;
    const r = s * 0.2;
    ctx.beginPath(); ctx.moveTo(r,0); ctx.lineTo(s-r,0);
    ctx.arcTo(s,0,s,r,r); ctx.lineTo(s,s-r);
    ctx.arcTo(s,s,s-r,s,r); ctx.lineTo(r,s);
    ctx.arcTo(0,s,0,s-r,r); ctx.lineTo(0,r);
    ctx.arcTo(0,0,r,0,r); ctx.closePath(); ctx.fill();

    ctx.strokeStyle='#00f5ff'; ctx.lineWidth=s*0.02;
    ctx.beginPath();
    const cx=s/2, cy=s/2, rad=s*0.42;
    for(let i=0;i<6;i++){
      const a=Math.PI/180*(60*i-30);
      i===0?ctx.moveTo(cx+rad*Math.cos(a),cy+rad*Math.sin(a)):ctx.lineTo(cx+rad*Math.cos(a),cy+rad*Math.sin(a));
    }
    ctx.closePath(); ctx.stroke();

    ctx.font = \`\${s*0.42}px serif\`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🧠', cx, cy);
  }

  ['192','512'].forEach(s => {
    const canvas = document.getElementById('c'+s);
    drawIcon(canvas, s);
    const btn = document.getElementById('d'+s);
    btn.href = canvas.toDataURL('image/png');
  });
  </script>
</body>
</html>`;

fs.writeFileSync(path.join(iconsDir, 'generate.html'), htmlContent);
console.log('✅ Created icons/generate.html');
console.log('\\n🚀 Done! Open icons/generate.html in a browser to download the PNG files.');