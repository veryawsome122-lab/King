// Loads the DOM-free engine into one scope for headless testing
const fs=require('fs'), path=require('path');
module.exports = function(){
  const dir=path.join(__dirname,'..','src');
  const code=fs.readdirSync(dir).filter(f=>/^[123].*\.js$/.test(f)).sort().map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
  return new Function(code+`\nreturn {run:(s)=>eval(s)};`)();
};
