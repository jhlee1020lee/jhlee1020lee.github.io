const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const dictionary = 'scripts/projects.ko.json'
const read = f => fs.readFileSync(f,'utf8')
async function syncProjects(browser) {
  const page = await browser.newPage()
  await page.goto(pathToFileURL('index.html').href,{waitUntil:'domcontentloaded'})
  const dict = JSON.parse(read(dictionary))
  const missing = await page.evaluate(dict=>{
    const rows = [...document.querySelectorAll('#work .project-row, #work .other-project')]
    if (!rows.length || rows.length !== document.querySelectorAll('#work article').length)
      throw Error('Use project-row or other-project for every project')
    window.cards = rows
    window.parts = []
    for (const row of rows) {
      const walker = document.createTreeWalker(row,NodeFilter.SHOW_TEXT)
      while(walker.nextNode()) parts.push(walker.currentNode)
      for(const el of row.querySelectorAll('[alt],[aria-label]'))
        for(const name of ['alt','aria-label']) if(el.hasAttribute(name)) parts.push(el.getAttributeNode(name))
    }
    return [...new Set(parts.map(n=>n.nodeValue.trim()).filter(s=>/[A-Za-z]/.test(s)&&!Object.hasOwn(dict,s)))]
  },dict)
  if(missing.length) {
    const gt=await browser.newPage({locale:'ko-KR'})
    for(const s of missing) {
      if(s.length>4500) throw Error('Split the project description before translating')
      await gt.goto('about:blank')
      await gt.goto('https://translate.google.com/?sl=en&tl=ko&text='+encodeURIComponent(s)+'&op=translate',{waitUntil:'domcontentloaded'})
      const output=gt.locator('span[lang=ko] span[jsname=W297wb]')
      await output.first().waitFor({timeout:15000})
      const result=(await output.allInnerTexts()).join(' ').trim()
      if(!result || (s.length>40 && !/[가-힣]/.test(result))) throw Error('Review the Korean translation for '+s)
      dict[s]=result
      console.log('Translated:',s,'=>',result)
    }
    await gt.close()
  }
  const outputs=await page.evaluate(dict=>{
    for(const node of parts){
      const key=node.nodeValue.trim()
      if(Object.hasOwn(dict,key)) node.nodeValue=node.nodeValue.replace(key,()=>dict[key])
    }
    const render=prefix=>cards.map(card=>{
      const copy=card.cloneNode(true)
      for(const img of copy.querySelectorAll('img[src^="assets/"]'))img.setAttribute('src',prefix+img.getAttribute('src'))
      for(const link of copy.querySelectorAll('a[href^="work/"]'))if(!prefix)link.setAttribute('href','resume/'+link.getAttribute('href'))
      return copy.outerHTML
    })
    return [render(''),render('../')]
  },dict)
  await page.close()
  const changes={}
  for(const [i,file] of ['resume.html','resume/index.html'].entries()){
    const old=read(file), start=old.indexOf('<article class="project-row'),end=old.lastIndexOf('</article>')+10
    const header=old.match(/<div class="other-projects"[^>]*><h2[^>]*>.*?<\/h2>/)?.[0]
    if(start<0||end<=start||!header)throw Error('Check project markup in '+file)
    const rows=outputs[i], split=rows.findIndex(row=>row.startsWith('<article class="other-project"'))
    if(split<1)throw Error('Expected featured and additional projects')
    changes[file]=old.slice(0,start)+rows.slice(0,split).join('\n')+'\n'+header+rows.slice(split).join('\n')+old.slice(end)
  }
  if(missing.length) changes[dictionary]=JSON.stringify(dict,null,2)+'\n'
  return changes
}
module.exports=syncProjects
