// ينشئ tests/mock.html من index.html مع البديل المحلي لخدمات Claude
const fs=require('fs'),path=require('path'),f=n=>path.join(__dirname,n);
const html=fs.readFileSync(f('../index.html'),'utf8'),mock=fs.readFileSync(f('mock-claude.js'),'utf8');
if(!html.includes('<header'))throw new Error('لم أجد <header في index.html');
fs.writeFileSync(f('mock.html'),html.replace('<header',()=>`<script>\n${mock}</script>\n<header`));
console.log('tests/mock.html');
