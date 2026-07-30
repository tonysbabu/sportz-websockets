import {WebSocket, WebSocketServer} from 'ws';
import {wsArcjet} from '../arcjet.js';


function sendJson(socket, payload) {
    if(socket.readyState !== WebSocket.OPEN) {
        return;
    }
    socket.send(JSON.stringify(payload));
}

function broadcastJson(wss, payload) {
    for(const client of wss.clients) {
        if(client.readyState !== WebSocket.OPEN) {
            continue;
        }
        client.send(JSON.stringify(payload));
    }
}

export function attachWebSocketServer(server) {
    const wss = new WebSocketServer({noServer: true, maxPayload: 1024 * 1024});

    server.on('upgrade', async (request, socket, head) => {
        const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
        if (url.pathname !== '/ws') {
            return;
        }

        if (wsArcjet) {
            try {
                const decision = await wsArcjet.protect(request);
                if (decision.isDenied()) {
                    const status = decision.reason.isRateLimit() ? 429 : 403;
                    const message = decision.reason.isRateLimit() ? "Rate Limit Exceeded" : "Access Denied";
                    socket.write(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\n\r\n`);
                    socket.destroy();
                    return;
                }
            } catch (e) {
                console.error('WS upgrade error', e);
                socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
                socket.destroy();
                return;
            }
        }

        wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request);
        });
    });

    wss.on('connection', (socket) => {
        sendJson(socket, {type: "Welcome"});
        socket.on('error', console.error);
    });

    function broadcastMatchCreated(match) {
        broadcastJson(wss, {type: "match created", data: match});
    }

    return {broadcastMatchCreated};
}