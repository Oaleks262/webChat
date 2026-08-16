// ==================== TRANSLATIONS ====================
const translations = {
  uk: {
    title: "Відео-чат",
    welcomeTitle: "Ласкаво просимо до відеочату",
    welcomeDesc: "Введіть ID кімнати або створіть нову для спілкування",
    roomIdPlaceholder: "Введіть ID кімнати",
    generateRoom: "Генерувати ID",
    joinRoom: "Приєднатися до кімнати",
    shareInfo: "Поділіться ID або прямим посиланням на кімнату з іншою людиною, щоб почати відеодзвінок",
    roomId: "ID кімнати:",
    copyRoomId: "ID",
    copyLink: "Посилання",
    leaveRoom: "Вийти",
    you: "Ви",
    microphone: "Мікрофон",
    camera: "Камера",
    shareScreen: "Екран",
    chat: "Чат",
    chatTitle: "Чат кімнати",
    chatPlaceholder: "Введіть повідомлення...",
    chatEncryptedNotice: "🔒 Повідомлення надсилаються учасникам поточної кімнати",
    send: "Надіслати",
    footer: "WebRTC відеочат з підтримкою української та російської мов • Висока якість зв'язку",
    waitingForOthers: "Очікування інших учасників...",
    userJoined: "приєднався до дзвінка",
    userLeft: "покинув дзвінок",
    roomIdCopied: "ID кімнати скопійовано в буфер обміну!",
    linkCopied: "Пряме посилання на кімнату скопійовано!",
    enterRoomId: "Будь ласка, введіть або згенеруйте ID кімнати",
    cameraError: "Помилка доступу до камери/мікрофона. Перевірте дозволи браузера.",
    screenShareError: "Не вдалося отримати доступ до екрана",
    screenShareNotSupported: "Ваш браузер не підтримує спільний доступ до екрана",
    connectionError: "Помилка встановлення з'єднання",
    micMuted: "Мікрофон вимкнено",
    micUnmuted: "Мікрофон увімкнено",
    cameraOff: "Камеру вимкнено",
    cameraOn: "Камеру увімкнено",
    screenSharing: "Демонстрація екрана активна",
    screenSharingStopped: "Демонстрацію екрана зупинено",
    newMessage: "Нове повідомлення в чаті"
  },
  ru: {
    title: "Видео-чат",
    welcomeTitle: "Добро пожаловать в видеочат",
    welcomeDesc: "Введите ID комнаты или создайте новую для общения",
    roomIdPlaceholder: "Введите ID комнаты",
    generateRoom: "Генерировать ID",
    joinRoom: "Присоединиться к комнате",
    shareInfo: "Поделитесь ID или прямой ссылкой на комнату с другим человеком, чтобы начать видеозвонок",
    roomId: "ID комнаты:",
    copyRoomId: "ID",
    copyLink: "Ссылка",
    leaveRoom: "Выйти",
    you: "Вы",
    microphone: "Микрофон",
    camera: "Камера",
    shareScreen: "Экран",
    chat: "Чат",
    chatTitle: "Чат комнаты",
    chatPlaceholder: "Введите сообщение...",
    chatEncryptedNotice: "🔒 Сообщения отправляются участникам текущей комнаты",
    send: "Отправить",
    footer: "WebRTC видеочат с поддержкой украинского и русского языков • Высокое качество связи",
    waitingForOthers: "Ожидание других участников...",
    userJoined: "присоединился к звонку",
    userLeft: "покинул звонок",
    roomIdCopied: "ID комнаты скопирован в буфер обмена!",
    linkCopied: "Прямая ссылка на комнату скопирована!",
    enterRoomId: "Пожалуйста, введите или сгенерируйте ID комнаты",
    cameraError: "Ошибка доступа к камере/микрофону. Проверьте разрешения браузера.",
    screenShareError: "Не удалось получить доступ к экрану",
    screenShareNotSupported: "Ваш браузер не поддерживает демонстрацию экрана",
    connectionError: "Ошибка установки соединения",
    micMuted: "Микрофон выключен",
    micUnmuted: "Микрофон включен",
    cameraOff: "Камера выключена",
    cameraOn: "Камера включена",
    screenSharing: "Демонстрация экрана активна",
    screenSharingStopped: "Демонстрация экрана остановлена",
    newMessage: "Новое сообщение в чате"
  }
};

// ==================== LANGUAGE MANAGEMENT ====================
class LanguageManager {
  constructor() {
    this.currentLang = localStorage.getItem('webchat_language') || 'uk';
    this.init();
  }

  init() {
    this.updateLanguage(this.currentLang);
    this.setupLanguageToggle();
  }

  setupLanguageToggle() {
    const langToggle = document.getElementById('langToggle');
    if (!langToggle) return;
    langToggle.addEventListener('click', () => {
      this.currentLang = this.currentLang === 'uk' ? 'ru' : 'uk';
      this.updateLanguage(this.currentLang);
      localStorage.setItem('webchat_language', this.currentLang);
    });
  }

  updateLanguage(lang) {
    this.currentLang = lang;
    document.documentElement.lang = lang;

    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
      langToggle.textContent = lang === 'uk' ? '🇺🇦' : '🇷🇺';
    }

    // Update text elements
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.getAttribute('data-i18n');
      if (translations[lang] && translations[lang][key]) {
        // If element has nested icons or subelements, only update text nodes or inner content
        if (element.classList.contains('btn-text') || element.children.length === 0) {
          element.textContent = translations[lang][key];
        }
      }
    });

    // Update placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
      const key = element.getAttribute('data-i18n-placeholder');
      if (translations[lang] && translations[lang][key]) {
        element.placeholder = translations[lang][key];
      }
    });

    // Update title
    document.title = translations[lang].title;
  }

  t(key) {
    return (translations[this.currentLang] && translations[this.currentLang][key]) || key;
  }
}

// ==================== VIDEO CHAT APPLICATION ====================
class VideoChat {
  constructor() {
    this.socket = io();
    this.localStream = null;
    this.screenStream = null;
    this.peers = new Map(); // userId -> RTCPeerConnection
    this.iceCandidatesQueue = new Map(); // userId -> Array of RTCIceCandidateInit
    this.roomId = null;
    this.userId = this.generateUserId();

    this.isAudioEnabled = true;
    this.isVideoEnabled = true;
    this.isSharingScreen = false;
    this.isChatOpen = false;
    this.unreadMessagesCount = 0;

    // Public STUN servers configuration
    this.iceServers = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' }
      ]
    };

    this.init();
  }

  init() {
    this.checkUrlParams();
    this.setupEventListeners();
    this.setupSocketListeners();
  }

  generateUserId() {
    return 'user_' + Math.random().toString(36).substring(2, 9);
  }

  generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  checkUrlParams() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const roomParam = urlParams.get('room');
      if (roomParam) {
        const roomIdInput = document.getElementById('roomIdInput');
        if (roomIdInput) {
          roomIdInput.value = roomParam.trim().toUpperCase();
        }
      }
    } catch (e) {
      console.error('Error checking URL params:', e);
    }
  }

  // ==================== UI SETUP ====================
  setupEventListeners() {
    // Room Setup
    const generateRoomBtn = document.getElementById('generateRoomBtn');
    if (generateRoomBtn) {
      generateRoomBtn.addEventListener('click', () => {
        document.getElementById('roomIdInput').value = this.generateRoomId();
      });
    }

    const joinRoomBtn = document.getElementById('joinRoomBtn');
    if (joinRoomBtn) {
      joinRoomBtn.addEventListener('click', () => this.joinRoom());
    }

    const roomIdInput = document.getElementById('roomIdInput');
    if (roomIdInput) {
      roomIdInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          this.joinRoom();
        }
      });
    }

    // Room Header Controls
    const copyRoomIdBtn = document.getElementById('copyRoomIdBtn');
    if (copyRoomIdBtn) {
      copyRoomIdBtn.addEventListener('click', () => this.copyRoomId());
    }

    const copyLinkBtn = document.getElementById('copyLinkBtn');
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', () => this.copyRoomLink());
    }

    const leaveRoomBtn = document.getElementById('leaveRoomBtn');
    if (leaveRoomBtn) {
      leaveRoomBtn.addEventListener('click', () => this.leaveRoom());
    }

    // Media Controls
    const toggleAudioBtn = document.getElementById('toggleAudioBtn');
    if (toggleAudioBtn) {
      toggleAudioBtn.addEventListener('click', () => this.toggleAudio());
    }

    const toggleVideoBtn = document.getElementById('toggleVideoBtn');
    if (toggleVideoBtn) {
      toggleVideoBtn.addEventListener('click', () => this.toggleVideo());
    }

    const shareScreenBtn = document.getElementById('shareScreenBtn');
    if (shareScreenBtn) {
      shareScreenBtn.addEventListener('click', () => this.toggleScreenShare());
    }

    // Chat Controls
    const toggleChatBtn = document.getElementById('toggleChatBtn');
    if (toggleChatBtn) {
      toggleChatBtn.addEventListener('click', () => this.toggleChat());
    }

    const closeChatBtn = document.getElementById('closeChatBtn');
    if (closeChatBtn) {
      closeChatBtn.addEventListener('click', () => this.toggleChat(false));
    }

    const sendMessageBtn = document.getElementById('sendMessageBtn');
    if (sendMessageBtn) {
      sendMessageBtn.addEventListener('click', () => this.sendChatMessage());
    }

    const chatMessageInput = document.getElementById('chatMessageInput');
    if (chatMessageInput) {
      chatMessageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          this.sendChatMessage();
        }
      });
    }

    // Handle window unload
    window.addEventListener('beforeunload', () => {
      this.leaveRoom(false);
    });
  }

  // ==================== SOCKET LISTENERS ====================
  setupSocketListeners() {
    // 1. Existing users in room (Received by newly joining user)
    this.socket.on('existing-users', (data) => {
      console.log('[Socket] Existing users in room:', data);
      const userList = Array.isArray(data) ? data : (data.users || []);
      const totalCount = data.totalUsers || (userList.length + 1);

      this.updateParticipantsCount(totalCount);

      // The new user is the INITIATOR for all existing participants
      userList.forEach(existingUserId => {
        if (existingUserId !== this.userId) {
          this.createPeerConnection(existingUserId, true);
        }
      });
    });

    // 2. New user connected (Received by existing users in room)
    this.socket.on('user-connected', (data) => {
      const connectedUserId = typeof data === 'string' ? data : data.userId;
      const totalCount = data.totalUsers || (this.peers.size + 2);

      console.log('[Socket] User connected:', connectedUserId);
      this.showToast(`${connectedUserId} ${languageManager.t('userJoined')}`);
      this.updateParticipantsCount(totalCount);

      // Existing users WAIT for the offer from the new user (initiator = false)
      this.createPeerConnection(connectedUserId, false);
    });

    // 3. User disconnected
    this.socket.on('user-disconnected', (data) => {
      const disconnectedUserId = typeof data === 'string' ? data : data.userId;
      const totalCount = data.totalUsers || (this.peers.size);

      console.log('[Socket] User disconnected:', disconnectedUserId);
      this.showToast(`${disconnectedUserId} ${languageManager.t('userLeft')}`);
      this.updateParticipantsCount(totalCount);
      this.removePeer(disconnectedUserId);
    });

    // 4. WebRTC Signaling - Offer
    this.socket.on('offer', async (data) => {
      console.log('[Signaling] Received offer from:', data.from);
      await this.handleOffer(data.from, data.offer);
    });

    // 5. WebRTC Signaling - Answer
    this.socket.on('answer', async (data) => {
      console.log('[Signaling] Received answer from:', data.from);
      await this.handleAnswer(data.from, data.answer);
    });

    // 6. WebRTC Signaling - ICE Candidate
    this.socket.on('ice-candidate', async (data) => {
      console.log('[Signaling] Received ICE candidate from:', data.from);
      await this.handleIceCandidate(data.from, data.candidate);
    });

    // 7. Chat Message
    this.socket.on('chat-message', (data) => {
      this.receiveChatMessage(data);
    });

    // 8. Remote User State Change (Mic / Cam toggle)
    this.socket.on('user-state-change', (data) => {
      this.handleRemoteUserStateChange(data);
    });
  }

  // ==================== ROOM MANAGEMENT ====================
  async joinRoom() {
    const roomIdInput = document.getElementById('roomIdInput');
    const roomIdValue = roomIdInput ? roomIdInput.value.trim().toUpperCase() : '';

    if (!roomIdValue) {
      this.showToast(languageManager.t('enterRoomId'));
      return;
    }

    this.roomId = roomIdValue;

    try {
      // 1. Start local camera / mic
      await this.startLocalStream();

      // 2. Join room via socket
      this.socket.emit('join-room', this.roomId, this.userId);

      // 3. Update UI
      this.showVideoChatInterface();
      document.getElementById('currentRoomId').textContent = this.roomId;
      this.updateParticipantsCount(1);
      this.showToast(languageManager.t('waitingForOthers'));

      // Update URL query parameter without reloading
      const newUrl = `${window.location.protocol}//${window.location.host}${window.location.pathname}?room=${this.roomId}`;
      window.history.pushState({ path: newUrl }, '', newUrl);

    } catch (error) {
      console.error('Error joining room:', error);
      alert(languageManager.t('cameraError'));
    }
  }

  leaveRoom(updateUI = true) {
    // 1. Stop all tracks in local streams
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }

    // 2. Close and clean all peer connections
    this.peers.forEach(peer => peer.close());
    this.peers.clear();
    this.iceCandidatesQueue.clear();

    // 3. Notify server
    this.socket.emit('leave-room');

    // 4. Reset state
    this.roomId = null;
    this.isAudioEnabled = true;
    this.isVideoEnabled = true;
    this.isSharingScreen = false;
    this.unreadMessagesCount = 0;

    // 5. Update UI
    if (updateUI) {
      this.showRoomSetup();
      const localVideo = document.getElementById('localVideo');
      if (localVideo) localVideo.srcObject = null;
      document.getElementById('remoteVideos').innerHTML = '';
      this.updateChatBadge();

      // Clear query params in URL
      const cleanUrl = `${window.location.protocol}//${window.location.host}${window.location.pathname}`;
      window.history.pushState({ path: cleanUrl }, '', cleanUrl);
    }
  }

  copyRoomId() {
    if (!this.roomId) return;
    navigator.clipboard.writeText(this.roomId).then(() => {
      this.showToast(languageManager.t('roomIdCopied'));
    }).catch(() => {
      this.fallbackCopyText(this.roomId);
    });
  }

  copyRoomLink() {
    if (!this.roomId) return;
    const directLink = `${window.location.protocol}//${window.location.host}${window.location.pathname}?room=${this.roomId}`;
    navigator.clipboard.writeText(directLink).then(() => {
      this.showToast(languageManager.t('linkCopied'));
    }).catch(() => {
      this.fallbackCopyText(directLink);
    });
  }

  fallbackCopyText(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      this.showToast(languageManager.t('roomIdCopied'));
    } catch (err) {
      console.error('Fallback copy failed', err);
    }
    document.body.removeChild(textArea);
  }

  updateParticipantsCount(count) {
    const countElement = document.getElementById('participantsCount');
    if (countElement) {
      countElement.textContent = Math.max(1, count);
    }
  }

  // ==================== MEDIA STREAM HANDLING ====================
  async startLocalStream() {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const localVideo = document.getElementById('localVideo');
      if (localVideo) {
        localVideo.srcObject = this.localStream;
      }
    } catch (error) {
      console.warn('Full getUserMedia failed, trying audio only fallback:', error);
      try {
        // Fallback to audio only if video camera is unavailable
        this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.isVideoEnabled = false;
        const videoBtn = document.getElementById('toggleVideoBtn');
        if (videoBtn) {
          videoBtn.classList.remove('active');
          videoBtn.classList.add('off');
        }
      } catch (audioError) {
        console.error('Microphone and camera access failed completely:', audioError);
        throw audioError;
      }
    }
  }

  toggleAudio() {
    if (!this.localStream) return;

    this.isAudioEnabled = !this.isAudioEnabled;
    this.localStream.getAudioTracks().forEach(track => {
      track.enabled = this.isAudioEnabled;
    });

    const btn = document.getElementById('toggleAudioBtn');
    const localIndicator = document.getElementById('localAudioStatus');

    if (btn) {
      btn.classList.toggle('active', this.isAudioEnabled);
      btn.classList.toggle('off', !this.isAudioEnabled);
    }

    if (localIndicator) {
      localIndicator.classList.toggle('muted', !this.isAudioEnabled);
      localIndicator.textContent = this.isAudioEnabled ? '🎤' : '🔇';
    }

    this.socket.emit('user-state-change', { audio: this.isAudioEnabled });

    this.showToast(this.isAudioEnabled ?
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
    if (btn) {
      btn.classList.toggle('active', this.isVideoEnabled);
      btn.classList.toggle('off', !this.isVideoEnabled);
    }

    this.socket.emit('user-state-change', { video: this.isVideoEnabled });

    this.showToast(this.isVideoEnabled ?
      languageManager.t('cameraOn') :
      languageManager.t('cameraOff')
    );
  }

  async toggleScreenShare() {
    if (!this.isSharingScreen) {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
          alert(languageManager.t('screenShareNotSupported'));
          return;
        }

        this.screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' },
          audio: false
        });

        const screenTrack = this.screenStream.getVideoTracks()[0];

        // Replace video track in all active RTCPeerConnections
        this.peers.forEach(peer => {
          const sender = peer.getSenders().find(s => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        });

        // Update local video element
        const localVideo = document.getElementById('localVideo');
        if (localVideo) {
          localVideo.srcObject = this.screenStream;
          localVideo.style.transform = 'none'; // Unmirror screen share
        }

        // Handle native "Stop sharing" browser banner
        screenTrack.onended = () => {
          this.stopScreenShare();
        };

        this.isSharingScreen = true;
        const shareBtn = document.getElementById('shareScreenBtn');
        if (shareBtn) shareBtn.classList.add('active');
        this.showToast(languageManager.t('screenSharing'));

      } catch (error) {
        console.error('Error starting screen share:', error);
        if (error.name !== 'NotAllowedError') {
          alert(languageManager.t('screenShareError'));
        }
      }
    } else {
      this.stopScreenShare();
    }
  }

  stopScreenShare() {
    if (!this.screenStream) return;

    // Stop screen stream tracks
    this.screenStream.getTracks().forEach(track => track.stop());
    this.screenStream = null;

    // Restore camera video track to peers
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        this.peers.forEach(peer => {
          const sender = peer.getSenders().find(s => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(videoTrack);
          }
        });
      }

      // Restore local video preview
      const localVideo = document.getElementById('localVideo');
      if (localVideo) {
        localVideo.srcObject = this.localStream;
        localVideo.style.transform = 'scaleX(-1)'; // Re-mirror own camera
      }
    }

    this.isSharingScreen = false;
    const shareBtn = document.getElementById('shareScreenBtn');
    if (shareBtn) shareBtn.classList.remove('active');
    this.showToast(languageManager.t('screenSharingStopped'));
  }

  // ==================== WEBRTC PEER CONNECTION & SIGNALING ====================
  async createPeerConnection(targetUserId, isInitiator) {
    try {
      // If a connection already exists, return it
      if (this.peers.has(targetUserId)) {
        return this.peers.get(targetUserId);
      }

      console.log(`[WebRTC] Creating PeerConnection with ${targetUserId}, Initiator: ${isInitiator}`);
      const peerConnection = new RTCPeerConnection(this.iceServers);
      this.peers.set(targetUserId, peerConnection);
      this.iceCandidatesQueue.set(targetUserId, []);

      // 1. Add tracks from active stream (screen stream if sharing, otherwise local camera/mic stream)
      if (this.localStream) {
        this.localStream.getAudioTracks().forEach(track => {
          peerConnection.addTrack(track, this.localStream);
        });

        const activeVideoTrack = (this.isSharingScreen && this.screenStream)
          ? this.screenStream.getVideoTracks()[0]
          : this.localStream.getVideoTracks()[0];

        if (activeVideoTrack) {
          peerConnection.addTrack(activeVideoTrack, this.localStream);
        }
      }

      // 2. Handle remote incoming stream
      peerConnection.ontrack = (event) => {
        console.log(`[WebRTC] Received remote stream from ${targetUserId}`);
        if (event.streams && event.streams[0]) {
          this.addRemoteVideo(targetUserId, event.streams[0]);
        }
      };

      // 3. ICE candidate generation
      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          this.socket.emit('ice-candidate', {
            from: this.userId,
            to: targetUserId,
            candidate: event.candidate
          });
        }
      };

      // 4. Connection state monitoring
      peerConnection.onconnectionstatechange = () => {
        console.log(`[WebRTC] Connection state with ${targetUserId}: ${peerConnection.connectionState}`);
        if (peerConnection.connectionState === 'failed' || peerConnection.connectionState === 'disconnected') {
          this.showToast(`${targetUserId}: ${languageManager.t('connectionError')}`);
        }
      };

      // 5. If initiator, create and send Offer
      if (isInitiator) {
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        this.socket.emit('offer', {
          from: this.userId,
          to: targetUserId,
          offer: offer
        });
      }

      return peerConnection;
    } catch (error) {
      console.error(`[WebRTC] Error creating peer connection with ${targetUserId}:`, error);
    }
  }

  async handleOffer(fromUserId, offer) {
    try {
      let peerConnection = this.peers.get(fromUserId);

      if (!peerConnection) {
        peerConnection = await this.createPeerConnection(fromUserId, false);
      }

      // Set Remote Description
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

      // Process any queued ICE candidates that arrived before offer was set
      await this.flushIceCandidates(fromUserId);

      // Create and send Answer
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      this.socket.emit('answer', {
        from: this.userId,
        to: fromUserId,
        answer: answer
      });

    } catch (error) {
      console.error(`[WebRTC] Error handling offer from ${fromUserId}:`, error);
    }
  }

  async handleAnswer(fromUserId, answer) {
    try {
      const peerConnection = this.peers.get(fromUserId);
      if (peerConnection) {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
        // Process queued ICE candidates
        await this.flushIceCandidates(fromUserId);
      }
    } catch (error) {
      console.error(`[WebRTC] Error handling answer from ${fromUserId}:`, error);
    }
  }

  async handleIceCandidate(fromUserId, candidate) {
    try {
      const peerConnection = this.peers.get(fromUserId);

      if (peerConnection && peerConnection.remoteDescription && peerConnection.remoteDescription.type) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } else {
        // Queue candidate until setRemoteDescription is complete
        if (!this.iceCandidatesQueue.has(fromUserId)) {
          this.iceCandidatesQueue.set(fromUserId, []);
        }
        this.iceCandidatesQueue.get(fromUserId).push(candidate);
      }
    } catch (error) {
      console.error(`[WebRTC] Error adding ICE candidate from ${fromUserId}:`, error);
    }
  }

  async flushIceCandidates(userId) {
    const queue = this.iceCandidatesQueue.get(userId) || [];
    const peerConnection = this.peers.get(userId);

    if (peerConnection && queue.length > 0) {
      for (const candidate of queue) {
        try {
          await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('[WebRTC] Error adding queued ICE candidate:', e);
        }
      }
      this.iceCandidatesQueue.set(userId, []);
    }
  }

  removePeer(userId) {
    const peerConnection = this.peers.get(userId);
    if (peerConnection) {
      peerConnection.close();
      this.peers.delete(userId);
    }
    this.iceCandidatesQueue.delete(userId);
    this.removeRemoteVideo(userId);
  }

  handleRemoteUserStateChange(data) {
    const remoteWrapper = document.getElementById(`video-${data.userId}`);
    if (remoteWrapper) {
      const indicator = remoteWrapper.querySelector('.status-indicator');
      if (indicator && data.audio !== undefined) {
        indicator.classList.toggle('muted', !data.audio);
        indicator.textContent = data.audio ? '🎤' : '🔇';
      }
    }
  }

  // ==================== VIDEO DOM MANAGEMENT ====================
  addRemoteVideo(userId, stream) {
    this.removeRemoteVideo(userId);

    const remoteVideos = document.getElementById('remoteVideos');
    if (!remoteVideos) return;

    const videoWrapper = document.createElement('div');
    videoWrapper.className = 'video-wrapper';
    videoWrapper.id = `video-${userId}`;

    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.srcObject = stream;

    const overlay = document.createElement('div');
    overlay.className = 'video-overlay';

    const label = document.createElement('div');
    label.className = 'video-label';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'user-name';
    nameSpan.textContent = userId;

    const audioIndicator = document.createElement('span');
    audioIndicator.className = 'status-indicator active';
    audioIndicator.textContent = '🎤';

    label.appendChild(nameSpan);
    label.appendChild(audioIndicator);
    overlay.appendChild(label);

    videoWrapper.appendChild(video);
    videoWrapper.appendChild(overlay);
    remoteVideos.appendChild(videoWrapper);
  }

  removeRemoteVideo(userId) {
    const videoWrapper = document.getElementById(`video-${userId}`);
    if (videoWrapper) {
      videoWrapper.remove();
    }
  }

  // ==================== REAL-TIME TEXT CHAT ====================
  toggleChat(forceState) {
    const chatPanel = document.getElementById('chatPanel');
    const chatBtn = document.getElementById('toggleChatBtn');
    if (!chatPanel) return;

    if (forceState !== undefined) {
      this.isChatOpen = forceState;
    } else {
      this.isChatOpen = !this.isChatOpen;
    }

    chatPanel.classList.toggle('hidden', !this.isChatOpen);
    if (chatBtn) {
      chatBtn.classList.toggle('active', this.isChatOpen);
    }

    if (this.isChatOpen) {
      this.unreadMessagesCount = 0;
      this.updateChatBadge();
      const input = document.getElementById('chatMessageInput');
      if (input) input.focus();
    }
  }

  sendChatMessage() {
    const input = document.getElementById('chatMessageInput');
    if (!input) return;

    const message = input.value.trim();
    if (!message) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 1. Emit to server for broadcasting to room members
    this.socket.emit('chat-message', {
      from: this.userId,
      message: message
    });

    // 2. Render locally in sender UI
    this.renderChatMessage({
      from: languageManager.t('you'),
      message: message,
      time: time,
      isOwn: true
    });

    input.value = '';
  }

  receiveChatMessage(data) {
    this.renderChatMessage({
      from: data.from,
      message: data.message,
      time: data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isOwn: false
    });

    if (!this.isChatOpen) {
      this.unreadMessagesCount++;
      this.updateChatBadge();
      this.showToast(`${data.from}: ${data.message.slice(0, 35)}...`);
    }
  }

  renderChatMessage({ from, message, time, isOwn }) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;

    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${isOwn ? 'own' : 'other'}`;

    const header = document.createElement('div');
    header.className = 'chat-bubble-header';

    const sender = document.createElement('span');
    sender.className = 'chat-sender';
    sender.textContent = from;

    const timeSpan = document.createElement('span');
    timeSpan.className = 'chat-time';
    timeSpan.textContent = time;

    header.appendChild(sender);
    header.appendChild(timeSpan);

    const messageText = document.createElement('div');
    messageText.className = 'chat-message-text';
    messageText.textContent = message; // Safe text node insertion to prevent XSS

    bubble.appendChild(header);
    bubble.appendChild(messageText);

    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  updateChatBadge() {
    const badge = document.getElementById('chatBadge');
    if (!badge) return;

    if (this.unreadMessagesCount > 0) {
      badge.textContent = this.unreadMessagesCount > 9 ? '9+' : this.unreadMessagesCount;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  // ==================== UI HELPERS ====================
  showRoomSetup() {
    document.getElementById('roomSetup').classList.remove('hidden');
    document.getElementById('videoChatInterface').classList.add('hidden');
    document.getElementById('chatPanel').classList.add('hidden');
  }

  showVideoChatInterface() {
    document.getElementById('roomSetup').classList.add('hidden');
    document.getElementById('videoChatInterface').classList.remove('hidden');
  }

  showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  }
}

// ==================== INITIALIZATION ====================
let languageManager;
let videoChat;

document.addEventListener('DOMContentLoaded', () => {
  languageManager = new LanguageManager();
  videoChat = new VideoChat();
});
