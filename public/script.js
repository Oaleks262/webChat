// ==================== TRANSLATIONS ====================
const translations = {
  uk: {
    title: "Відео-чат",
    welcomeTitle: "Ласкаво просимо до відеочату",
    welcomeDesc: "Введіть ID кімнати або створіть нову",
    roomIdPlaceholder: "Введіть ID кімнати",
    generateRoom: "Генерувати ID",
    joinRoom: "Приєднатися до кімнати",
    shareInfo: "Поділіться ID кімнати з іншою людиною, щоб почати відеодзвінок",
    roomId: "ID кімнати:",
    copyRoomId: "Копіювати",
    leaveRoom: "Вийти",
    you: "Ви",
    microphone: "Мікрофон",
    camera: "Камера",
    shareScreen: "Екран",
    chat: "Чат",
    chatTitle: "Чат",
    chatPlaceholder: "Введіть повідомлення...",
    send: "Надіслати",
    footer: "WebRTC відеочат з підтримкою української та російської мов",
    waitingForOthers: "Очікування інших учасників...",
    userJoined: "приєднався до дзвінка",
    userLeft: "покинув дзвінок",
    roomIdCopied: "ID кімнати скопійовано!",
    enterRoomId: "Будь ласка, введіть ID кімнати",
    cameraError: "Помилка доступу до камери/мікрофона",
    screenShareError: "Помилка при спробі поділитися екраном",
    screenShareNotSupported: "Ваш браузер не підтримує спільний доступ до екрана",
    connectionError: "Помилка з'єднання",
    micMuted: "Мікрофон вимкнено",
    micUnmuted: "Мікрофон увімкнено",
    cameraOff: "Камера вимкнена",
    cameraOn: "Камера увімкнена",
    screenSharing: "Спільний доступ до екрана активний",
    screenSharingStopped: "Спільний доступ до екрана зупинено"
  },
  ru: {
    title: "Видео-чат",
    welcomeTitle: "Добро пожаловать в видеочат",
    welcomeDesc: "Введите ID комнаты или создайте новую",
    roomIdPlaceholder: "Введите ID комнаты",
    generateRoom: "Генерировать ID",
    joinRoom: "Присоединиться к комнате",
    shareInfo: "Поделитесь ID комнаты с другим человеком, чтобы начать видеозвонок",
    roomId: "ID комнаты:",
    copyRoomId: "Копировать",
    leaveRoom: "Выйти",
    you: "Вы",
    microphone: "Микрофон",
    camera: "Камера",
    shareScreen: "Экран",
    chat: "Чат",
    chatTitle: "Чат",
    chatPlaceholder: "Введите сообщение...",
    send: "Отправить",
    footer: "WebRTC видеочат с поддержкой украинского и русского языков",
    waitingForOthers: "Ожидание других участников...",
    userJoined: "присоединился к звонку",
    userLeft: "покинул звонок",
    roomIdCopied: "ID комнаты скопирован!",
    enterRoomId: "Пожалуйста, введите ID комнаты",
    cameraError: "Ошибка доступа к камере/микрофону",
    screenShareError: "Ошибка при попытке поделиться экраном",
    screenShareNotSupported: "Ваш браузер не поддерживает общий доступ к экрану",
    connectionError: "Ошибка соединения",
    micMuted: "Микрофон выключен",
    micUnmuted: "Микрофон включен",
    cameraOff: "Камера выключена",
    cameraOn: "Камера включена",
    screenSharing: "Общий доступ к экрану активен",
    screenSharingStopped: "Общий доступ к экрану остановлен"
  }
};

// ==================== LANGUAGE MANAGEMENT ====================
class LanguageManager {
  constructor() {
    this.currentLang = localStorage.getItem('language') || 'uk';
    this.init();
  }

  init() {
    this.updateLanguage(this.currentLang);
    this.setupLanguageToggle();
  }

  setupLanguageToggle() {
    const langToggle = document.getElementById('langToggle');
    langToggle.addEventListener('click', () => {
      this.currentLang = this.currentLang === 'uk' ? 'ru' : 'uk';
      this.updateLanguage(this.currentLang);
      localStorage.setItem('language', this.currentLang);
    });
  }

  updateLanguage(lang) {
    this.currentLang = lang;
    document.documentElement.lang = lang;

    // Update flag
    const langToggle = document.getElementById('langToggle');
    langToggle.textContent = lang === 'uk' ? '🇺🇦' : '🇷🇺';

    // Update all elements with data-i18n
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.getAttribute('data-i18n');
      if (translations[lang][key]) {
        element.textContent = translations[lang][key];
      }
    });

    // Update placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
      const key = element.getAttribute('data-i18n-placeholder');
      if (translations[lang][key]) {
        element.placeholder = translations[lang][key];
      }
    });

    // Update title
    document.title = translations[lang].title;
  }

  t(key) {
    return translations[this.currentLang][key] || key;
  }
}

// ==================== VIDEO CHAT APPLICATION ====================
class VideoChat {
  constructor() {
    this.socket = io();
    this.localStream = null;
    this.screenStream = null;
    this.peers = new Map();
    this.roomId = null;
    this.userId = this.generateUserId();
    this.isAudioEnabled = true;
    this.isVideoEnabled = true;
    this.isSharingScreen = false;

    // ICE servers configuration
    this.iceServers = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    };

    this.init();
  }

  init() {
    this.setupEventListeners();
    this.setupSocketListeners();
  }

  generateUserId() {
    return Math.random().toString(36).substring(2, 15);
  }

  generateRoomId() {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  }

  // ==================== UI SETUP ====================
  setupEventListeners() {
    // Room setup
    document.getElementById('generateRoomBtn').addEventListener('click', () => {
      document.getElementById('roomIdInput').value = this.generateRoomId();
    });

    document.getElementById('joinRoomBtn').addEventListener('click', () => {
      this.joinRoom();
    });

    // Room controls
    document.getElementById('copyRoomIdBtn').addEventListener('click', () => {
      this.copyRoomId();
    });

    document.getElementById('leaveRoomBtn').addEventListener('click', () => {
      this.leaveRoom();
    });

    // Media controls
    document.getElementById('toggleAudioBtn').addEventListener('click', () => {
      this.toggleAudio();
    });

    document.getElementById('toggleVideoBtn').addEventListener('click', () => {
      this.toggleVideo();
    });

    document.getElementById('shareScreenBtn').addEventListener('click', () => {
      this.toggleScreenShare();
    });

    // Chat controls
    document.getElementById('toggleChatBtn').addEventListener('click', () => {
      this.toggleChat();
    });

    document.getElementById('closeChatBtn').addEventListener('click', () => {
      this.toggleChat();
    });

    document.getElementById('sendMessageBtn').addEventListener('click', () => {
      this.sendChatMessage();
    });

    document.getElementById('chatMessageInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.sendChatMessage();
      }
    });
  }

  // ==================== SOCKET LISTENERS ====================
  setupSocketListeners() {
    // User connected
    this.socket.on('user-connected', (userId) => {
      console.log('User connected:', userId);
      this.showStatus(`${userId} ${languageManager.t('userJoined')}`);
      this.createPeerConnection(userId, true);
    });

    // Existing users in room
    this.socket.on('existing-users', (users) => {
      console.log('Existing users:', users);
      users.forEach(userId => {
        if (userId !== this.userId) {
          this.createPeerConnection(userId, true);
        }
      });
    });

    // User disconnected
    this.socket.on('user-disconnected', (userId) => {
      console.log('User disconnected:', userId);
      this.showStatus(`${userId} ${languageManager.t('userLeft')}`);
      this.removePeer(userId);
    });

    // WebRTC signaling
    this.socket.on('offer', async (data) => {
      console.log('Received offer from:', data.from);
      await this.handleOffer(data.from, data.offer);
    });

    this.socket.on('answer', async (data) => {
      console.log('Received answer from:', data.from);
      await this.handleAnswer(data.from, data.answer);
    });

    this.socket.on('ice-candidate', async (data) => {
      console.log('Received ICE candidate from:', data.from);
      await this.handleIceCandidate(data.from, data.candidate);
    });
  }

  // ==================== ROOM MANAGEMENT ====================
  async joinRoom() {
    const roomIdInput = document.getElementById('roomIdInput').value.trim();

    if (!roomIdInput) {
      alert(languageManager.t('enterRoomId'));
      return;
    }

    this.roomId = roomIdInput;

    try {
      // Get local media
      await this.startLocalStream();

      // Join room via socket
      this.socket.emit('join-room', this.roomId, this.userId);

      // Update UI
      this.showVideoChatInterface();
      document.getElementById('currentRoomId').textContent = this.roomId;
      this.showStatus(languageManager.t('waitingForOthers'));

    } catch (error) {
      console.error('Error joining room:', error);
      alert(languageManager.t('cameraError'));
    }
  }

  leaveRoom() {
    // Stop all streams
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
    }

    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
    }

    // Close all peer connections
    this.peers.forEach(peer => peer.close());
    this.peers.clear();

    // Leave room via socket
    this.socket.emit('leave-room');

    // Reset state
    this.roomId = null;
    this.isAudioEnabled = true;
    this.isVideoEnabled = true;
    this.isSharingScreen = false;

    // Update UI
    this.showRoomSetup();
    document.getElementById('roomIdInput').value = '';
    document.getElementById('remoteVideos').innerHTML = '';
  }

  copyRoomId() {
    navigator.clipboard.writeText(this.roomId);
    this.showStatus(languageManager.t('roomIdCopied'));
  }

  // ==================== MEDIA STREAM ====================
  async startLocalStream() {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const localVideo = document.getElementById('localVideo');
      localVideo.srcObject = this.localStream;

    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  }

  toggleAudio() {
    if (!this.localStream) return;

    this.isAudioEnabled = !this.isAudioEnabled;
    this.localStream.getAudioTracks().forEach(track => {
      track.enabled = this.isAudioEnabled;
    });

    const btn = document.getElementById('toggleAudioBtn');
    btn.classList.toggle('active', this.isAudioEnabled);

    this.showStatus(this.isAudioEnabled ?
      languageManager.t('micUnmuted') :
      languageManager.t('micMuted')
    );
  }

  toggleVideo() {
    if (!this.localStream) return;

    this.isVideoEnabled = !this.isVideoEnabled;
    this.localStream.getVideoTracks().forEach(track => {
      track.enabled = this.isVideoEnabled;
    });

    const btn = document.getElementById('toggleVideoBtn');
    btn.classList.toggle('active', this.isVideoEnabled);

    this.showStatus(this.isVideoEnabled ?
      languageManager.t('cameraOn') :
      languageManager.t('cameraOff')
    );
  }

  async toggleScreenShare() {
    if (!this.isSharingScreen) {
      try {
        if (!navigator.mediaDevices.getDisplayMedia) {
          alert(languageManager.t('screenShareNotSupported'));
          return;
        }

        this.screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' },
          audio: false
        });

        const screenTrack = this.screenStream.getVideoTracks()[0];

        // Replace video track in all peer connections
        this.peers.forEach(peer => {
          const sender = peer.getSenders().find(s => s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        });

        // Update local video
        const localVideo = document.getElementById('localVideo');
        localVideo.srcObject = this.screenStream;

        // Handle screen share stop
        screenTrack.onended = () => {
          this.stopScreenShare();
        };

        this.isSharingScreen = true;
        document.getElementById('shareScreenBtn').classList.add('active');
        this.showStatus(languageManager.t('screenSharing'));

      } catch (error) {
        console.error('Error sharing screen:', error);
        alert(languageManager.t('screenShareError'));
      }
    } else {
      this.stopScreenShare();
    }
  }

  stopScreenShare() {
    if (!this.screenStream) return;

    // Stop screen stream
    this.screenStream.getTracks().forEach(track => track.stop());

    // Restore camera stream
    const videoTrack = this.localStream.getVideoTracks()[0];
    this.peers.forEach(peer => {
      const sender = peer.getSenders().find(s => s.track.kind === 'video');
      if (sender) {
        sender.replaceTrack(videoTrack);
      }
    });

    // Update local video
    const localVideo = document.getElementById('localVideo');
    localVideo.srcObject = this.localStream;

    this.isSharingScreen = false;
    this.screenStream = null;
    document.getElementById('shareScreenBtn').classList.remove('active');
    this.showStatus(languageManager.t('screenSharingStopped'));
  }

  // ==================== WEBRTC PEER CONNECTION ====================
  async createPeerConnection(userId, shouldCreateOffer) {
    try {
      const peerConnection = new RTCPeerConnection(this.iceServers);

      // Add local stream tracks
      this.localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream);
      });

      // Handle incoming stream
      peerConnection.ontrack = (event) => {
        console.log('Received remote track:', event.streams[0]);
        this.addRemoteVideo(userId, event.streams[0]);
      };

      // Handle ICE candidates
      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          this.socket.emit('ice-candidate', {
            from: this.userId,
            to: userId,
            candidate: event.candidate
          });
        }
      };

      // Handle connection state changes
      peerConnection.onconnectionstatechange = () => {
        console.log(`Connection state with ${userId}:`, peerConnection.connectionState);

        if (peerConnection.connectionState === 'failed') {
          this.showStatus(languageManager.t('connectionError'));
        }
      };

      this.peers.set(userId, peerConnection);

      // Create and send offer if initiator
      if (shouldCreateOffer) {
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        this.socket.emit('offer', {
          from: this.userId,
          to: userId,
          offer: offer
        });
      }

    } catch (error) {
      console.error('Error creating peer connection:', error);
    }
  }

  async handleOffer(fromUserId, offer) {
    try {
      let peerConnection = this.peers.get(fromUserId);

      if (!peerConnection) {
        await this.createPeerConnection(fromUserId, false);
        peerConnection = this.peers.get(fromUserId);
      }

      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      this.socket.emit('answer', {
        from: this.userId,
        to: fromUserId,
        answer: answer
      });

    } catch (error) {
      console.error('Error handling offer:', error);
    }
  }

  async handleAnswer(fromUserId, answer) {
    try {
      const peerConnection = this.peers.get(fromUserId);
      if (peerConnection) {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      }
    } catch (error) {
      console.error('Error handling answer:', error);
    }
  }

  async handleIceCandidate(fromUserId, candidate) {
    try {
      const peerConnection = this.peers.get(fromUserId);
      if (peerConnection) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      }
    } catch (error) {
      console.error('Error handling ICE candidate:', error);
    }
  }

  removePeer(userId) {
    const peerConnection = this.peers.get(userId);
    if (peerConnection) {
      peerConnection.close();
      this.peers.delete(userId);
    }

    this.removeRemoteVideo(userId);
  }

  // ==================== VIDEO UI ====================
  addRemoteVideo(userId, stream) {
    // Remove existing video if any
    this.removeRemoteVideo(userId);

    const remoteVideos = document.getElementById('remoteVideos');

    const videoWrapper = document.createElement('div');
    videoWrapper.className = 'video-wrapper';
    videoWrapper.id = `video-${userId}`;

    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.srcObject = stream;

    const label = document.createElement('div');
    label.className = 'video-label';
    label.textContent = userId;

    videoWrapper.appendChild(video);
    videoWrapper.appendChild(label);
    remoteVideos.appendChild(videoWrapper);

    // Hide waiting message
    this.hideStatus();
  }

  removeRemoteVideo(userId) {
    const videoWrapper = document.getElementById(`video-${userId}`);
    if (videoWrapper) {
      videoWrapper.remove();
    }

    // Show waiting message if no remote videos
    if (document.getElementById('remoteVideos').children.length === 0) {
      this.showStatus(languageManager.t('waitingForOthers'));
    }
  }

  // ==================== CHAT ====================
  toggleChat() {
    const chatPanel = document.getElementById('chatPanel');
    chatPanel.classList.toggle('hidden');

    const btn = document.getElementById('toggleChatBtn');
    btn.classList.toggle('active');
  }

  sendChatMessage() {
    const input = document.getElementById('chatMessageInput');
    const message = input.value.trim();

    if (!message) return;

    // Add to chat UI
    this.addChatMessage(message, true);

    // TODO: Send via data channel when implemented
    // For now, just clear input
    input.value = '';
  }

  addChatMessage(message, isOwn) {
    const chatMessages = document.getElementById('chatMessages');

    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${isOwn ? 'own' : 'other'}`;
    messageDiv.textContent = message;

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // ==================== UI HELPERS ====================
  showRoomSetup() {
    document.getElementById('roomSetup').classList.remove('hidden');
    document.getElementById('videoChatInterface').classList.add('hidden');
  }

  showVideoChatInterface() {
    document.getElementById('roomSetup').classList.add('hidden');
    document.getElementById('videoChatInterface').classList.remove('hidden');
  }

  showStatus(message) {
    const statusMessage = document.getElementById('statusMessage');
    const statusText = document.getElementById('statusText');

    statusText.textContent = message;
    statusMessage.classList.remove('hidden');

    // Auto-hide after 3 seconds
    setTimeout(() => {
      this.hideStatus();
    }, 3000);
  }

  hideStatus() {
    const statusMessage = document.getElementById('statusMessage');
    statusMessage.classList.add('hidden');
  }
}

// ==================== INITIALIZATION ====================
let languageManager;
let videoChat;

document.addEventListener('DOMContentLoaded', () => {
  languageManager = new LanguageManager();
  videoChat = new VideoChat();
});
