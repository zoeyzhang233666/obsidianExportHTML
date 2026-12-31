// Run: node tests/wechat-svg-test.cjs (Playwright installed, Chromium available)
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const esbuild=require('esbuild');
const {chromium}=require('playwright');
(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wx-svg-'));
 const bundle=path.join(tmp,'template.cjs');
 esbuild.buildSync({stdin:{contents:"export {buildV2Template} from './template-v2';export {getWechatEditorialStyles,WECHAT_EDITORIAL_DEFAULTS} from './template-v5';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',outfile:bundle});
 const {buildV2Template,getWechatEditorialStyles,WECHAT_EDITORIAL_DEFAULTS}=require(bundle);
 const editorial=getWechatEditorialStyles(WECHAT_EDITORIAL_DEFAULTS);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><defs><linearGradient id="grad"><stop offset="0" stop-color="#194f85"/><stop offset="1" stop-color="#8ec9e9"/></linearGradient></defs><rect id="bar" x="10" y="10" width="100" height="100" fill="url(#grad)"><animate attributeName="width" from="100" to="300" dur="2s" repeatCount="indefinite"/></rect><text x="20" y="150">动态图表</text></svg>';
 const cssSvg='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><style>rect{fill:blue}</style><rect width="400" height="200"/></svg>';
 const invalid='<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="20" height="20"/></svg>';
 const gif='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==';
 const src=s=>'data:image/svg+xml;base64,'+Buffer.from(s).toString('base64');
 const make=(contentHtml,profile=editorial)=>buildV2Template({title:'测试',tocHtml:'',contentHtml,mathCss:'',mathScript:'',wechat:true,editorial:profile});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.addInitScript(()=>{
   const original=document.execCommand.bind(document);
   document.execCommand=function(cmd){
     if(cmd!=='copy')return original(cmd);
     const data=new DataTransfer(),event=new ClipboardEvent('copy',{clipboardData:data,bubbles:true,cancelable:true});
     document.dispatchEvent(event);
     const range=window.getSelection().getRangeAt(0);
     const container=document.createElement('div');container.appendChild(range.cloneContents());
     window.captured=data.getData('text/html')||container.innerHTML;
     return true;
   };
 });
 async function open(name,html){let file=path.join(tmp,name+'.html');fs.writeFileSync(file,html);await page.goto('file://'+file);await page.waitForFunction(()=>!document.querySelector('.wechat-copy').disabled);}
 async function copy(label){await page.locator(label).click();return page.evaluate(()=>window.captured);}
 await open('mixed',make('<h1>标题</h1><p><strong>保留加粗</strong></p><p><img src="'+src(svg)+'"></p><p><img src="'+src(svg)+'"></p><img src="'+src(cssSvg)+'"><img src="'+gif+'"><img src="'+png+'">'));
 const html=await copy('.wechat-copy');
 assert.match(html,/<animate /);assert.match(html,/wxsvg0_0/);assert.match(html,/wxsvg1_0/);assert.match(html,/url\(#wxsvg0_0\)/);assert.match(html,/动态图表/);assert.match(html,/data:image\/gif;base64/);assert.ok(html.includes(png));assert.match(html,/data:image\/png;base64/);assert.ok(!html.includes('data:image/svg+xml'));assert.match(html,/保留加粗/);
 await page.waitForTimeout(1600);
 const fallback=await copy('button[aria-label*="静态 PNG"]');
 assert.ok(!fallback.includes('<animate'));assert.ok(!fallback.includes('data:image/svg+xml'));assert.ok(fallback.includes(gif));assert.ok(fallback.includes(png));
 await open('ordinary',make('<p>无 SVG</p><img src="'+gif+'"><img src="'+png+'">'));
 assert.equal(await page.locator('button[aria-label*="静态 PNG"]').count(),0);
 const old=await copy('.wechat-copy');assert.ok(old.includes(gif));assert.ok(old.includes(png));
 await open('unsafe',make('<img src="'+src(invalid)+'">'));
 const safe=await copy('.wechat-copy');assert.ok(!safe.includes('<script'));assert.ok(!safe.includes('data:image/svg+xml'));
 assert.deepEqual(errors,[]);
 console.log('PASS: inline SMIL animation, gradient ID remapping, CSS SVG fallback, PNG-compatible copy, original GIF/PNG, ordinary article, unsafe SVG fallback.');
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
