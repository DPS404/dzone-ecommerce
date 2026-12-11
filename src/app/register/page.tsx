import AuthForm from '@/components/AuthForm'
export const metadata={title:'Create account'}
export default async function Page({searchParams}:{searchParams:Promise<{next?:string}>}){const {next}=await searchParams;return <main className="container"><AuthForm mode="register" nextCheckout={next==='checkout'}/></main>}
