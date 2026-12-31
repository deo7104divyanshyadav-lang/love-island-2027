import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 3001;

// Serve static build if available
const distDir = path.join(__dirname, '..', 'dist');
app.use(express.static(distDir));
app.use('/photos', express.static(path.join(__dirname, '..', 'public', 'photos')));
app.use('/video', express.static(path.join(__dirname, '..', 'public', 'video')));
app.use('/audio', express.static(path.join(__dirname, '..', 'public', 'audio')));

// In-memory rooms: roomCode -> { maxPlayers, players: Map<socketId, player> }
const rooms = new Map();

const PLAYER_COLORS = ['#ff6fb5', '#7c9cff', '#ffd166'];

function cleanCode(raw) {
  return String(raw || 'LOVE27')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10) || 'LOVE27';
}

function getRoomState(room) {
  return {
    maxPlayers: room.maxPlayers,
    players: Array.from(room.players.values()),
  };
}

function spawnOffset(index) {
  if (index === 0) return [-0.75, 0, 16.5];
  if (index === 1) return [0.75, 0, 16.5];
  return [0, 0, 18.0];
}

io.on('connection', (socket) => {
  let currentRoom = null;

  socket.on('room:join', (payload = {}, ack) => {
    const code = cleanCode(payload.roomCode);
    const maxPlayers = payload.maxPlayers === 3 ? 3 : 2;
    const name = String(payload.name || 'Love').trim().slice(0, 18) || 'Love';
    const gender = payload.gender === 'female' ? 'female' : 'male';

    if (!rooms.has(code)) {
      rooms.set(code, {
        maxPlayers,
        players: new Map(),
      });
    }

    const room = rooms.get(code);

    if (room.players.size >= room.maxPlayers && !room.players.has(socket.id)) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: `Room ${code} is full (${room.maxPlayers}/${room.maxPlayers}).` });
      }
      return;
    }

    if (currentRoom && currentRoom !== code) {
      socket.leave(currentRoom);
      const oldRoom = rooms.get(currentRoom);
      if (oldRoom) {
        oldRoom.players.delete(socket.id);
        io.to(currentRoom).emit('room:state', getRoomState(oldRoom));
        if (oldRoom.players.size === 0) rooms.delete(currentRoom);
      }
    }

    currentRoom = code;
    socket.join(code);

    const idx = room.players.size;
    const player = {
      id: socket.id,
      name,
      gender,
      color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
      position: spawnOffset(idx),
      rotation: Math.PI, // facing inward toward the island (-Z)
      animation: 'idle',
      zone: 'pier',
      partnerId: null,
      joinedAt: Date.now(),
    };

    room.players.set(socket.id, player);

    io.to(code).emit('room:state', getRoomState(room));
    if (typeof ack === 'function') {
      ack({ ok: true, roomCode: code, player, state: getRoomState(room) });
    }
  });

  socket.on('player:update', (data = {}) => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;

    if (Array.isArray(data.position) && data.position.length === 3) {
      player.position = data.position.map((v) => Number(v) || 0);
    }
    if (typeof data.rotation === 'number') {
      player.rotation = data.rotation;
    }
    if (typeof data.animation === 'string') {
      player.animation = data.animation;
    }
    if (typeof data.zone === 'string') {
      player.zone = data.zone;
    }
    if (data.partnerId !== undefined) {
      player.partnerId = data.partnerId;
    }

    socket.to(currentRoom).emit('player:moved', {
      id: socket.id,
      position: player.position,
      rotation: player.rotation,
      animation: player.animation,
      zone: player.zone,
      partnerId: player.partnerId,
    });
  });

  socket.on('couple:action', (data = {}) => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    const { type, targetId } = data;
    if (!['kiss', 'hug', 'holdHands', 'release'].includes(type)) return;

    const actor = room.players.get(socket.id);
    const target = room.players.get(targetId);
    if (!actor || !target) return;

    if (type === 'release') {
      actor.animation = 'idle';
      actor.partnerId = null;
      target.animation = 'idle';
      target.partnerId = null;
    } else {
      actor.animation = type;
      actor.partnerId = targetId;
      target.animation = type;
      target.partnerId = socket.id;
    }

    socket.to(currentRoom).emit('couple:event', {
      type,
      actorId: socket.id,
      targetId,
      midpoint: [
        (actor.position[0] + target.position[0]) / 2,
        Math.max(actor.position[1], target.position[1]) + 1.4,
        (actor.position[2] + target.position[2]) / 2,
      ],
    });
  });

  socket.on('zone:firecrackers', (data = {}) => {
    if (!currentRoom) return;
    socket.to(currentRoom).emit('firecrackers:burst', {
      zoneId: data.zoneId || 'island',
      position: Array.isArray(data.position) ? data.position : [0, 0, -6],
      showSkyText: Boolean(data.showSkyText),
      skyText: typeof data.skyText === 'string' ? data.skyText : 'LOVE YOU BACCHA',
      triggeredBy: data.triggeredBy || '',
      ts: Date.now(),
    });
  });

  socket.on('fireworks:finale', () => {
    if (!currentRoom) return;
    socket.to(currentRoom).emit('fireworks:finale', { ts: Date.now() });
  });

  // Sync Swing Music (Spotify / YouTube link) across all players in the room!
  socket.on('music:set', (data = {}) => {
    if (!currentRoom) return;
    socket.to(currentRoom).emit('music:update', {
      url: String(data.url || '').slice(0, 300),
      by: String(data.by || 'Partner').slice(0, 24),
      ts: Date.now(),
    });
  });

  socket.on('disconnect', () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    room.players.delete(socket.id);
    io.to(currentRoom).emit('room:state', getRoomState(room));
    if (room.players.size === 0) rooms.delete(currentRoom);
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Love Island 2027 multiplayer server running on http://localhost:${PORT}`);
});
