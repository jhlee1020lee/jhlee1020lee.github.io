const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')
const base = 'https://jhlee1020lee.github.io/'
async function build() {
 const browser = await chromium.launch({channel:'chrome'})
 try {
 const changes = await require('./projects.cjs')(browser)
 const page = await browser.newPage()
 const docs = {}
 for (const file of ['index','about','work/course-material-sync','work/aging-and-family']) {
   const url = pathToFileURL('resume/'+file+'.html')
   await page.goto(url.href,{waitUntil:'domcontentloaded'})
   if(file==='index') await page.setContent(changes['resume/index.html'],{waitUntil:'domcontentloaded'})
   docs[file] = await page.evaluate(base=>{
     document.querySelectorAll('a').forEach(el=>el.href=el.href.replace(base,'https://jhlee1020lee.github.io/'))
     document.querySelectorAll('img').forEach(el=>{el.src=el.src;el.loading='eager'})
     document.querySelectorAll('.sr-only,.arrow,.demo-tabs,.demo-footer,.demo-header').forEach(el=>el.remove())
     document.querySelectorAll('h2 br,h3 br,dd br').forEach(el=>el.replaceWith(' '))
     return document.querySelector('main').innerHTML
   },pathToFileURL('./').href)
 }
 await page.goto(pathToFileURL('resume/index.html').href,{waitUntil:'domcontentloaded'})
 await page.setContent('<html lang="ko"><head><title>이종호 | 포트폴리오</title><style>'+fs.readFileSync('scripts/print.css','utf8')+'</style></head><body></body></html>')
 await page.evaluate(({docs,base})=>{
   const [home,cv,sync,aging]=Object.values(docs).map(html=>new DOMParser().parseFromString(html,'text/html'))
   const one=(doc,sel)=>doc.querySelector(sel).outerHTML
   const all=(doc,sel)=>Array.from(doc.querySelectorAll(sel),el=>el.outerHTML)
   const sections=all(cv,'.cv-section'), projects=all(home,'.project-row'), details=all(sync,'.article-section')
   if(sections.length!==6||!projects.length||details.length!==5||aging.querySelectorAll('.article-section').length!==3)throw Error('Check updated page layout')
   const sheet=(label,html)=>document.body.insertAdjacentHTML('beforeend','<section class="sheet"><header><b>이종호　 /　 Jongho Lee</b><a href="'+base+'resume/">jhlee1020lee.github.io/resume/</a></header><main>'+html+'</main><footer>'+label+'<b>'+String(document.querySelectorAll('.sheet').length+1).padStart(2,'0')+'</b></footer></section>')
   const title=t=>'<h1>'+t+'</h1>'
   const caption=one(home,'.home-summary')
   sheet('소개와 이력','<div class="intro"><div>'+one(home,'.hero-title')+caption+'</div>'+one(home,'.home-portrait')+'</div>'+one(home,'.about-teaser div p')+sections.slice(1,4).join('')+sections[5])
   sheet('활동과 프로젝트',title('활동과 프로젝트')+one(cv,'.about-copy > p')+sections[0]+sections[4])
   const extras=all(home,'.other-project')
   const groups=[]
   for(let i=0;i<projects.length;i+=3)groups.push(projects.slice(i,i+3))
   let room=(3-groups.at(-1).length)*5
   for(let i=0;i<extras.length;){
     if(!room){groups.push([]);room=7}
     groups.at(-1).push('<div class="other-projects">'+one(home,'.other-projects h2')+extras.slice(i,i+room).join('')+'</div>')
     i+=room;room=0
   }
   groups.forEach((group,i)=>{
     const label=i?'게임과 소프트웨어':'주요 프로젝트'
     sheet(label,title(label)+(i?'':one(home,'.section-head p:last-child'))+group.join(''))
   })
   if(document.querySelectorAll('.project-row,.other-project').length!==projects.length+extras.length)throw Error('Missing PDF project')
   const heading=d=>one(d,'.article-title')+one(d,'.article-deck')+one(d,'.project-facts')
   sheet('프로젝트 상세',heading(sync)+details.slice(0,2).join(''))
   sheet('프로젝트 상세',title('course-material-sync')+details.slice(2).join('')+'<a href="'+base+'resume/work/course-material-sync.html#demo">온라인에서 실행 기록 보기 ↗</a>')
   sheet('프로젝트 상세',heading(aging)+one(aging,'.article-body'))
   
   document.querySelectorAll('.article-section h2,.project-title').forEach(e=>{e.innerHTML=e.innerHTML.replace(/<br>/g,' ')})
 },{docs,base})
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 await page.evaluate(()=>{
   const rows=document.querySelectorAll('.project-row')
   if(!document.querySelector('#experience') || !rows.length)throw Error('Missing experience or work')
   for(const el of document.querySelectorAll('a'))if(el.href.startsWith('file:'))throw Error('Local link in PDF')
 })
 const sizes=await page.evaluate(()=>[...document.querySelectorAll('.sheet')].map(s=>{
 const m=s.querySelector('main')
 for(let font=11.5;font>=9;font-=.25){m.style.fontSize=font+'pt';if(m.scrollHeight<=m.clientHeight)break}
 return [m.style.fontSize,m.scrollHeight-m.clientHeight,m.scrollWidth-m.clientWidth]
 }))
 console.log(sizes)
 if(sizes.some(([,y,x])=>x||y))throw Error('PDF overflow')
 const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true})
 for(const [path,data] of Object.entries(changes))fs.writeFileSync(path,data)
 fs.writeFileSync('assets/jongho-lee-portfolio.pdf',pdf)
 }finally{await browser.close()}
}
build().catch(e=>{console.error(e);process.exitCode=1})
