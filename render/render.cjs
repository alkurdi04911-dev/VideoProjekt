// Rendert die Animation Bild für Bild (Playwright/Chromium) und kodiert mit ffmpeg.
// node render/render.cjs <out.mp4> [workers=3] [scale=1] [t0] [t1]   (Umgebungsvariable HTML wählt die Seite)
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const out = path.resolve(process.argv[2] || 'build/video_noaudio.mp4');
const workers = Number(process.argv[3] || 3);
const scale = Number(process.argv[4] || 1);
// Andere Seite rendern: HTML=vier_merkmale/web/index.html node render/render.cjs …
const html = 'file://' + path.resolve(process.env.HTML || path.resolve(__dirname, '../src/index.html'));
const tmpDir = path.join(path.dirname(out), 'chunks');
fs.mkdirSync(tmpDir, { recursive: true });

async function renderRange(id, f0, f1, fps) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => console.error(`[w${id}] PAGEERROR`, e.message));
  await page.goto(html);
  await page.evaluate(async () => { await window.loadFonts(); });
  const file = path.join(tmpDir, `chunk_${String(id).padStart(2, '0')}.mp4`);
  const W = Math.round(1080 * scale / 2) * 2, H = Math.round(1920 * scale / 2) * 2;
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-vf', `scale=${W}:${H}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'medium', '-crf', scale < 1 ? '23' : '16',
    '-pix_fmt', 'yuv420p', '-r', String(fps), '-threads', '2', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const b64 = await page.evaluate(t => { window.render(t); return document.getElementById('c').toDataURL('image/jpeg', .94).split(',')[1]; }, f / fps);
    const ok = ff.stdin.write(Buffer.from(b64, 'base64'));
    if (!ok) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - f0) % 150 === 0) console.log(`[w${id}] ${f - f0}/${f1 - f0}  ${((Date.now() - t0) / Math.max(1, f - f0)).toFixed(0)} ms/Bild`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  return file;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(html);
  const { dur, fps } = await p.evaluate(() => ({ dur: window.DURATION, fps: window.FPS }));
  await b.close();
  const t0 = Number(process.argv[5] || 0), t1 = Number(process.argv[6] || dur);
  const F0 = Math.round(t0 * fps), F1 = Math.round(t1 * fps);
  const n = F1 - F0, per = Math.ceil(n / workers);
  console.log(`Rendere ${n} Bilder (${(n / fps).toFixed(1)} s) mit ${workers} Prozessen …`);
  const jobs = [];
  for (let i = 0; i < workers; i++) {
    const a = F0 + i * per, z = Math.min(F1, a + per);
    if (a < z) jobs.push(renderRange(i, a, z, fps));
  }
  const files = await Promise.all(jobs);
  const list = path.join(tmpDir, 'list.txt');
  fs.writeFileSync(list, files.map(f => `file '${f}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]);
  console.log('fertig:', out);
})();
