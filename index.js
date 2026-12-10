import express from 'express'

const app = express()

const PORT = process.env.PORT ?? 8080

app.use(()=>{
    console.log(`Server is running on ${PORT}`)
},PORT)

