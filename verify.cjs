const {chromium}=require('playwright-core');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
try{const p=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true});p.setDefaultTimeout(90000);p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
await p.goto('file:///C:/Aurelia15/Aurelia.html');const wait=ms=>p.waitForTimeout(ms);
async function shot(name){await wait(650);await p.screenshot({path:name+'.jpg',quality:89})}
await p.waitForSelector('#loading.done',{state:'attached'});console.log('loader complete');await p.click('#explore');await p.click('#enter');await p.waitForSelector('#leave');await p.waitForSelector('#loading.done',{state:'attached'});await wait(520);await wait(1850);await shot('Salon');
async function walk(i,name){
 await p.locator('#rooms button').nth(i).click();
 await p.waitForFunction(()=>!document.querySelector('#hint').innerText.includes('Walking to'));
 console.log(name,await p.locator('#rooms .active').innerText());await shot(name)
}
await walk(1,'Space1');await walk(2,'Space2');await walk(3,"Space3");await walk(4,'Space4');
await p.keyboard.press('Escape');await p.click('#close');await wait(1150);
await p.setViewportSize({width:390,height:844});await p.tap('#reset');await wait(1400);await shot('Phone');
await p.tap('#explore');await p.locator('.unit').last().tap();await wait(1250);await shot('Choose');
const client=await p.context().newCDPSession(p);
async function touch(type,d){await client.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:181-d,y:294,id:1},{x:181+d,y:294,id:2}]:[]})}
await touch('touchStart',25);for(let d of [40,70,110,145])await touch('touchMove',d);await touch('touchEnd',0);
await p.waitForSelector('#leave');await p.waitForSelector('#loading.done',{state:'attached'});await wait(520);console.log('pinch entry',await p.innerText('#address'));await shot('PhoneSuite');

let a=await p.locator('#stick').boundingBox();
const finger=(type,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:a.x+50,y:a.y+y,id:3}]:[]});
await finger('touchStart',50);await finger('touchMove',18);await wait(1300);await finger('touchEnd');await shot('Moved');
await walk(5,'Fourth');await p.click('#leave');console.log('Exit',await p.innerText('.card h2'))
}finally{await browser.close()}})()
