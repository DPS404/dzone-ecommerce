import AuthForm from '@/components/AuthForm'
export const metadata={title:'Sign in'}
export default async function Page({searchParams}:{searchParams:Promise<{next?:string}>}){const {next}=await searchParams;return <main className="container"><AuthForm mode="login" nextCheckout={next==='checkout'}/></main>}
