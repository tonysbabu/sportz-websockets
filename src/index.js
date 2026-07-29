import express from 'express';
import http from 'http';
import matchesRouter from "./routes/matches.js";
import {attachWebSocketServer} from "./ws/server.js";
import {securityMiddleware} from "./arcjet.js";

const PORT = process.env.PORT || 8000;

const HOST = process.env.HOST || '0.0.0.0';

const app = express();

const server = http.createServer(app);

app.use(express.json());

app.use(securityMiddleware());
app.use('/matches', matchesRouter);

const {broadcastMatchCreated} = attachWebSocketServer(server);

app.locals.broadcastMatchCreated = broadcastMatchCreated;

server.listen(PORT, HOST, () => {
    const displayHost = HOST === '0.0.0.0' ? 'localhost' : HOST;
    const httpURL = `http://${displayHost}:${PORT}`;
    const wsURL = `ws://${displayHost}:${PORT}/ws`;
    console.log(`Server listening on ${httpURL}`);
    console.log(`Websocket server listening on ${wsURL}`);
});
