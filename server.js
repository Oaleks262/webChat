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
const rooms = new Map();
const users = new Map();

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join room
  socket.on('join-room', (roomId, userId) => {
    console.log(`User ${userId} joining room ${roomId}`);

    socket.join(roomId);
    users.set(socket.id, { roomId, userId });

    // Initialize room if doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }

    const room = rooms.get(roomId);

    // Notify others in the room about new user
    socket.to(roomId).emit('user-connected', userId);

    // Send list of existing users to the new user
    const existingUsers = Array.from(room);
    socket.emit('existing-users', existingUsers);

    // Add user to room
    room.add(userId);

    console.log(`Room ${roomId} now has ${room.size} users`);
  });

  // WebRTC signaling - offer
  socket.on('offer', (data) => {
    console.log(`Offer from ${data.from} to ${data.to}`);
    socket.to(data.to).emit('offer', {
      from: data.from,
      offer: data.offer
    });
  });

  // WebRTC signaling - answer
  socket.on('answer', (data) => {
    console.log(`Answer from ${data.from} to ${data.to}`);
    socket.to(data.to).emit('answer', {
      from: data.from,
      answer: data.answer
    });
  });

  // WebRTC signaling - ICE candidate
  socket.on('ice-candidate', (data) => {
    console.log(`ICE candidate from ${data.from} to ${data.to}`);
    socket.to(data.to).emit('ice-candidate', {
      from: data.from,
      candidate: data.candidate
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);

    const userData = users.get(socket.id);
    if (userData) {
      const { roomId, userId } = userData;

      // Remove user from room
      const room = rooms.get(roomId);
      if (room) {
        room.delete(userId);

        // Notify others in the room
        socket.to(roomId).emit('user-disconnected', userId);

        // Clean up empty rooms
        if (room.size === 0) {
          rooms.delete(roomId);
          console.log(`Room ${roomId} deleted (empty)`);
        } else {
          console.log(`Room ${roomId} now has ${room.size} users`);
        }
      }

      users.delete(socket.id);
    }
  });

  // Handle explicit leave room
  socket.on('leave-room', () => {
    const userData = users.get(socket.id);
    if (userData) {
      const { roomId, userId } = userData;

      socket.leave(roomId);

      const room = rooms.get(roomId);
      if (room) {
        room.delete(userId);
        socket.to(roomId).emit('user-disconnected', userId);

        if (room.size === 0) {
          rooms.delete(roomId);
        }
      }

      users.delete(socket.id);
    }
  });
});

// Start server
http.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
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
