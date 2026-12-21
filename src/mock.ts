import {http,HttpResponse,delay} from 'msw'
import {setupWorker} from 'msw/browser'
export const worker=setupWorker(http.post('/api/login',async({request})=>{
 const {id,password}=await request.json() as {id:string,password:string}
 await delay(350)
 const valid=['dl-4209','user@greavespartner.com'].includes(id.toLowerCase()) && password==='Demo@123'
 return HttpResponse.json({valid},{status:valid?200:401})
}),http.post('/api/password-reset',async()=>{
 await delay(350)
 return HttpResponse.json({accepted:true},{status:202})
}))
