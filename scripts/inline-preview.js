const fs = require('fs'), path = require('path');
const [dist, out] = process.argv.slice(2);
const jsFiles = fs.readdirSync(path.join(dist, '_expo/static/js/web'));
const jsFile = jsFiles.find((f) => f.startsWith('entry-')) ?? jsFiles[0];
let js = fs.readFileSync(path.join(dist, '_expo/static/js/web', jsFile), 'utf8');
const mime = { '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
let n = 0;
js = js.replace(/"(\/assets\/[^"]+\.(ttf|png|jpg))"/g, (m, p) => {
  const f = path.join(dist, p);
  if (!fs.existsSync(f)) return m;
  n++;
  return JSON.stringify(`data:${mime[path.extname(p)]};base64,` + fs.readFileSync(f).toString('base64'));
});
js = js.replace(/<\/script/gi, '<\\/script');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
html = html.replace('<html lang="en">', '<html lang="ko">')
  .replace(/<link rel="icon"[^>]*>/, '')
  .replace(/<script src="[^"]+" defer><\/script>/, '');
// 미리보기 링크 안에서는 주소가 "/"가 아니라서, 앱이 홈 화면에서 시작하도록 맞춥니다.
const pre = `<script>try{if(location.pathname!=='/')history.replaceState(null,'','/'+location.hash)}catch(e){}</script>`;
html = html.replace('</head>', pre + '</head>').replace('</body>', () => `<script>${js}</script></body>`);
fs.writeFileSync(out, html);
console.log('inlined assets', n, 'size KB', Math.round(html.length / 1024));
