
import express from 'express'
import morgan from 'morgan'
import { sendEmail } from './email.js'
import channel from './mq.js'

const app = express()

app.use(morgan("dev"))

app.get('/',(req,res)=>{

    res.status(200).json({status:'ok'})
})

app.get('/_status/healthz',(req,res)=>{
    res.status(200).json({ status: "ok" })
})

app.get('/_status/readyz',(req,res)=>{
    res.status(200).json({ status: 'ready' })
})

channel.consume('auth_notification_queue',async (msg)=>{

    if(msg !== null){
        const messageContent = msg.content.toString()
        console.log('received msg ',messageContent)
    try {
        
        const { useId,email } = JSON.parse(messageContent)

        const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST';
        
       const subject = 'Thank You for Logging In - Codespace Studio';
const text = `Thank you for logging in to Codespace Studio! You signed in at ${timestamp}. Happy coding! If this was not you, please secure your account immediately.`;
const html = `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
    <h2 style="color: #111827;">Welcome back to Codespace Studio 👋</h2>
    <p>Thank you for logging in! You signed in at <strong>${timestamp}</strong>.</p>
    <p>Happy coding! 🚀</p>
    <p>
      <a href="https://www.codespace-studio.bbroot.com" style="display: inline-block; padding: 10px 18px; background: #2563eb; color: #ffffff; text-decoration: none; border-radius: 6px;">
        Open Codespace Studio
      </a>
    </p>
    <hr style="border: none; border-top: 1px solid #e5e7eb;">
    <p style="font-size: 12px; color: #6b7280;">If this was not you, please secure your account immediately.</p>
  </div>
`;

            await sendEmail(email, subject, text, html);
        channel.ack(msg)

    } catch (error) {
        console.log('error processing message ',error)
    }
}else{
    console.log('received null message')
}

})

export default app