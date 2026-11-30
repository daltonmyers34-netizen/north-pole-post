const fs = require('fs'), path = require('path');
const src = path.join(__dirname, 'src');
const css = fs.readFileSync(path.join(src, 'styles.css'), 'utf8');
const fonts = fs.readFileSync(path.join(src, 'fonts.json'), 'utf8');
const js = fs.readdirSync(path.join(src, 'js')).sort().map((f) => fs.readFileSync(path.join(src, 'js', f), 'utf8')).join('\n')
  .replace('/*FONTS*/null', () => fonts);
if (/<\/script/i.test(js)) throw new Error('script end tag inside JS');
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
// syntax check
try { new Function(js); } catch (e) { console.error('JS SYNTAX ERROR:', e.message); process.exit(1); }
console.log('built', (html.length / 1024).toFixed(1) + ' KB');
