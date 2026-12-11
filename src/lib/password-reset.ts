import {createHash,randomBytes} from 'node:crypto'
import {withTransaction,query} from '@/lib/db'
import {passwordVersion,passwordHash} from '@/lib/auth'
import {sendMail,mailConfigured} from '@/lib/mailer'
export const resetHash=(token:string)=>createHash('sha256').update(token).digest('hex')
export function resetBaseUrl(){
 const value=process.env.PASSWORD_RESET_BASE_URL||process.env.NEXT_PUBLIC_SITE_URL
 if(!value)return null
 try{const url=new URL(value);if(url.username||url.password||url.search||url.hash||url.pathname!=='/'||!(url.protocol==='https:'||(process.env.NODE_ENV!=='production'&&url.protocol==='http:'&&url.hostname==='localhost')))return null;return url.origin}catch{return null}
}
export function resetConfigured(){return Boolean(resetBaseUrl()&&mailConfigured())}
export async function issuePasswordReset(email:string){
 const base=resetBaseUrl();if(!base)return
 const token=randomBytes(32).toString('hex');const digest=resetHash(token)
 const recipient=await withTransaction(async c=>{
  const {rows}=await c.query<{id:string;email:string;password_hash:string}>('SELECT id,email,password_hash FROM users WHERE email=$1 AND is_active=true FOR UPDATE',[email])
  const user=rows[0];if(!user)return null
  await c.query('INSERT INTO password_resets(user_id,token_hash,password_version,expires_at) VALUES($1,$2,$3,now()+interval \'15 minutes\') ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,password_version=excluded.password_version,expires_at=excluded.expires_at,created_at=now()',[user.id,digest,passwordVersion(user.password_hash)])
  return user.email
 })
 if(!recipient)return
 try{
  const sent=await sendMail(recipient,'DZone — Reset your password','A password reset was requested for your DZone account. Open the link below within 15 minutes. It can only be used once.\n\n'+base+'/reset-password#token='+token+'\n\nIf you did not request this, you can ignore this email. Never share this link.')
  if(!sent)throw Error('Mail unavailable')
 }catch{await query('DELETE FROM password_resets WHERE token_hash=$1',[digest]);console.error('Password reset email delivery failed')}
}
export async function consumePasswordReset(token:string,password:string){
 const digest=resetHash(token)
 // Check before costly hashing, then verify again while holding the account lock.
 const lookup=await query<{user_id:string}>('SELECT user_id FROM password_resets WHERE token_hash=$1 AND expires_at>now()',[digest])
 if(!lookup.rows[0])return false
 const userId=lookup.rows[0].user_id
 const hash=await passwordHash(password)
 return withTransaction(async c=>{
  const {rows}=await c.query<{password_hash:string;is_active:boolean}>('SELECT password_hash,is_active FROM users WHERE id=$1 FOR UPDATE',[userId])
  const user=rows[0];if(!user?.is_active)return false
  const result=await c.query('DELETE FROM password_resets WHERE user_id=$1 AND token_hash=$2 AND password_version=$3 AND expires_at>now() RETURNING user_id',[userId,digest,passwordVersion(user.password_hash)])
  if(!result.rows.length)return false
  await c.query('UPDATE users SET password_hash=$1,updated_at=now() WHERE id=$2',[hash,userId])
  return true
 })
}
