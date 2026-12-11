import {NextRequest,NextResponse,after} from 'next/server'
import {createHash} from 'node:crypto'
import {safeRequest,limited,ip,jsonError} from '@/lib/security'
import {cleanText,validEmail} from '@/lib/utils'
import {assertAuthConfigured} from '@/lib/auth'
import {issuePasswordReset,resetConfigured} from '@/lib/password-reset'
export const runtime='nodejs'
export const maxDuration=60
const accepted=()=>NextResponse.json({ok:true,message:'If an active account exists for this email, a reset link will be sent.'},{headers:{'Cache-Control':'no-store'}})
export async function POST(req:NextRequest){
 if(!safeRequest(req))return jsonError('Origin denied',403)
 try{
  const b=await req.json();const email=cleanText(b.email,150).toLowerCase()
  if(!validEmail(email))return jsonError('Enter a valid email address.')
  assertAuthConfigured()
  if(!resetConfigured())return jsonError('Password recovery is not available yet. Please contact support.',503)
  if(await limited('forgot:ip:'+ip(req),10,15))return jsonError('Too many requests. Try again later.',429)
  const key=createHash('sha256').update(email).digest('hex')
  if(await limited('forgot:email:'+key,3,15))return accepted()
  after(async()=>{try{await issuePasswordReset(email)}catch{console.error('Password reset request failed')}})
  return accepted()
 }catch{console.error('Password reset request unavailable');return jsonError('Unable to request a reset right now.',500)}
}
