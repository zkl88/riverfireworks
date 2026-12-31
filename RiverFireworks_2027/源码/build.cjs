// 江上焰火 · 可选的离线打包器。只使用 Node.js 自带模块。
// 在源码目录运行 node build.cjs，会在项目根目录创建带时间戳的 HTML，不改写原件。
const fs = require('node:fs');
const path = require('node:path');
const chunks = ['page.txt','landscape.js','fireworks.js','theater.js'];
const html = chunks.map(name => fs.readFileSync(path.join(__dirname,name),'utf8')).join('\n');
new Function(html.split('<script>')[1].split('</script>')[0]);
const name = 'Riverlight-' + new Date().toISOString().replace(/\D/g,'').slice(0,17) + '.html';
const output = path.join(__dirname,'..',name);
fs.writeFileSync(output,html,{encoding:'utf8',flag:'wx'});
console.log(output);
