'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {KeyRound,Mail,CheckCircle2} from 'lucide-react'
export default function RecoveryForm({mode}:{mode:'request'|'reset'}){
 const reset=mode==='reset'
 const [token,setToken]=useState('');const [ready,setReady]=useState(!reset);const [error,setError]=useState('');const [done,setDone]=useState(false);const [busy,setBusy]=useState(false)
 const tokenRef=useRef('');const router=useRouter()
 useEffect(()=>{if(reset){const value=new URLSearchParams(window.location.hash.slice(1)).get('token')||'';if(value){tokenRef.current=value;window.history.replaceState(null,'',window.location.pathname+window.location.search)}setToken(tokenRef.current);setReady(true)}},[reset])
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return
  const data=new FormData(e.currentTarget);const password=String(data.get('password')||'')
  setError('')
  if(reset&&password!==data.get('confirm')){setError('Passwords do not match.');return}
  setBusy(true)
  try{
   const r=await fetch('/api/auth/'+(reset?'reset-password':'forgot-password'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(reset?{token,password}:{email:data.get('email')})})
   const out=await r.json();if(!r.ok)throw Error(out.error||'Unable to continue')
   setDone(true);if(reset){tokenRef.current='';setToken('');router.refresh()}
  }catch(e:unknown){setError(e instanceof Error?e.message:'Please try again.')}finally{setBusy(false)}
 }
 return <div className="auth-wrap"><div className="eyebrow">DZONE ACCOUNT SECURITY</div><h1>{reset?'Reset your password':'Forgot your password?'}</h1><p className="muted">{reset?'Choose a new password for your account.':'Enter your account email to receive a secure reset link.'}</p><div className="form-card">
 {done?<div role="status" style={{textAlign:'center'}}><CheckCircle2 size={44} style={{color:'var(--green)',margin:'0 auto 14px'}}/><h3>{reset?'Password updated':'Check your inbox'}</h3><p className="muted">{reset?'Sign in using your new password. Your previous sessions are no longer valid.':'If an active account exists, a link will be sent to your email. Check your spam folder too. The link expires in 15 minutes.'}</p><Link href="/login" className="btn" style={{width:'100%'}}>Back to sign in</Link></div>:!ready?<p>Loading secure reset…</p>:reset&&!/^[a-f0-9]{64}$/.test(token)?<><div className="alert error">This reset link is missing or invalid. Request a new link.</div><Link href="/forgot-password" className="btn" style={{marginTop:15}}>Request new link</Link></>:<form onSubmit={submit}>
 {reset?<><div className="field"><label htmlFor="new-password">New password</label><input id="new-password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={72} required/></div><div className="field"><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" name="confirm" type="password" autoComplete="new-password" minLength={10} maxLength={72} required/></div><p className="tiny muted">Use at least 10 characters and a unique password.</p></>:<div className="field"><label htmlFor="recovery-email">Email address</label><input id="recovery-email" name="email" type="email" autoComplete="email" required maxLength={150}/></div>}
 {error&&<div role="alert" className="alert error" style={{marginBottom:14}}>{error}</div>}<button disabled={busy} className="btn" style={{width:'100%'}}>{reset?<KeyRound size={16}/>:<Mail size={16}/>} {busy?'Please wait...':reset?'Update password':'Send reset link'}</button>
 <div style={{textAlign:'center',marginTop:18}}><Link href={reset?'/forgot-password':'/login'} className="mutedlink">{reset?'Request another link':'Back to sign in'}</Link></div></form>}
 </div></div>
}
