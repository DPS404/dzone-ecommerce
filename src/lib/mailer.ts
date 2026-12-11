import nodemailer from 'nodemailer'
export function mailConfigured(){return Boolean(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASS)}
export async function sendMail(to:string,subject:string,text:string){
 if(!mailConfigured())return false
 const port=Number(process.env.SMTP_PORT||587)
 const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000})
 await transport.sendMail({from:process.env.SMTP_FROM||process.env.SMTP_USER,to,subject,text})
 return true
}
