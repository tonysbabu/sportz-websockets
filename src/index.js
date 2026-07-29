import express from 'express';
import http from 'http';
import matchesRouter from "./routes/matches.js";
import {attachWebSocketServer} from "./ws/server.js";

const PORT = process.env.PORT || 8000;

const HOST = process.env.HOST || '0.0.0.0';

const app = express();

const server = http.createServer(app);

app.use(express.json());

app.use('/matches', matchesRouter);

const {broadcastMatchCreated} = attachWebSocketServer(server);

app.locals = {broadcastMatchCreated}
server.listen(PORT, HOST, () => {
    const baseURL = HOST === '0.0.0.0' ? 'http://localhost' : HOST;
    console.log(`Server listening on ${baseURL}:${PORT}`)
    console.log(`Websocket server listening on port ${baseURL.replace('http', 'ws')}:${PORT}/ws`)
});
