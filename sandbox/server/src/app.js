
import express from "express";
import morgan from "morgan";
import { createPod } from "./kubernetes/pods.js";
import { createService } from "./kubernetes/service.js";
import {v7 as uuid} from 'uuid'
import { createSandboxKey } from "./config/redis.js";

const app = express();

app.use(morgan("dev"));

app.get("/api/sandbox/health", (req, res) => {
  res.json({ message: "Sandbox API is healthy!..." });
});

app.post('/api/sandbox/start',async(req,res)=>{

  const sandboxId = uuid()

  await Promise.all([
    createPod(sandboxId),
    createService(sandboxId),
    createSandboxKey(sandboxId)
  ])

  return res.status(201).json({
    message :'Sandbox created successfully',
    sandboxId,
    previewUrl: `http://${sandboxId}.preview.localhost`
  })

})

export default app; 