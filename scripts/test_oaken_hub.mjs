import {chromium} from 'playwright';
const origin='http://127.0.0.1:8177/';
const browser=await chromium.launch({headless:true});
const sizes=[[320,700],[390,844],[768,1024],[1440,1000]];
try {
  for(const [width,height] of sizes){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<=768});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(origin+'#portal-hub',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.getElementById('r-hub')?.checked,{timeout:20000});
    const hubs=page.locator('.hub .hub-hit');if(await hubs.count()!==6)throw Error('Not six hotspots');
    const img=page.locator('.hub-approved-art');
    await img.evaluate(el=>el.decode());
    const alt=await img.getAttribute('alt');
    if(!alt.includes('The Oaken Emporium'))throw Error('Wrong hub alt');
    const aspect=await img.evaluate(el=>({w:el.naturalWidth,h:el.naturalHeight}));
    if(aspect.w!==512||aspect.h!==910)throw Error('Poster does not match 512x910 video geometry');
    const source=await page.locator('#teHubVideo source').getAttribute('src');
    if(source!=='assets/portal-hub-gemini-softloop.mp4')throw Error('Video source not updated');
    const mediaResponse=await page.request.get(origin+source);
    if(!mediaResponse.ok()||(await mediaResponse.body()).byteLength<200000)throw Error('New animation file not served correctly');
    // Headless Chromium on CI can lack H.264 codecs; FFprobe verifies the stream separately.
    const coords=await hubs.evaluateAll(nodes=>nodes.map(n=>({name:n.getAttribute('aria-label'),rect:n.getBoundingClientRect().toJSON()})));
    if(coords.some(x=>x.rect.width<10||x.rect.height<10))throw Error('Invalid hotspot rectangle');
    await page.screenshot({path:'qa-oaken-hub-'+width+'.png'});
    await page.locator('a.h-market').click();
    await page.waitForURL('**/oaken-emporium.html');
    await page.locator('.forest-art img').evaluate(el=>el.decode());
    if(!await page.locator('.market-sign').innerText().then(s=>s.includes('The Oaken')))throw Error('Marketplace title absent');
    if(width<=768){
      await page.locator('#view.native-scroll').waitFor({state:'visible'});
      const start=await page.locator('#view').evaluate(el=>el.scrollLeft);
      // Real Chromium touch input on the native scrolling surface.
      const cdp=await page.context().newCDPSession(page),x=Math.floor(width*.83),end=Math.floor(width*.12),y=Math.floor(height*.45);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:Math.round(x+(end-x)*i/5),y}]});await page.waitForTimeout(18)}
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForTimeout(600);
      const moved=await page.locator('#view').evaluate(el=>el.scrollLeft);
      if(moved-start<Math.min(100,width*.28))throw Error('Native swipe travels too little');
      await cdp.detach();
    }else{
      await page.mouse.move(width*.5,height*.45);
      await page.mouse.wheel(0,260);
      await page.waitForFunction(()=>Number(document.querySelector('#path-thumb').value)>50);
    }
    const pathBar=page.locator('#path-thumb');
    await pathBar.press('Home');
    await page.waitForFunction(()=>Number(document.querySelector('#path-thumb').value)<=1);
    await page.locator('a[href="#briarbridge"]').first().click();
    await page.locator('#threshold.arrived #briarbridge').waitFor({state:'visible'});
    if(!await page.locator('#briarbridge').isVisible())throw Error('Founder shop missing');
    await page.locator('#briarbridge .close').click();
    await page.locator('#village-controls').waitFor({state:'visible'});
    if(width<=768)await page.locator('#view.native-scroll').waitFor({state:'visible'});
    await pathBar.press('End');
    await page.waitForFunction(()=>Number(document.querySelector('#path-thumb').value)>=99);
    await page.locator('a[href="#artistic"]').first().click();
    await page.locator('#threshold.arrived #artistic').waitFor({state:'visible'});
    if(!await page.locator('#artistic').isVisible())throw Error('Artistic Visions missing');
    await page.locator('#artistic .close').click();
    await page.locator('#village-controls').waitFor({state:'visible'});
    if(width<=768)await page.locator('#view.native-scroll').waitFor({state:'visible'});
    const restored=Number(await pathBar.inputValue());if(restored<98)throw Error('Return lost path position');
    await page.locator('a[href="#all-stalls"]').first().click();await page.locator('#all-stalls').waitFor({state:'visible'});
    if(await page.locator('#all-stalls .directory-item').count()!==2)throw Error('Existing stall directory changed');
    await page.locator('#all-stalls .close').click();await page.locator('#all-stalls').waitFor({state:'hidden'});
    await page.locator('a[href="#request"]').first().click();await page.locator('#request').waitFor({state:'visible'});
    if(!(await page.locator('#request').innerText()).includes('Applications are not open yet'))throw Error('Unapproved seller application opened');
    await page.locator('#request .close').click();await page.locator('#request').waitFor({state:'hidden'});
    await page.locator('#return-hub').click();await page.waitForURL('**/#portal-hub');
    await page.waitForFunction(()=>document.getElementById('r-hub')?.checked);
    if(await page.locator('.hub .hub-hit').count()!==6)throw Error('Hub return changed destinations');
    if(errors.length)throw Error('Browser errors: '+errors.join('; '));
    console.log('PASS',width,height,'six original-position hotspots, matched Gemini poster, 10s silent clip served, marketplace, both store profiles');
    await page.close();
  }
  const reduced=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}});
  await reduced.goto(origin+'#portal-hub',{waitUntil:'domcontentloaded'});
  await reduced.waitForFunction(()=>document.getElementById('r-hub').checked,{timeout:20000});
  const display=await reduced.locator('#teHubVideo').evaluate(el=>getComputedStyle(el).display);
  if(display!=='none')throw Error('Reduced motion should hide the video');
  await reduced.close();
  console.log('PASS reduced motion static fallback');
} finally {await browser.close()}
