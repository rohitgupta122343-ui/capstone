
import 'dotenv/config'
import express from 'express'
import morgan from 'morgan'
import jwt from 'jsonwebtoken'
import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import cookies from 'cookie-parser'
import authRouter from './routes/auth.routes.js'
import cors from 'cors'

const app = express()

app.use(morgan("dev"))
app.use(cookies())
app.use(cors({
    origin:'https://www.codespace-studio.bbroot.com',
    credentials:true
}))
app.use(passport.initialize())

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: 'https://www.codespace-studio.bbroot.com/api/auth/google/callback'
},(accessToken,refreshToken,profile,done)=>{

    return done(null,profile)
}

))

app.set('trust proxy',1)

app.get('/_status/healthz',(req,res)=>{

    res.status(200).json({
        status:'ok'
    })
})

app.get('/_status/readyz',(req,res)=>{

    res.status(200).json({
        status:'ready'
    })
})


app.use('/api/auth',authRouter)


export default app