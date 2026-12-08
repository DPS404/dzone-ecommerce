import RecoveryForm from '@/components/RecoveryForm'
export const metadata={title:'Reset password',robots:{index:false,follow:false},referrer:'no-referrer' as const}
export default function Page(){return <main className="container"><RecoveryForm mode="reset"/></main>}
