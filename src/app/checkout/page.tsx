import {redirect} from 'next/navigation'
import {currentUser} from '@/lib/auth'
import CheckoutForm from '@/components/CheckoutForm'
export const dynamic='force-dynamic'
export const metadata={title:'Secure checkout'}
export default async function CheckoutPage(){
 const user=await currentUser()
 if(!user)redirect('/login?next=checkout')
 return <CheckoutForm customer={{name:user.full_name,email:user.email,phone:user.phone}}/>
}
