import {NextRequest,NextResponse} from 'next/server'
import {calculate,CheckoutInputError} from '@/lib/checkout'
import {settings} from '@/lib/store'
import {jsonError,safeRequest,limited,ip} from '@/lib/security'
export const runtime='nodejs'
export async function POST(req:NextRequest){if(!safeRequest(req))return jsonError('Origin denied',403);try{if(await limited('quote:'+ip(req),120,5))return jsonError('Too many requests. Try again shortly.',429);const b=await req.json();const [quote,s]=await Promise.all([calculate(b.items,b.district,b.coupon),settings()]);return NextResponse.json({ok:true,...quote,bankDetails:s.bank_details,enabled:{cod:s.cod_enabled==='true',bank:s.bank_enabled==='true'}})}catch(e:unknown){if(e instanceof CheckoutInputError)return jsonError(e.message);console.error('Quote failed',e);return jsonError('Unable to calculate quote right now.',500)}}
