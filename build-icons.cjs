// Commit the generated SVG too, so static deployments need no build step.
const {readFileSync, writeFileSync} = require("node:fs");
const icons = require("lucide");
const html = readFileSync("public/index.html","utf8");
const names = new Set([...html.matchAll(/href="\/muse-icons.svg#([\w-]+)"/g)].map(match=>match[1]));
const symbols = [...names].map(name=>{
  const key = name.replace(/(^|-)(\w)/g,(_,dash,letter)=>letter.toUpperCase());
  const [, , children] = icons[key];
  const shapes = children.map(([tag, attrs])=>{
    const props = Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(" ");
    return '<'+tag+' '+props+'/>';
  });
  return '<symbol id="'+name+'" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+shapes.join("")+'</g></symbol>';
});
const license = readFileSync("node_modules/lucide/LICENSE","utf8");
writeFileSync("public/muse-icons.svg", '<svg xmlns="http://www.w3.org/2000/svg">\n<!--'+license+'-->\n'+symbols.join("\n")+'\n</svg>\n');
