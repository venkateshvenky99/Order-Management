import dotenv from "dotenv";
import express, { Request, Response } from "express";
import cors from "cors";
import connectDB from "./config/db";
import http from "http";
import { Server } from "socket.io";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

connectDB();

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// attach io to express instance
app.set("io", io);

io.on("connection", (socket) => {
  console.log("Socket connected:", `${socket.id}`);

  socket.on("joinOrg", ({ orgid }: { orgid: string }) => {
    if (!orgid) return;
    const room = `org_${orgid}`;
    socket.join(room);
    console.log(`Socket ${socket.id} joined room ${room}`);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

// import routes
import apiRoutes from "./routes/index";
app.use("/api", apiRoutes);

app.get("/", (req: Request, res: Response) => {
  res.send("Backend running with socket.io");
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server running on ${PORT}`));
