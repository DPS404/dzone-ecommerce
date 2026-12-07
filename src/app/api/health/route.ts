import {NextResponse} from 'next/server'
import {query} from '@/lib/db'
import {assertAuthConfigured} from '@/lib/auth'
export const dynamic='force-dynamic'
export const runtime='nodejs'
export async function GET(){
 try{
  assertAuthConfigured()
  const {rows}=await query<{ready:boolean}>(`SELECT count(*)=19 AS ready FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name=ANY($1::text[])`,[['users','categories','products','product_variants','inventory_movements','coupons','shipping_zones','orders','order_items','order_events','reviews','returns','tickets','ticket_replies','banners','pages','settings','audit_logs','rate_limits']])
  if(!rows[0]?.ready)return NextResponse.json({status:'error',database:'schema_incomplete'},{status:503,headers:{'Cache-Control':'no-store'}})
  return NextResponse.json({status:'ok',database:'connected',schema:'required_tables_present'},{headers:{'Cache-Control':'no-store'}})
 }catch{return NextResponse.json({status:'error',message:'Service configuration or database unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
