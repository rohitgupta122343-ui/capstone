
import express from "express";
import morgan from "morgan";
import sandboxRouter from "./routes/sandbox.routes.js";
import cookieParser from "cookie-parser";

const app = express();

app.use(express.json())
app.use(express.urlencoded({extended:true}))
app.use(morgan("dev"));
app.use(cookieParser())

app.get("/api/sandbox/health", (req, res) => {
  res.json({ message: "Sandbox API is healthy!..." });
});

app.use('/api/sandbox',sandboxRouter)


export default app; 