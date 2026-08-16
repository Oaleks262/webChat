const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  pingTimeout: 10000,
  pingInterval: 5000
});
const path = require('path');

const PORT = process.env.PORT || 1245;
const HOST = process.env.HOST || '0.0.0.0';

// Serve static assets
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==================== DISCORD DATA MODEL ====================
// Servers (Guilds) structure
const servers = new Map();
// Users Map: socketId -> { userId, username, avatarColor, currentServerId, currentVoiceChannelId, isMuted, isDeafened, isSpeaking }
const users = new Map();
// Channel Messages: Map<channelId, Array<{ id, userId, username, avatarColor, content, time }>>
const channelMessages = new Map();

// Helper to create default initial server
function initDefaultServers() {
  const mainServer = {
    id: 'server_main',
    name: '🎮 Головний Сервер',
    icon: '🎮',
    ownerId: 'system',
    textChannels: [
      { id: 'chan_general', name: '💬-загальний', topic: 'Головний текстовий чат спільноти' },
      { id: 'chan_gaming', name: '🎮-ігри-та-стріми', topic: 'Обговорення ігор, стрімів та скріншотів' },
      { id: 'chan_memes', name: '🤣-меми-та-гумор', topic: 'Ділимося смішними мемами та відео' }
    ],
    voiceChannels: [
      { id: 'voice_general', name: '🔊 Загальний Голос', bitrate: 64000 },
      { id: 'voice_gaming', name: '🎮 Стрім / Ігрова Кімната', bitrate: 96000 },
      { id: 'voice_chill', name: '☕ Чілаут / Музика', bitrate: 64000 }
    ]
  };

  servers.set(mainServer.id, mainServer);

  // Pre-seed a welcome message
  channelMessages.set('chan_general', [
    {
      id: 'msg_welcome',
      userId: 'system',
      username: 'Discord Bot 🤖',
      avatarColor: '#5865f2',
      content: 'Ласкаво просимо до вашого нового надшвидкого Discord! Тут є текстові канали, голосові кімнати з нульовою затримкою та демонстрація екрана 🚀',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
}

initDefaultServers();

// Get list of users inside a specific voice channel
function getVoiceChannelUsers(voiceChannelId) {
  const list = [];
  for (const [socketId, user] of users.entries()) {
    if (user.currentVoiceChannelId === voiceChannelId) {
      list.push({
        socketId,
        userId: user.userId,
        username: user.username,
        avatarColor: user.avatarColor,
        isMuted: user.isMuted,
        isDeafened: user.isDeafened,
        isSpeaking: user.isSpeaking
      });
    }
  }
  return list;
}

// Broadcast updated voice presence for all channels to all users
function broadcastVoicePresence() {
  const presenceMap = {};
  for (const server of servers.values()) {
    for (const vc of server.voiceChannels) {
      presenceMap[vc.id] = getVoiceChannelUsers(vc.id);
    }
  }
  io.emit('voice-presence-update', presenceMap);
}

// Broadcast online member list
function broadcastOnlineMembers() {
  const members = Array.from(users.values()).map(u => ({
    userId: u.userId,
    username: u.username,
    avatarColor: u.avatarColor,
    currentVoiceChannelId: u.currentVoiceChannelId,
    status: 'online'
  }));
  io.emit('online-members-update', members);
}

// ==================== SOCKET.IO LOGIC ====================
io.on('connection', (socket) => {
  console.log(`[Socket] User connected: ${socket.id}`);

  // 1. User Initialization / Login
  socket.on('user-init', ({ userId, username, avatarColor }) => {
    const userObj = {
      userId: userId || `user_${Math.random().toString(36).substr(2, 6)}`,
      username: username || 'Користувач',
      avatarColor: avatarColor || '#5865f2',
      currentServerId: 'server_main',
      currentVoiceChannelId: null,
      isMuted: false,
      isDeafened: false,
      isSpeaking: false
    };

    users.set(socket.id, userObj);
    socket.join(userObj.userId); // Join personal room for direct signaling

    // Send full server state & servers list
    socket.emit('init-state', {
      user: userObj,
      servers: Array.from(servers.values())
    });

    broadcastVoicePresence();
    broadcastOnlineMembers();
  });

  // 2. Fetch Channel Message History
  socket.on('get-channel-history', (channelId) => {
    const history = channelMessages.get(channelId) || [];
    socket.emit('channel-history', { channelId, messages: history });
  });

  // 3. Send Text Message in Channel
  socket.on('send-message', ({ channelId, content }) => {
    const user = users.get(socket.id);
    if (!user || !content || !channelId) return;

    const trimmed = String(content).trim().slice(0, 2000);
    if (!trimmed) return;

    const msgObj = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      userId: user.userId,
      username: user.username,
      avatarColor: user.avatarColor,
      content: trimmed,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    if (!channelMessages.has(channelId)) {
      channelMessages.set(channelId, []);
    }
    const history = channelMessages.get(channelId);
    history.push(msgObj);
    if (history.length > 200) history.shift(); // Keep latest 200 messages

    io.emit('new-message', { channelId, message: msgObj });
  });

  // 4. Create New Server
  socket.on('create-server', ({ name, icon }) => {
    const user = users.get(socket.id);
    if (!user || !name) return;

    const newServerId = 'server_' + Date.now();
    const serverObj = {
      id: newServerId,
      name: name.trim().slice(0, 30),
      icon: icon || name.trim().charAt(0).toUpperCase(),
      ownerId: user.userId,
      textChannels: [
        { id: `chan_${Date.now()}_1`, name: '💬-загальний', topic: 'Основний чат нового сервера' }
      ],
      voiceChannels: [
        { id: `voice_${Date.now()}_1`, name: '🔊 Загальний Голос', bitrate: 64000 }
      ]
    };

    servers.set(newServerId, serverObj);
    io.emit('server-created', serverObj);
  });

  // 5. Create Channel in Server
  socket.on('create-channel', ({ serverId, name, type, topic }) => {
    const server = servers.get(serverId);
    if (!server || !name) return;

    const cleanName = name.trim().toLowerCase().replace(/\s+/g, '-');
    const channelId = `${type === 'voice' ? 'voice' : 'chan'}_${Date.now()}`;

    if (type === 'voice') {
      server.voiceChannels.push({ id: channelId, name: `🔊 ${cleanName}`, bitrate: 64000 });
    } else {
      server.textChannels.push({ id: channelId, name: `💬-${cleanName}`, topic: topic || '' });
    }

    io.emit('channel-created', { serverId, server });
  });

  // ==================== WEBRTC VOICE CHANNELS ====================
  // 6. Join Voice Channel
  socket.on('join-voice-channel', ({ voiceChannelId }) => {
    const user = users.get(socket.id);
    if (!user || !voiceChannelId) return;

    // Leave previous voice channel if any
    if (user.currentVoiceChannelId) {
      socket.leave(user.currentVoiceChannelId);
      socket.to(user.currentVoiceChannelId).emit('voice-user-left', {
        userId: user.userId,
        voiceChannelId: user.currentVoiceChannelId
      });
    }

    user.currentVoiceChannelId = voiceChannelId;
    socket.join(voiceChannelId);

    // Get all existing participants in this voice channel (excluding self)
    const existingUsers = getVoiceChannelUsers(voiceChannelId).filter(u => u.userId !== user.userId);

    // Tell the joining user who is already in the channel
    socket.emit('voice-existing-users', {
      voiceChannelId,
      users: existingUsers
    });

    // Notify other users in the voice channel about the new peer
    socket.to(voiceChannelId).emit('voice-user-joined', {
      userId: user.userId,
      username: user.username,
      avatarColor: user.avatarColor,
      voiceChannelId
    });

    broadcastVoicePresence();
  });

  // 7. Leave Voice Channel
  socket.on('leave-voice-channel', () => {
    const user = users.get(socket.id);
    if (!user || !user.currentVoiceChannelId) return;

    const oldChannelId = user.currentVoiceChannelId;
    socket.leave(oldChannelId);
    user.currentVoiceChannelId = null;
    user.isSpeaking = false;

    socket.to(oldChannelId).emit('voice-user-left', {
      userId: user.userId,
      voiceChannelId: oldChannelId
    });

    broadcastVoicePresence();
  });

  // 8. WebRTC Signaling in Voice Channels
  socket.on('voice-offer', ({ to, offer }) => {
    const user = users.get(socket.id);
    if (!user || !to) return;
    socket.to(to).emit('voice-offer', {
      from: user.userId,
      offer
    });
  });

  socket.on('voice-answer', ({ to, answer }) => {
    const user = users.get(socket.id);
    if (!user || !to) return;
    socket.to(to).emit('voice-answer', {
      from: user.userId,
      answer
    });
  });

  socket.on('voice-ice-candidate', ({ to, candidate }) => {
    const user = users.get(socket.id);
    if (!user || !to) return;
    socket.to(to).emit('voice-ice-candidate', {
      from: user.userId,
      candidate
    });
  });

  // 9. Voice Activity Detection (VAD) Speaking State
  socket.on('voice-speaking-state', ({ isSpeaking }) => {
    const user = users.get(socket.id);
    if (!user || !user.currentVoiceChannelId) return;

    user.isSpeaking = !!isSpeaking;
    socket.to(user.currentVoiceChannelId).emit('user-speaking', {
      userId: user.userId,
      isSpeaking: user.isSpeaking
    });
  });

  // 10. Mute / Deafen state toggle
  socket.on('update-audio-state', ({ isMuted, isDeafened }) => {
    const user = users.get(socket.id);
    if (!user) return;

    if (isMuted !== undefined) user.isMuted = isMuted;
    if (isDeafened !== undefined) user.isDeafened = isDeafened;

    if (user.currentVoiceChannelId) {
      socket.to(user.currentVoiceChannelId).emit('user-audio-state-changed', {
        userId: user.userId,
        isMuted: user.isMuted,
        isDeafened: user.isDeafened
      });
      broadcastVoicePresence();
    }
  });

  // 11. Profile Update (Username / Avatar Color)
  socket.on('update-profile', ({ username, avatarColor }) => {
    const user = users.get(socket.id);
    if (!user) return;

    if (username) user.username = username.trim().slice(0, 25);
    if (avatarColor) user.avatarColor = avatarColor;

    socket.emit('profile-updated', user);
    broadcastVoicePresence();
    broadcastOnlineMembers();
  });

  // 12. Handle Disconnection
  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      if (user.currentVoiceChannelId) {
        socket.to(user.currentVoiceChannelId).emit('voice-user-left', {
          userId: user.userId,
          voiceChannelId: user.currentVoiceChannelId
        });
      }
      users.delete(socket.id);
      broadcastVoicePresence();
      broadcastOnlineMembers();
    }
    console.log(`[Socket] User disconnected: ${socket.id}`);
  });
});

// Start Server
http.listen(PORT, HOST, () => {
  console.log(`🚀 Discord Server running on http://${HOST}:${PORT}`);
  console.log(`⚙️  Environment: ${process.env.NODE_ENV || 'development'}`);
});
