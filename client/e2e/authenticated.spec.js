import { test, expect } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'
const require=createRequire(path.resolve('../server/package.json'))
const jwt=require('jsonwebtoken')
const origin='http://127.0.0.1:5051'
const password='Disposable-password-123!'
const fixture=name=>path.resolve('../server/tests/fixtures',name)
async function register(page, suffix) {
  const email=`e2e-${suffix}-${Date.now()}@example.test`
  await page.goto('/register')
  await page.getByLabel('Full name').fill(`Test ${suffix}`)
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password',{exact:true}).fill(password)
  const response=page.waitForResponse(r=>r.url()===`${origin}/api/auth/register`)
  await page.locator('button[type=submit]').click()
  const auth=await (await response).json()
  await expect(page).toHaveURL(/dashboard/)
  return {...auth,email}
}
async function login(page, email) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password',{exact:true}).fill(password)
  await page.locator('button[type=submit]').click()
  await expect(page).toHaveURL(/dashboard/)
}
async function logout(page) {
  await page.goto('/dashboard')
  await page.getByRole('button',{name:'Sign out'}).click()
  await expect(page).toHaveURL(/login/)
}
async function upload(page, name) {
  await page.goto('/upload')
  const response=page.waitForResponse(r=>r.url()===`${origin}/api/upload`&&r.request().method()==='POST')
  await page.getByLabel('Upload document',{exact:true}).setInputFiles(fixture(name))
  const result=await response
  expect(result.status()).toBe(201)
  return (await result.json()).document
}
async function completed(request,auth,id) {
  let document
  await expect.poll(async()=>{
    const response=await request.get(`${origin}/api/upload/${id}`,{headers:{Authorization:`Bearer ${auth.token}`}})
    expect(response.status()).toBe(200)
    document=(await response.json()).document
    return document.status
  },{timeout:90000,intervals:[500,1000,2000]}).toBe('completed')
  return document
}
async function inspect(page,name) {
  await page.goto('/library')
  await page.getByRole('button').filter({hasText:name}).click()
  await expect(page.getByRole('heading',{name,exact:true})).toBeVisible()
}

test('real authentication, OCR queue, aligned evidence, review, exports and deletion',async({page,request})=>{
  const auth=await register(page,'workflow')
  await logout(page)
  await login(page,auth.email)
  const uploaded=await upload(page,'invoice-scan.png')
  const document=await completed(request,auth,uploaded._id)
  expect(document.extraction.fields.invoiceNumber).toBe('INV-123')
  await inspect(page,'invoice-scan.png')
  await page.getByRole('button',{name:'Show Invoice Number evidence'}).click()
  await expect(page.getByTestId('evidence-preview')).toBeVisible()
  await expect(page.getByTestId('evidence-box').first()).toBeVisible()
  const rects=await page.getByTestId('evidence-preview').evaluate(svg=>{
    const v=svg.viewBox.baseVal
    return [...svg.querySelectorAll('rect')].map(r=>({valid:r.x.baseVal.value>=0&&r.y.baseVal.value>=0&&r.x.baseVal.value+r.width.baseVal.value<=v.width&&r.y.baseVal.value+r.height.baseVal.value<=v.height}))
  })
  expect(rects.length).toBeGreaterThan(0);expect(rects.every(r=>r.valid)).toBe(true)
  await page.setViewportSize({width:480,height:850})
  await expect(page.getByTestId('evidence-box').first()).toBeVisible()
  const saved=page.waitForResponse(r=>r.url().endsWith('/review')&&r.request().method()==='PATCH')
  await page.getByLabel('Invoice Number',{exact:true}).fill('CORRECTED-789')
  await page.getByLabel('Invoice Number',{exact:true}).blur();expect((await saved).status()).toBe(200)
  await page.getByRole('button',{name:'Mark reviewed'}).click()
  await expect.poll(async()=>((await (await request.get(`${origin}/api/upload/${uploaded._id}`,{headers:{Authorization:`Bearer ${auth.token}`}})).json()).document.reviewStatus)).toBe('reviewed')
  for(const format of ['JSON','CSV']) {
    const download=page.waitForEvent('download')
    await page.getByRole('button',{name:format,exact:true}).click()
    const contents=await fs.readFile(await (await download).path(),'utf8')
    expect(contents).toContain('CORRECTED-789')
    if(format==='JSON') expect(JSON.parse(contents).reviewStatus).toBe('reviewed')
  }
  const unchanged=await completed(request,auth,uploaded._id)
  expect(unchanged.extraction.fields.invoiceNumber).toBe('INV-123')
  expect(unchanged.corrections.invoiceNumber).toBe('CORRECTED-789')
  await page.getByRole('button',{name:'Delete',exact:true}).click()
  await expect(page.getByRole('button').filter({hasText:'invoice-scan.png'})).toHaveCount(0)
  for(const route of ['', '/file','/pages/1/preview','/export/json']) expect((await request.get(`${origin}/api/upload/${uploaded._id}${route}`,{headers:{Authorization:`Bearer ${auth.token}`}})).status()).toBe(404)
})

test('two users cannot read, modify, query, export or delete each other’s documents or chats; account switching clears cache',async({browser,request})=>{
  const contextA=await browser.newContext(),contextB=await browser.newContext()
  const a=await contextA.newPage(),b=await contextB.newPage()
  try {
    const owner=await register(a,'owner'),other=await register(b,'other')
    const doc=await upload(a,'tables/table-0.png')
    const processed=await completed(request,owner,doc._id)
    expect(processed.extraction.lineItems.length).toBeGreaterThan(0)
    await inspect(a,'table-0.png')
    await a.getByRole('button',{name:'Show row 1 evidence'}).click()
    await expect(a.getByTestId('evidence-box')).toHaveCount(1)
    await expect(a.getByTestId('evidence-preview')).toBeVisible()
    await a.goto('/chat')
    const secret='Private owner question E2E 9182'
    await a.getByRole('textbox').fill(secret)
    const answer=a.waitForResponse(r=>r.url()===`${origin}/api/query`&&r.request().method()==='POST')
    await a.getByRole('button',{name:'Send question'}).click()
    const response=await answer;expect(response.status()).toBe(200)
    const chat=await response.json();expect(chat.availability).toBe('unavailable');expect(chat.sources).toEqual([])
    await expect(a.getByText(secret,{exact:true})).toBeVisible()
    await a.reload();await expect(a.getByText(secret,{exact:true})).toBeVisible()
    const headers={Authorization:`Bearer ${other.token}`}
    for(const suffix of ['','/file','/pages/1/preview','/export/json','/export/csv']) expect((await request.get(`${origin}/api/upload/${doc._id}${suffix}`,{headers})).status()).toBe(404)
    for(const data of [{key:'invoiceNumber',value:'attack'},{itemIndex:0,itemField:'description',value:'attack'},{reviewStatus:'reviewed'}]) expect((await request.patch(`${origin}/api/upload/${doc._id}/review`,{headers,data})).status()).toBe(404)
    expect((await request.delete(`${origin}/api/upload/${doc._id}`,{headers})).status()).toBe(404)
    for(const data of [{question:'attack',documentId:doc._id,userId:owner.user.id},{question:'attack',chatId:chat.chatId}]) expect((await request.post(`${origin}/api/query`,{headers,data})).status()).toBe(404)
    expect((await request.get(`${origin}/api/query/chats/${chat.chatId}`,{headers})).status()).toBe(404)
    expect((await request.delete(`${origin}/api/query/chats/${chat.chatId}`,{headers})).status()).toBe(404)
    expect((await (await request.get(`${origin}/api/upload`,{headers})).json()).documents).toEqual([])
    expect((await (await request.get(`${origin}/api/query/chats`,{headers})).json()).chats).toEqual([])
    const stillOwned=await completed(request,owner,doc._id)
    expect(stillOwned.extraction).toEqual(processed.extraction);expect(stillOwned.reviewStatus).toBe('unreviewed')
    expect((await request.get(`${origin}/api/query/chats/${chat.chatId}`,{headers:{Authorization:`Bearer ${owner.token}`}})).status()).toBe(200)
    await b.goto('/library');await expect(b.getByText('No documents yet.',{exact:false})).toBeVisible()
    for(const token of [null,'invalid.jwt.token']) for(const route of ['/api/upload','/api/upload/'+doc._id+'/pages/1/preview','/api/query/chats']) expect((await request.get(origin+route,{headers:token?{Authorization:`Bearer ${token}`}:{}})).status()).toBe(401)
    await logout(a);await login(a,other.email);await a.goto('/chat')
    await expect(a.getByText(secret,{exact:true})).toHaveCount(0)
    await expect(a.getByText('table-0.png',{exact:true})).toHaveCount(0)
    await a.reload();await expect(a.getByText(secret,{exact:true})).toHaveCount(0)
    expect(await a.evaluate(()=>Object.keys(localStorage).some(k=>k==='mindvault_chat_history'))).toBe(false)
  } finally {await contextA.close();await contextB.close()}
})

test('mixed PDF uses the correct OCR page and native pages abstain from boxes',async({page,request})=>{
  const auth=await register(page,'pdf')
  const doc=await upload(page,'mixed.pdf')
  const processed=await completed(request,auth,doc._id)
  expect(processed.pages.map(p=>p.method)).toEqual(['native','ocr'])
  expect(processed.pages.map(p=>p.number)).toEqual([1,2])
  await inspect(page,'mixed.pdf')
  await page.getByRole('button',{name:'Aligned OCR preview',exact:true}).click()
  await expect(page.getByText('This page uses embedded text.',{exact:false})).toBeVisible()
  await expect(page.getByTestId('evidence-box')).toHaveCount(0)
  await page.getByRole('combobox',{name:'Source page'}).selectOption('2')
  await expect(page.getByTestId('evidence-preview')).toBeVisible()
  const headers={Authorization:`Bearer ${auth.token}`}
  expect((await request.get(`${origin}/api/upload/${doc._id}/pages/0/preview`,{headers})).status()).toBe(400)
  expect((await request.get(`${origin}/api/upload/${doc._id}/pages/99/preview`,{headers})).status()).toBe(404)
  expect((await request.get(`${origin}/api/upload/${doc._id}/pages/1/preview`,{headers})).status()).toBe(409)
  const preview=await request.get(`${origin}/api/upload/${doc._id}/pages/2/preview`,{headers})
  expect(preview.status()).toBe(200);expect(preview.headers()['cache-control']).toContain('no-store')
})

test('rotated scan highlights the normalized OCR evidence rather than the original orientation',async({page,request})=>{
  const sharp=require('sharp')
  const buffer=await sharp(fixture('invoice-scan.png')).rotate(90,{background:'white'}).png().toBuffer()
  const auth=await register(page,'rotated')
  await page.goto('/upload')
  const uploaded=page.waitForResponse(r=>r.url()===`${origin}/api/upload`&&r.request().method()==='POST')
  await page.getByLabel('Upload document',{exact:true}).setInputFiles({name:'rotated-invoice.png',mimeType:'image/png',buffer})
  const doc=(await (await uploaded).json()).document
  const processed=await completed(request,auth,doc._id)
  expect(processed.extraction.fields.invoiceNumber).toBe('INV-123')
  expect(Math.abs(processed.pages[0].rotationDegrees)%180).toBe(90)
  await inspect(page,'rotated-invoice.png')
  await page.getByRole('button',{name:'Show Invoice Number evidence'}).click()
  await expect(page.getByTestId('evidence-preview')).toBeVisible()
  await expect(page.getByTestId('evidence-box').first()).toBeVisible()
})


test('missing, expired and tampered sessions fail before protected actions',async({page,request})=>{
  const owner=await register(page,'sessions')
  const expired=jwt.sign({id:owner.user.id},'mindvault-disposable-e2e-secret-never-use-in-production',{expiresIn:-1})
  const forged=jwt.sign({id:owner.user.id},'wrong-secret',{expiresIn:'1h'})
  for(const token of [null,expired,forged]) {
    const headers=token?{Authorization:`Bearer ${token}`}:{},id='000000000000000000000001'
    for(const [method,route,data] of [
      ['get','/api/auth/me'],['get','/api/upload'],['get',`/api/upload/${id}`],
      ['get',`/api/upload/${id}/file`],['get',`/api/upload/${id}/pages/1/preview`],
      ['get',`/api/upload/${id}/export/json`],['patch',`/api/upload/${id}/review`,{reviewStatus:'reviewed'}],
      ['delete',`/api/upload/${id}`],['post','/api/query',{question:'private'}],['get','/api/query/chats']
    ]) expect((await request[method](origin+route,{headers,...(data?{data}:{})})).status()).toBe(401)
  }
})

test('evaluation page shows accepted fresh precision and labels historical rejections',async({page})=>{
  await page.goto('/evaluation')
  await expect(page.getByRole('heading',{name:'Accepted real-receipt table evaluation'})).toBeVisible()
  await expect(page.getByText('8/34 → 8/33')).toBeVisible()
  await expect(page.getByRole('heading',{name:'Optional native OCR table recovery'})).toBeVisible()
  await expect(page.getByText('36/106 → 37/107')).toBeVisible()
  await expect(page.getByRole('heading',{name:'Optional neural receipt recovery'})).toBeVisible()
  await expect(page.getByText('10/77 → 13/80')).toBeVisible()
  await expect(page.getByText('44/101 → 58/108')).toBeVisible()
  await expect(page.getByText(/Raw alternative-engine word error rate worsens/)).toBeVisible()
  await expect(page.getByText('Rejected word-join candidate — neutral noisy held-out result')).toBeVisible()
  await expect(page.getByText('Production extraction remains unchanged.')).toHaveCount(0)
})

test('configured neural OCR completes an authenticated receipt job and keeps evidence owner scoped',async({page,request,browser})=>{
  test.skip(process.env.E2E_NEURAL_OCR!=='1','Requires the explicitly configured native and neural test assets')
  const auth=await register(page,'neural-owner'),sharp=require('sharp'),buffer=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750"><rect width="1200" height="750" fill="white"/><g font-family="sans-serif" font-size="44"><text x="80" y="100">Receipt</text><text x="80" y="250">1</text><text x="200" y="250">Paper</text><text x="800" y="250">7.00</text><text x="80" y="350">2</text><text x="200" y="350">Folders</text><text x="800" y="350">8.00</text><text x="80" y="500">Total</text><text x="800" y="500">15.00</text></g></svg>')).png().toBuffer()
  await page.goto('/upload')
  const response=page.waitForResponse(r=>r.url()===`${origin}/api/upload`&&r.request().method()==='POST')
  await page.getByLabel('Upload document',{exact:true}).setInputFiles({name:'neural-receipt.png',mimeType:'image/png',buffer})
  const uploaded=await (await response).json(),document=await completed(request,auth,uploaded.document._id)
  expect(document.classification.type).toBe('receipt');expect(document.extraction.nativeOcr.status).toBe('completed');expect(document.extraction.neuralOcr.status).toBe('completed');expect(document.extraction.neuralOcr.pagesAttempted).toBe(1)
  expect(document.pages[0].text).toContain('Receipt');expect(document.extraction.lineItems.length).toBeGreaterThanOrEqual(2)
  await inspect(page,'neural-receipt.png');await page.getByRole('button',{name:'Show row 1 evidence'}).click();await expect(page.getByTestId('evidence-box')).toHaveCount(1)
  const otherContext=await browser.newContext()
  try{const other=await register(await otherContext.newPage(),'neural-other');for(const route of ['', '/pages/1/preview','/export/json'])expect((await request.get(`${origin}/api/upload/${document._id}${route}`,{headers:{Authorization:`Bearer ${other.token}`}})).status()).toBe(404)}finally{await otherContext.close()}
})
