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
    const wss = new WebSocketServer({server, path: '/ws', maxPayload: 1024 * 1024});
    wss.on('connection', async (socket) => {
        if(!wsArcjet) {
            return;
        }
        try {
            const decision = await wsArcjet.protect(socket);
            if(decision.isDenied()) {
                const code = decision.reason.isRateLimit()?1013:1008;
                const reason = decision.reason.isRateLimit()?"Rate Limit Exceeded":"Access Denied";
                socket.close(code, reason);
                return;
            }
        } catch(e) {
            console.error('WS connection error', e);
            socket.close(1011, "Access denied");
            return;
        }
        sendJson(socket, {type: "Welcome"});
        socket.on('error', console.error);
    });

    function broadcastMatchCreated(match) {
        broadcastJson(wss, {type: "match created", data: match});
    }

    return {broadcastMatchCreated};
}