import {test,expect} from '@playwright/test'
test.use({channel:'msedge',baseURL:process.env.PORTAL_URL||'http://127.0.0.1:5174'})
test('Parts Search layouts share state and remain scoped',async({page})=>{
 await page.goto('/')
 const toggle=page.locator('.layoutSwitch')
 await expect(toggle).toHaveCount(0)
 await page.locator('#dealer').fill('DL-4209')
 await page.locator('#password').fill('Demo@123')
 await page.getByRole('button',{name:'Sign In'}).click()
 await page.locator('#lookup').fill('G500')
 await toggle.getByText('UI 2').click()
 await expect(page.locator('.methodLabel')).toContainText('Engine Model')
 for(const width of [1440,768,390,320]){
  await page.setViewportSize({width,height:850})
  expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),String(width)).toBe(width)
  if(width===1440)await page.screenshot({path:'test-results/sidebar.png'})
 }
 await toggle.getByText('UI 1').click()
 await expect(page.locator('#lookup')).toHaveValue('G500')
 await toggle.getByText('UI 2').click()
 for(const i of [1,2]){
  await page.locator('.methods button').nth(i).click()
  for(const width of [390,768,1440]){
   await page.setViewportSize({width,height:850})
   expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),i+' at '+width).toBe(width)
  }
 }
 await page.locator('nav').getByText('Order History').click()
 await expect(toggle).toHaveCount(0)
})
