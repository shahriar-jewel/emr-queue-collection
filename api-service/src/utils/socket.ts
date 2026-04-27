import { Server } from "socket.io";
import { createServer } from "http";
import { Application } from "../core/Application";
import { Express } from "express";
import fs from "fs";
import { Config } from "../core/Config";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export let io: Server;

export function initializeSocket(app: Application) {
    const expressApp = app.Express as Express;
    const server = createServer(expressApp);

    io = new Server(server, {
        cors: {
            origin: APP_CONFIG.frontendServiceBaseUrl,
            methods: ["GET", "POST"],
            credentials: true,
        }
    });

    io.on("connection", (socket) => {
        console.log(`Socket connected: ${socket.id}`);

        socket.on("disconnect", () => {
            console.log(`Socket disconnected: ${socket.id}`);
        });
    });

    return { io, server };
}
