import {NextRequest,NextResponse} from 'next/server'
import {safeRequest,limited,ip,jsonError} from '@/lib/security'
import {assertAuthConfigured,clearSession} from '@/lib/auth'
import {consumePasswordReset} from '@/lib/password-reset'
export const runtime='nodejs'
export async function POST(req:NextRequest){
 if(!safeRequest(req))return jsonError('Origin denied',403)
 try{
  assertAuthConfigured()
  if(await limited('reset:ip:'+ip(req),10,15))return jsonError('Too many attempts. Try again later.',429)
  const b=await req.json()
  const token=b.token,password=b.password
  if(typeof token!=='string'||!(/^[a-f0-9]{64}$/.test(token)))return jsonError('Invalid or expired reset link. Request a new link.')
  if(typeof password!=='string'||password.length<10||Buffer.byteLength(password,'utf8')>72)return jsonError('Use a password of at least 10 characters and at most 72 UTF-8 bytes.')
  if(!await consumePasswordReset(token,password))return jsonError('Invalid or expired reset link. Request a new link.')
  await clearSession()
  return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}})
 }catch{console.error('Password reset failed');return jsonError('Unable to reset password right now.',500)}
}
