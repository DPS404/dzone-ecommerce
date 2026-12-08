import RecoveryForm from '@/components/RecoveryForm'
export const metadata={title:'Forgot password',robots:{index:false,follow:false}}
export default function Page(){return <main className="container"><RecoveryForm mode="request"/></main>}
