
import express from 'express'
import morgan from 'morgan'
import fs from 'fs'
import path from 'path'
import { Server } from 'socket.io'
import http from 'http'
import pty from 'node-pty'
import os from 'os'

const WORKING_DIR = '/workspace'

const app = express()
const httpServer = http.createServer(app) 

app.use(express.json())
app.use(express.urlencoded({extended:true}))

app.use(morgan("dev"))

const shell = process.env.SHELL || 'bash';
const ptyProcess = pty.spawn(shell, [], {
  name: 'xterm-color',
  cols: 80,
  rows: 30,
  cwd: "/workspace",
  env: process.env,
});

ptyProcess.onData((data) => {
    io.emit('terminal-output',data)
});

ptyProcess.onExit(({ exitCode, signal }) => {
  console.log(`exited (${exitCode}, ${signal})`);
});

const io = new Server(httpServer,{
    cors:{
        origin:"*",
        methods:["GET","POST","PATCH"]
    }
})

app.get('/',(req,res)=>{

    res.status(200).json({
        message : 'hello from agent'
    })

})


io.on("connection",(socket)=>{

    console.log("Client connected"+socket.id)


    socket.on('terminal-input',(data)=>{
            console.log('Received:', data);

        ptyProcess.write(data)
    })

    socket.on("disconnect",()=>{
        console.log("client disconnected" +socket.id)
    })

})

app.get('/list-files',async (req,res)=>{

    const listFiles = async (dir, baseDir) => {
        const entries = await fs.promises.readdir(dir, { withFileTypes: true });
        const files = [];

        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            const relativePath = path.relative(baseDir, fullPath);

            // Exclude certain directories
            if (entry.isDirectory() && [ 'node_modules', '.git', 'dist' ].includes(entry.name)) {
                continue;
            }

            if (entry.isDirectory()) {
                files.push(...await listFiles(fullPath, baseDir));
            } else {
                files.push(relativePath);
            }
        }

        return files;
    }

    try {
        const files = await listFiles(WORKING_DIR, WORKING_DIR);
        res.status(200).json({
            message: 'Files listed successfully',
            files,
        });
    } catch (err) {
        res.status(500).json({
            message: `Error listing files: ${err.message}`,
            status: 'error',
        });
    }


})

app.get('/read-files',async(req,res)=>{

    const files = req.query.files

    if(!files){
        return res.status(400).json({
            message: 'File not found',
            status:'error'
        })
    }

    const fileList = files.split(',')

  const results =  await Promise.all(fileList.map( async (file) =>{

        const filePath = path.join(WORKING_DIR,file)

        try {
            const content = await fs.promises.readFile(filePath,'utf-8')
            return {
                [filePath.replace(WORKING_DIR,'')] : content,
            }
        } catch (error) {
              return {
                [filePath.replace(WORKING_DIR,'')] : `Error reading file ${error.message}`,
            }
        }

    }))

    res.status(200).json({
        message : 'File contents',
        files: results
    })

})


app.patch('/update-file',async(req,res)=>{

    const updates = req.body.updates

    if(!updates || !Array.isArray(updates)){
        return res.status(400).json({
            message : 'Invaild requested body.',
            status:'error'
        })
    }

    const results = await Promise.all(updates.map( async(update) =>{

        const { file,content } = update

        const filePath = path.join(WORKING_DIR,file)

        try {
            await fs.promises.writeFile(filePath,content,'utf-8')
            return{
                [filePath] : 'file updated successfully'
            }
        } catch (err) {
            return{
                [filePath] : `Error Updating file  ${err.message}`
            }
        }
    }))

    res.status(200).json({
        message : 'File update results',
        results
    })



})

app.post('/create-files',async (req,res)=>{
    
    const files = req.body.files

    if(!files || !Array.isArray(files) ){

        return res.status(400).json({
            message : 'Invalid request body files',
            status:'error'
        })
    }

    const results = await Promise.all(files.map( async(fileObj) =>{

        const {file,content} = fileObj
        const filePath = path.join(WORKING_DIR,file)

        try {
            await fs.promises.mkdir(path.dirname(filePath),{recursive:true})
            await fs.promises.writeFile(filePath,content,'utf-8')
            return{
                [filePath] : 'File created successfully',
            }
        } catch (err) {
            return{
                [filePath] : `Error creating file ${err.message}`,
            }
        }
    }))

    res.status(200).json({
    message: 'Files created successfully.....',
    results
})

})
const PROTECTED = ['package.json', 'package-lock.json', 'index.html', 'vite.config.js', 'dockerfile', 'src/main.jsx']

app.delete('/delete-file', async (req, res) => {
    const { files } = req.body || {}

    if (!Array.isArray(files)) {
        return res.status(400).json({ message: 'files array required', status: 'error' })
    }

    const results = await Promise.all(files.map(async (file) => {
        const filePath = path.join(WORKING_DIR, String(file))
        const relativePath = path.relative(WORKING_DIR, filePath)

        if (!filePath.startsWith(WORKING_DIR + path.sep) || PROTECTED.includes(relativePath)) {
            return { [file]: 'not allowed' }
        }

        try {
            await fs.promises.unlink(filePath)
            return { [file]: 'File deleted successfully' }
        } catch (err) {
            return { [file]: `Error deleting file ${err.message}` }
        }
    }))

    res.status(200).json({ message: 'File delete results', results })
})
app.delete('/delete-file', express.json(), async (req, res) => {
    const { files } = req.body || {}
    if (!Array.isArray(files)) return res.status(400).json({ message: 'files array required' })

    const results = await Promise.all(files.map(async (file) => {
        const full = path.resolve(ROOT, file)
        const relative = path.relative(ROOT, full)

        if (!full.startsWith(ROOT + path.sep) || PROTECTED.includes(relative)) {
            return { file, status: 'not allowed' }
        }
        try {
            await fs.unlink(full)
            return { file, status: 'deleted' }
        } catch (error) {
            return { file, status: error.message }
        }
    }))

    res.json({ results })
})

export default httpServer