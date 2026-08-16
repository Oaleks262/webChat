const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});
const path = require('path');

// Environment variables
const PORT = process.env.PORT || 1245;
const HOST = process.env.HOST || '0.0.0.0';

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Store active rooms and users
// rooms: Map<roomId, Set<userId>>
const rooms = new Map();
// users: Map<socketId, { roomId, userId } >
const users = new Map();

io.on('connection', (socket) => {
  console.log(`[Socket] User connected: ${socket.id}`);

  // Join room
  socket.on('join-room', (roomId, userId) => {
    if (!roomId || !userId) return;

    console.log(`[Room] User ${userId} joining room ${roomId} (Socket: ${socket.id})`);

    // Join both room channel and personal user channel for direct signaling
    socket.join(roomId);
    socket.join(userId);

    users.set(socket.id, { roomId, userId });

    // Initialize room if it doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }

    const room = rooms.get(roomId);

    // Send list of existing users to the new user BEFORE adding the new user
    const existingUsers = Array.from(room);
    socket.emit('existing-users', {
      users: existingUsers,
      totalUsers: room.size + 1
    });

    // Add user to room
    room.add(userId);

    // Notify others in the room about the new user
    socket.to(roomId).emit('user-connected', {
      userId,
      totalUsers: room.size
    });

    console.log(`[Room] ${roomId} now has ${room.size} user(s)`);
  });

  // WebRTC signaling - offer
  socket.on('offer', (data) => {
    if (!data || !data.to || !data.offer) return;
    console.log(`[Signaling] Offer from ${data.from} to ${data.to}`);
    socket.to(data.to).emit('offer', {
      from: data.from,
      offer: data.offer
    });
  });

  // WebRTC signaling - answer
  socket.on('answer', (data) => {
    if (!data || !data.to || !data.answer) return;
    console.log(`[Signaling] Answer from ${data.from} to ${data.to}`);
    socket.to(data.to).emit('answer', {
      from: data.from,
      answer: data.answer
    });
  });

  // WebRTC signaling - ICE candidate
  socket.on('ice-candidate', (data) => {
    if (!data || !data.to || !data.candidate) return;
    console.log(`[Signaling] ICE candidate from ${data.from} to ${data.to}`);
    socket.to(data.to).emit('ice-candidate', {
      from: data.from,
      candidate: data.candidate
    });
  });

  // Chat message event
  socket.on('chat-message', (data) => {
    const userData = users.get(socket.id);
    if (!userData || !data || !data.message) return;

    const { roomId, userId } = userData;
    const sanitizedMessage = String(data.message).trim().slice(0, 1000);
    if (!sanitizedMessage) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Broadcast to everyone else in the room
    socket.to(roomId).emit('chat-message', {
      from: userId,
      message: sanitizedMessage,
      time: time
    });
  });

  // User state toggle (microphone / video status update)
  socket.on('user-state-change', (state) => {
    const userData = users.get(socket.id);
    if (!userData) return;
    socket.to(userData.roomId).emit('user-state-change', {
      userId: userData.userId,
      ...state
    });
  });

  // Helper for cleanup on disconnect or leave
  const handleUserLeave = () => {
    const userData = users.get(socket.id);
    if (userData) {
      const { roomId, userId } = userData;
      socket.leave(roomId);
      socket.leave(userId);

      const room = rooms.get(roomId);
      if (room) {
        room.delete(userId);
        socket.to(roomId).emit('user-disconnected', {
          userId,
          totalUsers: room.size
        });

        if (room.size === 0) {
          rooms.delete(roomId);
          console.log(`[Room] ${roomId} deleted (empty)`);
        } else {
          console.log(`[Room] ${roomId} now has ${room.size} user(s)`);
        }
      }

      users.delete(socket.id);
    }
  };

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`[Socket] User disconnected: ${socket.id}`);
    handleUserLeave();
  });

  // Handle explicit leave room
  socket.on('leave-room', () => {
    handleUserLeave();
  });
});

// Start server
http.listen(PORT, HOST, () => {
  console.log(`🚀 Server running on http://${HOST}:${PORT}`);
  console.log(`⚙️  Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  http.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  http.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});
