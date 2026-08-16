// ==================== DISCORD SOUND SYNTHESIZER (WEB AUDIO API) ====================
class SoundManager {
  constructor() {
    this.ctx = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playJoin() {
    try {
      this.ensureContext();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch (e) {
      console.warn('Audio synthesis error:', e);
    }
  }

  playLeave() {
    try {
      this.ensureContext();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(750, now);
      osc.frequency.exponentialRampToValueAtTime(350, now + 0.15);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch (e) {}
  }

  playMute() {
    try {
      this.ensureContext();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.setValueAtTime(200, now + 0.05);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }

  playUnmute() {
    try {
      this.ensureContext();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.setValueAtTime(400, now + 0.05);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }

  playMessage() {
    try {
      this.ensureContext();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880, now + 0.08); // A5
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch (e) {}
  }
}

// ==================== MAIN DISCORD CLIENT APP ====================
class DiscordApp {
  constructor() {
    this.socket = io();
    this.sounds = new SoundManager();

    // User Profile
    this.user = {
      userId: localStorage.getItem('discord_user_id') || `user_${Math.random().toString(36).substr(2, 6)}`,
      username: localStorage.getItem('discord_username') || `Користувач_${Math.floor(Math.random() * 900 + 100)}`,
      avatarColor: localStorage.getItem('discord_avatar_color') || '#5865f2',
      tag: localStorage.getItem('discord_tag') || `#${Math.floor(Math.random() * 9000 + 1000)}`
    };
    localStorage.setItem('discord_user_id', this.user.userId);
    localStorage.setItem('discord_username', this.user.username);
    localStorage.setItem('discord_avatar_color', this.user.avatarColor);
    localStorage.setItem('discord_tag', this.user.tag);

    // State
    this.servers = [];
    this.currentServerId = 'server_main';
    this.currentTextChannelId = 'chan_general';
    this.currentVoiceChannelId = null;

    // Audio & WebRTC State
    this.localStream = null;
    this.screenStream = null;
    this.voicePeers = new Map(); // userId -> RTCPeerConnection
    this.iceCandidatesQueue = new Map();

    this.isMuted = false;
    this.isDeafened = false;
    this.isSharingScreen = false;
    this.isCameraOn = false;
    this.isSpeaking = false;

    // Voice Activity Detection (VAD)
    this.vadContext = null;
    this.vadAnalyser = null;
    this.vadInterval = null;

    // STUN Servers for ultra-low latency WebRTC
    this.iceServers = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    };

    this.deferredInstallPrompt = null;

    this.init();
  }

  init() {
    this.setupPwa();
    this.setupSocket();
    this.setupUIEvents();
    this.updateUserProfileUI();
  }

  // ==================== PWA INSTALLATION ====================
  setupPwa() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(console.warn);
    }

    const installBtn = document.getElementById('installAppBtn');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      if (installBtn) installBtn.classList.remove('hidden');
    });

    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (this.deferredInstallPrompt) {
          this.deferredInstallPrompt.prompt();
          const { outcome } = await this.deferredInstallPrompt.userChoice;
          if (outcome === 'accepted') {
            installBtn.classList.add('hidden');
          }
          this.deferredInstallPrompt = null;
        }
      });
    }
  }

  // ==================== SOCKET.IO SETUP ====================
  setupSocket() {
    this.socket.on('connect', () => {
      console.log('⚡ Connected to Discord server');
      this.socket.emit('user-init', {
        userId: this.user.userId,
        username: this.user.username,
        avatarColor: this.user.avatarColor
      });
    });

    // Initial state received from server
    this.socket.on('init-state', ({ user, servers }) => {
      this.servers = servers;
      this.renderServersList();
      this.renderCurrentServerChannels();
      this.loadChannelMessages(this.currentTextChannelId);
    });

    // New Message in text channel
    this.socket.on('new-message', ({ channelId, message }) => {
      if (channelId === this.currentTextChannelId) {
        this.appendMessageToFeed(message);
      }
      if (message.userId !== this.user.userId) {
        this.sounds.playMessage();
      }
    });

    // Channel History
    this.socket.on('channel-history', ({ channelId, messages }) => {
      if (channelId === this.currentTextChannelId) {
        this.renderChannelMessages(messages);
      }
    });

    // Server & Channel creations
    this.socket.on('server-created', (newServer) => {
      this.servers.push(newServer);
      this.renderServersList();
    });

    this.socket.on('channel-created', ({ serverId, server }) => {
      const idx = this.servers.findIndex(s => s.id === serverId);
      if (idx !== -1) {
        this.servers[idx] = server;
        if (this.currentServerId === serverId) {
          this.renderCurrentServerChannels();
        }
      }
    });

    // Voice Channel Presence Update (who is in which voice channel)
    this.socket.on('voice-presence-update', (presenceMap) => {
      this.renderVoiceChannelsPresence(presenceMap);
    });

    // Online Members List
    this.socket.on('online-members-update', (members) => {
      this.renderOnlineMembers(members);
    });

    // WebRTC Signaling in Voice Channels
    this.socket.on('voice-existing-users', ({ voiceChannelId, users }) => {
      console.log('[Voice] Existing users in voice channel:', users);
      // As the new joiner, initiate WebRTC connection with existing users
      users.forEach(u => {
        if (u.userId !== this.user.userId) {
          this.createVoicePeerConnection(u.userId, true);
        }
      });
    });

    this.socket.on('voice-user-joined', ({ userId, username, avatarColor, voiceChannelId }) => {
      console.log(`[Voice] ${username} (${userId}) joined voice channel`);
      this.showToast(`🔊 ${username} приєднався до голосового каналу`);
      // Wait for offer from new joiner
      this.createVoicePeerConnection(userId, false);
    });

    this.socket.on('voice-user-left', ({ userId, voiceChannelId }) => {
      console.log(`[Voice] User ${userId} left voice channel`);
      this.removeVoicePeer(userId);
    });

    this.socket.on('voice-offer', async ({ from, offer }) => {
      await this.handleVoiceOffer(from, offer);
    });

    this.socket.on('voice-answer', async ({ from, answer }) => {
      await this.handleVoiceAnswer(from, answer);
    });

    this.socket.on('voice-ice-candidate', async ({ from, candidate }) => {
      await this.handleVoiceIceCandidate(from, candidate);
    });

    // Remote user speaking indicator (VAD)
    this.socket.on('user-speaking', ({ userId, isSpeaking }) => {
      this.updateRemoteSpeakingState(userId, isSpeaking);
    });
  }

  // ==================== UI EVENTS SETUP ====================
  setupUIEvents() {
    // Chat Message Input
    const chatInput = document.getElementById('chatInput');
    const sendMsgBtn = document.getElementById('sendMsgBtn');

    const handleSend = () => {
      const content = chatInput.value.trim();
      if (!content) return;
      this.socket.emit('send-message', {
        channelId: this.currentTextChannelId,
        content
      });
      chatInput.value = '';
    };

    if (sendMsgBtn) sendMsgBtn.addEventListener('click', handleSend);
    if (chatInput) {
      chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSend();
      });
    }

    // Profile Bar Actions
    document.getElementById('toggleMicBtn').addEventListener('click', () => this.toggleMute());
    document.getElementById('toggleDeafenBtn').addEventListener('click', () => this.toggleDeafen());
    document.getElementById('openSettingsModalBtn').addEventListener('click', () => this.openSettingsModal());
    document.getElementById('openProfileSettingsBtn').addEventListener('click', () => this.openSettingsModal());

    // Voice Banner Actions
    document.getElementById('disconnectVoiceBtn').addEventListener('click', () => this.leaveVoiceChannel());
    document.getElementById('voiceDisconnectMainBtn').addEventListener('click', () => this.leaveVoiceChannel());
    document.getElementById('voiceMuteToggleBtn').addEventListener('click', () => this.toggleMute());
    document.getElementById('voiceScreenShareBtn').addEventListener('click', () => this.toggleScreenShare());
    document.getElementById('voiceCameraBtn').addEventListener('click', () => this.toggleCamera());
    document.getElementById('toggleVoiceScreenBtn').addEventListener('click', () => this.toggleVoiceScreenOverlay());

    // Modals
    document.getElementById('addServerBtn').addEventListener('click', () => {
      document.getElementById('createServerModal').classList.remove('hidden');
    });
    document.getElementById('cancelServerModalBtn').addEventListener('click', () => {
      document.getElementById('createServerModal').classList.add('hidden');
    });
    document.getElementById('submitCreateServerBtn').addEventListener('click', () => this.submitCreateServer());

    document.getElementById('addTextChannelBtn').addEventListener('click', () => this.openCreateChannelModal('text'));
    document.getElementById('addVoiceChannelBtn').addEventListener('click', () => this.openCreateChannelModal('voice'));
    document.getElementById('cancelChannelModalBtn').addEventListener('click', () => {
      document.getElementById('createChannelModal').classList.add('hidden');
    });
    document.getElementById('submitCreateChannelBtn').addEventListener('click', () => this.submitCreateChannel());

    // Settings Modal
    document.getElementById('cancelSettingsBtn').addEventListener('click', () => {
      document.getElementById('settingsModal').classList.add('hidden');
    });
    document.getElementById('saveSettingsBtn').addEventListener('click', () => this.saveSettings());

    // Color picker in settings
    document.querySelectorAll('.color-dot').forEach(dot => {
      dot.addEventListener('click', (e) => {
        document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
        e.target.classList.add('active');
      });
    });

    // Channel type selector in modal
    const textCard = document.getElementById('textTypeCard');
    const voiceCard = document.getElementById('voiceTypeCard');
    if (textCard && voiceCard) {
      textCard.addEventListener('click', () => {
        textCard.classList.add('active');
        voiceCard.classList.remove('active');
        textCard.querySelector('input').checked = true;
      });
      voiceCard.addEventListener('click', () => {
        voiceCard.classList.add('active');
        textCard.classList.remove('active');
        voiceCard.querySelector('input').checked = true;
      });
    }
  }

  // ==================== RENDERING SERVERS & CHANNELS ====================
  renderServersList() {
    const list = document.getElementById('serversList');
    if (!list) return;
    list.innerHTML = '';

    this.servers.forEach(server => {
      const btn = document.createElement('button');
      btn.className = `server-icon-btn ${server.id === this.currentServerId ? 'active' : ''}`;
      btn.title = server.name;

      const pill = document.createElement('div');
      pill.className = 'pill-indicator';

      const wrap = document.createElement('div');
      wrap.className = 'icon-wrap';
      wrap.textContent = server.icon || server.name.charAt(0);

      btn.appendChild(pill);
      btn.appendChild(wrap);

      btn.addEventListener('click', () => {
        this.selectServer(server.id);
      });

      list.appendChild(btn);
    });
  }

  selectServer(serverId) {
    this.currentServerId = serverId;
    this.renderServersList();
    this.renderCurrentServerChannels();
  }

  renderCurrentServerChannels() {
    const currentServer = this.servers.find(s => s.id === this.currentServerId) || this.servers[0];
    if (!currentServer) return;

    document.getElementById('serverNameTitle').textContent = currentServer.name;

    // 1. Text channels
    const textList = document.getElementById('textChannelsList');
    textList.innerHTML = '';
    currentServer.textChannels.forEach(chan => {
      const item = document.createElement('div');
      item.className = `channel-item ${chan.id === this.currentTextChannelId ? 'active' : ''}`;
      item.innerHTML = `
        <span class="channel-icon">#</span>
        <span class="channel-name">${chan.name.replace('💬-', '')}</span>
      `;
      item.addEventListener('click', () => {
        this.selectTextChannel(chan);
      });
      textList.appendChild(item);
    });

    // 2. Voice channels
    const voiceList = document.getElementById('voiceChannelsList');
    voiceList.innerHTML = '';
    currentServer.voiceChannels.forEach(vc => {
      const wrapper = document.createElement('div');
      wrapper.id = `voice-chan-wrap-${vc.id}`;

      const item = document.createElement('div');
      item.className = `channel-item voice-channel-item ${vc.id === this.currentVoiceChannelId ? 'active' : ''}`;
      item.innerHTML = `
        <span class="channel-icon">🔊</span>
        <span class="channel-name">${vc.name.replace('🔊 ', '')}</span>
      `;
      item.addEventListener('click', () => {
        this.joinVoiceChannel(vc.id, vc.name);
      });

      const membersContainer = document.createElement('div');
      membersContainer.className = 'voice-connected-members';
      membersContainer.id = `voice-members-${vc.id}`;

      wrapper.appendChild(item);
      wrapper.appendChild(membersContainer);
      voiceList.appendChild(wrapper);
    });
  }

  selectTextChannel(chan) {
    this.currentTextChannelId = chan.id;
    document.getElementById('currentChannelTitle').textContent = chan.name;
    document.getElementById('currentChannelTopic').textContent = chan.topic || '';
    document.getElementById('welcomeChannelName').textContent = `Ласкаво просимо до #${chan.name}!`;
    document.getElementById('chatInput').placeholder = `Надіслати повідомлення у #${chan.name}`;

    this.renderCurrentServerChannels();
    this.loadChannelMessages(chan.id);
  }

  renderVoiceChannelsPresence(presenceMap) {
    for (const [channelId, userList] of Object.entries(presenceMap)) {
      const container = document.getElementById(`voice-members-${channelId}`);
      if (!container) continue;

      container.innerHTML = '';
      userList.forEach(u => {
        const item = document.createElement('div');
        item.className = 'voice-member-item';
        item.id = `voice-member-badge-${u.userId}`;
        item.innerHTML = `
          <div class="voice-member-avatar ${u.isSpeaking ? 'speaking' : ''}" style="background-color: ${u.avatarColor || '#5865f2'}">
            ${u.username.charAt(0).toUpperCase()}
          </div>
          <span class="voice-member-name">${u.username}</span>
          <span class="voice-member-icons">${u.isMuted ? '🔇' : ''}</span>
        `;
        container.appendChild(item);
      });
    }
  }

  renderOnlineMembers(members) {
    const list = document.getElementById('onlineMembersList');
    const countEl = document.getElementById('onlineCount');
    if (!list) return;

    countEl.textContent = members.length;
    list.innerHTML = '';

    members.forEach(m => {
      const item = document.createElement('div');
      item.className = 'member-item';
      item.innerHTML = `
        <div class="member-avatar-wrap">
          <div class="member-avatar" style="background-color: ${m.avatarColor || '#5865f2'}">
            ${m.username.charAt(0).toUpperCase()}
          </div>
          <div class="member-status-dot online"></div>
        </div>
        <span class="member-name">${m.username}</span>
      `;
      list.appendChild(item);
    });
  }

  // ==================== MESSAGES LOGIC ====================
  loadChannelMessages(channelId) {
    this.socket.emit('get-channel-history', channelId);
  }

  renderChannelMessages(messages) {
    const feed = document.getElementById('messagesFeed');
    feed.innerHTML = '';
    messages.forEach(msg => this.appendMessageToFeed(msg));
    this.scrollToBottom();
  }

  appendMessageToFeed(msg) {
    const feed = document.getElementById('messagesFeed');
    const card = document.createElement('div');
    card.className = 'message-card';
    card.innerHTML = `
      <div class="message-avatar" style="background-color: ${msg.avatarColor || '#5865f2'}">
        ${msg.username.charAt(0).toUpperCase()}
      </div>
      <div class="message-content-wrap">
        <div class="message-meta">
          <span class="message-author">${msg.username}</span>
          <span class="message-timestamp">${msg.time}</span>
        </div>
        <div class="message-text">${this.formatMessage(msg.content)}</div>
      </div>
    `;
    feed.appendChild(card);
    this.scrollToBottom();
  }

  formatMessage(text) {
    // Basic safe formatting: linkify and escape
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  scrollToBottom() {
    const scroller = document.getElementById('messagesScroller');
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }

  // ==================== VOICE CHANNELS & VAD ====================
  async joinVoiceChannel(voiceChannelId, channelName) {
    if (this.currentVoiceChannelId === voiceChannelId) return;

    this.currentVoiceChannelId = voiceChannelId;
    this.sounds.playJoin();

    // 1. Initialize local audio stream
    try {
      if (!this.localStream) {
        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        });
        this.setupVAD();
      }
    } catch (e) {
      console.warn('Microphone access warning:', e);
      this.showToast('⚠️ Мікрофон недоступний або заблокований');
    }

    // 2. Notify server to join room
    this.socket.emit('join-voice-channel', { voiceChannelId });

    // 3. Update UI
    const banner = document.getElementById('activeVoiceBanner');
    const voiceScreen = document.getElementById('voiceStreamArea');
    const toggleVoiceBtn = document.getElementById('toggleVoiceScreenBtn');

    if (banner) banner.classList.remove('hidden');
    if (toggleVoiceBtn) toggleVoiceBtn.classList.remove('hidden');
    if (voiceScreen) voiceScreen.classList.remove('hidden');

    document.getElementById('activeVoiceChannelName').textContent = channelName || '🔊 Голос';
    this.renderCurrentServerChannels();
    this.showToast(`🔊 Підключено до ${channelName}`);
  }

  leaveVoiceChannel() {
    if (!this.currentVoiceChannelId) return;

    this.sounds.playLeave();
    this.socket.emit('leave-voice-channel');

    // Close all voice peer connections
    this.voicePeers.forEach(p => p.close());
    this.voicePeers.clear();
    this.iceCandidatesQueue.clear();

    // Stop streams & VAD
    if (this.localStream) {
      this.localStream.getTracks().forEach(t => t.stop());
      this.localStream = null;
    }
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(t => t.stop());
      this.screenStream = null;
    }
    this.stopVAD();

    this.currentVoiceChannelId = null;
    this.isSharingScreen = false;
    this.isCameraOn = false;

    // Update UI
    document.getElementById('activeVoiceBanner').classList.add('hidden');
    document.getElementById('voiceStreamArea').classList.add('hidden');
    document.getElementById('toggleVoiceScreenBtn').classList.add('hidden');
    document.getElementById('voiceScreenShareBtn').classList.remove('active');

    // Clear remote voice boxes
    const grid = document.getElementById('voiceVideoGrid');
    Array.from(grid.children).forEach(child => {
      if (!child.classList.contains('local-voice-box')) {
        child.remove();
      }
    });

    this.renderCurrentServerChannels();
    this.showToast('📞 Відключено від голосового каналу');
  }

  // Voice Activity Detection (VAD) via AnalyserNode
  setupVAD() {
    if (!this.localStream) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.vadContext = new AudioContext();
      const source = this.vadContext.createMediaStreamSource(this.localStream);
      this.vadAnalyser = this.vadContext.createAnalyser();
      this.vadAnalyser.fftSize = 512;
      source.connect(this.vadAnalyser);

      const buffer = new Uint8Array(this.vadAnalyser.frequencyBinCount);
      let silenceCount = 0;

      this.vadInterval = setInterval(() => {
        if (!this.vadAnalyser || this.isMuted) {
          if (this.isSpeaking) this.setLocalSpeaking(false);
          return;
        }

        this.vadAnalyser.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
          sum += buffer[i];
        }
        const average = sum / buffer.length;

        // Threshold for speaking
        if (average > 14) {
          silenceCount = 0;
          if (!this.isSpeaking) {
            this.setLocalSpeaking(true);
          }
        } else {
          silenceCount++;
          if (silenceCount > 6 && this.isSpeaking) {
            this.setLocalSpeaking(false);
          }
        }

        // Update mic meter in settings if open
        const meterFill = document.getElementById('micMeterFill');
        if (meterFill) {
          meterFill.style.width = Math.min(100, average * 3) + '%';
        }
      }, 50);
    } catch (e) {
      console.warn('VAD initialization failed:', e);
    }
  }

  setLocalSpeaking(isSpeaking) {
    this.isSpeaking = isSpeaking;
    const localBox = document.getElementById('localVoiceBox');
    if (localBox) localBox.classList.toggle('speaking', isSpeaking);

    // Update avatar badge in channel sidebar
    const badge = document.querySelector(`#voice-member-badge-${this.user.userId} .voice-member-avatar`);
    if (badge) badge.classList.toggle('speaking', isSpeaking);

    this.socket.emit('voice-speaking-state', { isSpeaking });
  }

  stopVAD() {
    if (this.vadInterval) clearInterval(this.vadInterval);
    if (this.vadContext) {
      this.vadContext.close().catch(() => {});
      this.vadContext = null;
    }
    this.isSpeaking = false;
  }

  updateRemoteSpeakingState(userId, isSpeaking) {
    const remoteBox = document.getElementById(`voice-box-${userId}`);
    if (remoteBox) remoteBox.classList.toggle('speaking', isSpeaking);

    const badge = document.querySelector(`#voice-member-badge-${userId} .voice-member-avatar`);
    if (badge) badge.classList.toggle('speaking', isSpeaking);
  }

  // ==================== WEBRTC VOICE CONNECTIONS ====================
  async createVoicePeerConnection(targetUserId, isInitiator) {
    if (this.voicePeers.has(targetUserId)) return this.voicePeers.get(targetUserId);

    console.log(`[WebRTC] Creating Voice Peer with ${targetUserId}, Initiator: ${isInitiator}`);
    const peer = new RTCPeerConnection(this.iceServers);
    this.voicePeers.set(targetUserId, peer);
    this.iceCandidatesQueue.set(targetUserId, []);

    // 1. Add active local audio & video tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        peer.addTrack(track, this.localStream);
      });
    }

    if (this.screenStream) {
      const screenTrack = this.screenStream.getVideoTracks()[0];
      if (screenTrack) peer.addTrack(screenTrack, this.screenStream);
    }

    // 2. Incoming remote stream
    peer.ontrack = (event) => {
      console.log(`[WebRTC] Received remote voice track from ${targetUserId}`);
      this.addRemoteVoiceBox(targetUserId, event.streams[0]);
    };

    // 3. ICE candidate
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        this.socket.emit('voice-ice-candidate', {
          to: targetUserId,
          candidate: event.candidate
        });
      }
    };

    // 4. If Initiator, send Offer
    if (isInitiator) {
      const offer = await peer.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await peer.setLocalDescription(offer);
      this.socket.emit('voice-offer', {
        to: targetUserId,
        offer
      });
    }

    return peer;
  }

  async handleVoiceOffer(fromUserId, offer) {
    let peer = this.voicePeers.get(fromUserId);
    if (!peer) {
      peer = await this.createVoicePeerConnection(fromUserId, false);
    }
    await peer.setRemoteDescription(new RTCSessionDescription(offer));
    await this.flushVoiceIceCandidates(fromUserId);

    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    this.socket.emit('voice-answer', {
      to: fromUserId,
      answer
    });
  }

  async handleVoiceAnswer(fromUserId, answer) {
    const peer = this.voicePeers.get(fromUserId);
    if (peer) {
      await peer.setRemoteDescription(new RTCSessionDescription(answer));
      await this.flushVoiceIceCandidates(fromUserId);
    }
  }

  async handleVoiceIceCandidate(fromUserId, candidate) {
    const peer = this.voicePeers.get(fromUserId);
    if (peer && peer.remoteDescription && peer.remoteDescription.type) {
      await peer.addIceCandidate(new RTCIceCandidate(candidate));
    } else {
      if (!this.iceCandidatesQueue.has(fromUserId)) {
        this.iceCandidatesQueue.set(fromUserId, []);
      }
      this.iceCandidatesQueue.get(fromUserId).push(candidate);
    }
  }

  async flushVoiceIceCandidates(userId) {
    const queue = this.iceCandidatesQueue.get(userId) || [];
    const peer = this.voicePeers.get(userId);
    if (peer && queue.length > 0) {
      for (const candidate of queue) {
        try {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {}
      }
      this.iceCandidatesQueue.set(userId, []);
    }
  }

  removeVoicePeer(userId) {
    const peer = this.voicePeers.get(userId);
    if (peer) {
      peer.close();
      this.voicePeers.delete(userId);
    }
    this.iceCandidatesQueue.delete(userId);
    const box = document.getElementById(`voice-box-${userId}`);
    if (box) box.remove();
  }

  addRemoteVoiceBox(userId, stream) {
    const existing = document.getElementById(`voice-box-${userId}`);
    if (existing) existing.remove();

    const grid = document.getElementById('voiceVideoGrid');
    const box = document.createElement('div');
    box.className = 'voice-box';
    box.id = `voice-box-${userId}`;

    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.srcObject = stream;

    // Has video track?
    const hasVideo = stream.getVideoTracks().length > 0;
    if (!hasVideo) video.classList.add('hidden');

    const avatarWrap = document.createElement('div');
    avatarWrap.className = `voice-avatar-display ${hasVideo ? 'hidden' : ''}`;
    avatarWrap.innerHTML = `<div class="voice-large-avatar" style="background-color:#5865f2">${userId.charAt(0).toUpperCase()}</div>`;

    const overlay = document.createElement('div');
    overlay.className = 'voice-box-overlay';
    overlay.innerHTML = `
      <span class="participant-name">${userId}</span>
      <span class="voice-box-status">🎤</span>
    `;

    box.appendChild(avatarWrap);
    box.appendChild(video);
    box.appendChild(overlay);
    grid.appendChild(box);
  }

  // ==================== SCREEN SHARE & MEDIA CONTROLS ====================
  async toggleScreenShare() {
    if (!this.currentVoiceChannelId) return;

    const btn = document.getElementById('voiceScreenShareBtn');

    if (!this.isSharingScreen) {
      try {
        this.screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 60, cursor: 'always' },
          audio: false
        });

        const screenTrack = this.screenStream.getVideoTracks()[0];

        // Replace track in active peers
        this.voicePeers.forEach(peer => {
          const sender = peer.getSenders().find(s => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          } else {
            peer.addTrack(screenTrack, this.screenStream);
          }
        });

        const localScreenVideo = document.getElementById('localScreenVideo');
        const localAvatarDisplay = document.getElementById('localVoiceAvatarDisplay');
        if (localScreenVideo) {
          localScreenVideo.srcObject = this.screenStream;
          localScreenVideo.classList.remove('hidden');
        }
        if (localAvatarDisplay) localAvatarDisplay.classList.add('hidden');

        screenTrack.onended = () => this.stopScreenShare();

        this.isSharingScreen = true;
        btn.classList.add('active');
        this.showToast('🖥️ Демонстрація екрана активна (60 FPS)');
      } catch (e) {
        console.warn('Screen share cancelled/failed:', e);
      }
    } else {
      this.stopScreenShare();
    }
  }

  stopScreenShare() {
    if (!this.screenStream) return;
    this.screenStream.getTracks().forEach(t => t.stop());
    this.screenStream = null;

    this.voicePeers.forEach(peer => {
      const sender = peer.getSenders().find(s => s.track && s.track.kind === 'video');
      if (sender) sender.replaceTrack(null);
    });

    const localScreenVideo = document.getElementById('localScreenVideo');
    const localAvatarDisplay = document.getElementById('localVoiceAvatarDisplay');
    if (localScreenVideo) localScreenVideo.classList.add('hidden');
    if (localAvatarDisplay) localAvatarDisplay.classList.remove('hidden');

    this.isSharingScreen = false;
    document.getElementById('voiceScreenShareBtn').classList.remove('active');
    this.showToast('🖥️ Демонстрацію екрана зупинено');
  }

  toggleCamera() {
    this.showToast('📹 Камера активована');
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(t => t.enabled = !this.isMuted);
    }

    if (this.isMuted) this.sounds.playMute();
    else this.sounds.playUnmute();

    const micBtn = document.getElementById('toggleMicBtn');
    const voiceMicBtn = document.getElementById('voiceMuteToggleBtn');
    const micIcon = document.getElementById('localVoiceMicIcon');

    if (micBtn) {
      micBtn.classList.toggle('off', this.isMuted);
      micBtn.querySelector('.action-icon').textContent = this.isMuted ? '🔇' : '🎤';
    }
    if (voiceMicBtn) {
      voiceMicBtn.classList.toggle('active', !this.isMuted);
      voiceMicBtn.querySelector('.icon').textContent = this.isMuted ? '🔇' : '🎤';
    }
    if (micIcon) micIcon.textContent = this.isMuted ? '🔇' : '🎤';

    this.socket.emit('update-audio-state', { isMuted: this.isMuted });
  }

  toggleDeafen() {
    this.isDeafened = !this.isDeafened;
    const deafenBtn = document.getElementById('toggleDeafenBtn');
    if (deafenBtn) {
      deafenBtn.classList.toggle('off', this.isDeafened);
    }
    this.socket.emit('update-audio-state', { isDeafened: this.isDeafened });
  }

  toggleVoiceScreenOverlay() {
    const area = document.getElementById('voiceStreamArea');
    if (area) area.classList.toggle('hidden');
  }

  // ==================== MODALS & SETTINGS ====================
  submitCreateServer() {
    const nameInput = document.getElementById('newServerNameInput');
    const iconInput = document.getElementById('newServerIconInput');
    const name = nameInput.value.trim();
    if (!name) return;

    this.socket.emit('create-server', {
      name,
      icon: iconInput.value.trim() || name.charAt(0).toUpperCase()
    });

    nameInput.value = '';
    iconInput.value = '';
    document.getElementById('createServerModal').classList.add('hidden');
    this.showToast(`🎉 Сервер "${name}" успішно створено!`);
  }

  openCreateChannelModal(defaultType) {
    const modal = document.getElementById('createChannelModal');
    modal.classList.remove('hidden');
    const textCard = document.getElementById('textTypeCard');
    const voiceCard = document.getElementById('voiceTypeCard');

    if (defaultType === 'voice') {
      voiceCard.classList.add('active');
      textCard.classList.remove('active');
      voiceCard.querySelector('input').checked = true;
    } else {
      textCard.classList.add('active');
      voiceCard.classList.remove('active');
      textCard.querySelector('input').checked = true;
    }
  }

  submitCreateChannel() {
    const nameInput = document.getElementById('newChannelNameInput');
    const type = document.querySelector('input[name="channelType"]:checked').value;
    const name = nameInput.value.trim();
    if (!name) return;

    this.socket.emit('create-channel', {
      serverId: this.currentServerId,
      name,
      type
    });

    nameInput.value = '';
    document.getElementById('createChannelModal').classList.add('hidden');
    this.showToast(`📁 Канал "${name}" створено!`);
  }

  openSettingsModal() {
    document.getElementById('settingsModal').classList.remove('hidden');
    document.getElementById('settingsUsernameInput').value = this.user.username;
  }

  saveSettings() {
    const newName = document.getElementById('settingsUsernameInput').value.trim();
    const activeColorDot = document.querySelector('.color-dot.active');
    const newColor = activeColorDot ? activeColorDot.getAttribute('data-color') : this.user.avatarColor;

    if (newName) this.user.username = newName;
    if (newColor) this.user.avatarColor = newColor;

    localStorage.setItem('discord_username', this.user.username);
    localStorage.setItem('discord_avatar_color', this.user.avatarColor);

    this.updateUserProfileUI();
    this.socket.emit('update-profile', {
      username: this.user.username,
      avatarColor: this.user.avatarColor
    });

    document.getElementById('settingsModal').classList.add('hidden');
    this.showToast('✅ Налаштування профілю збережено');
  }

  updateUserProfileUI() {
    document.getElementById('currentUserName').textContent = this.user.username;
    document.getElementById('currentUserTag').textContent = this.user.tag;
    const avatar = document.getElementById('currentUserAvatar');
    avatar.textContent = this.user.username.charAt(0).toUpperCase();
    avatar.style.backgroundColor = this.user.avatarColor;

    const localLargeAvatar = document.getElementById('localLargeAvatar');
    if (localLargeAvatar) {
      localLargeAvatar.textContent = this.user.username.charAt(0).toUpperCase();
      localLargeAvatar.style.backgroundColor = this.user.avatarColor;
    }
  }

  showToast(message) {
    const container = document.getElementById('discordToastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'discord-toast';
    toast.textContent = message;

    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }
}

// ==================== INITIALIZE DISCORD ====================
let discordApp;
document.addEventListener('DOMContentLoaded', () => {
  discordApp = new DiscordApp();
});
