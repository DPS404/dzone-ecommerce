import {NextRequest,NextResponse} from 'next/server'
import {query} from '@/lib/db'
import {cleanText,validEmail} from '@/lib/utils'
import {jsonError,limited,ip,safeRequest} from '@/lib/security'
export const runtime='nodejs'
export async function POST(req:NextRequest){
 if(!safeRequest(req))return jsonError('Origin denied',403)
 try{
  if(await limited('track:'+ip(req),25,15))return jsonError('Try again later.',429)
  const body=await req.json();const no=cleanText(body.orderNumber,80).toUpperCase(),email=cleanText(body.email,150).toLowerCase()
  if(!validEmail(email)||!no)return jsonError('Enter a valid order number and email.')
  const {rows}=await query<{id:string;order_number:string;status:string;payment_status:string;payment_method:string;courier:string;tracking_number:string;created_at:Date}>('SELECT id,order_number,status,payment_status,payment_method,courier,tracking_number,created_at FROM orders WHERE order_number=$1 AND lower(email)=$2',[no,email])
  const order=rows[0];if(!order)return jsonError('No matching order was found.',404)
  const events=await query<{event:string;created_at:Date}>('SELECT event,created_at FROM order_events WHERE order_id=$1 ORDER BY created_at ASC',[order.id])
  const milestones:Record<string,Date>={pending:order.created_at}
  for(const e of events.rows){
   const status=e.event==='customer_cancelled'?'cancelled':e.event.match(/^status:(confirmed|processing|shipped|delivered|cancelled|returned)\/payment:/)?.[1]
   if(status&&!milestones[status])milestones[status]=e.created_at
  }
  const {id,...publicOrder}=order
  return NextResponse.json({order:{...publicOrder,milestones}},{headers:{'Cache-Control':'no-store'}})
 }catch(e){console.error('Tracking failed',e);return jsonError('Unable to track your order right now.',500)}
}
