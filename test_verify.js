const http = require('http');
const { io } = require('./node_modules/socket.io-client');

const SERVER_URL = 'http://localhost:1245';

async function testHttpEndpoint() {
  return new Promise((resolve, reject) => {
    http.get(SERVER_URL, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200 && data.includes('<!DOCTYPE html>') && data.includes('Discord')) {
          console.log('✅ [HTTP Test] Discord Web App served successfully (200 OK)');
          resolve(true);
        } else {
          reject(new Error(`HTTP test failed with status: ${res.statusCode}`));
        }
      });
    }).on('error', reject);
  });
}

async function testDiscordSocketAndVoice() {
  console.log('🔄 [Discord Integration Test] Starting multi-user test...');

  return new Promise((resolve, reject) => {
    const socketA = io(SERVER_URL, { forceNew: true });
    const socketB = io(SERVER_URL, { forceNew: true });

    let tests = {
      clientAInit: false,
      clientBInit: false,
      messageDeliveredToB: false,
      voiceUserJoinedNotifiedA: false,
      voiceOfferReceivedA: false,
      voiceAnswerReceivedB: false,
      speakingStateReceivedB: false
    };

    socketA.on('connect', () => {
      console.log('✅ [Client A] Connected to Discord server');
      socketA.emit('user-init', {
        userId: 'user_Alice',
        username: 'Alice',
        avatarColor: '#5865f2'
      });
    });

    socketA.on('init-state', (data) => {
      console.log('✅ [Client A] Received init-state with servers:', data.servers.length);
      tests.clientAInit = true;

      // Connect Client B
      socketB.connect();
    });

    socketB.on('connect', () => {
      console.log('✅ [Client B] Connected to Discord server');
      socketB.emit('user-init', {
        userId: 'user_Bob',
        username: 'Bob',
        avatarColor: '#57f287'
      });
    });

    socketB.on('init-state', () => {
      tests.clientBInit = true;
      console.log('✅ [Client B] Received init-state');

      // Test 1: Send Text Message in #chan_general
      console.log('🔄 [Client A] Sending text message in #chan_general...');
      socketA.emit('send-message', {
        channelId: 'chan_general',
        content: 'Привіт усім у Discord!'
      });
    });

    // Client B receives message
    socketB.on('new-message', (data) => {
      console.log('✅ [Client B] Received text message:', data.message.content);
      if (data.channelId === 'chan_general' && data.message.content === 'Привіт усім у Discord!') {
        tests.messageDeliveredToB = true;

        // Test 2: Voice Channel Join
        console.log('🔄 [Client A] Joining voice channel voice_general...');
        socketA.emit('join-voice-channel', { voiceChannelId: 'voice_general' });

        setTimeout(() => {
          console.log('🔄 [Client B] Joining voice channel voice_general...');
          socketB.emit('join-voice-channel', { voiceChannelId: 'voice_general' });
        }, 200);
      }
    });

    // Client A notified that B joined voice
    socketA.on('voice-user-joined', (data) => {
      console.log('✅ [Client A] Received voice-user-joined for:', data.username);
      if (data.userId === 'user_Bob') {
        tests.voiceUserJoinedNotifiedA = true;
      }
    });

    // Client B receives existing voice users
    socketB.on('voice-existing-users', (data) => {
      console.log('✅ [Client B] Received existing voice users list:', data.users);
      // Client B sends voice offer to Alice
      console.log('🔄 [Client B] Sending voice-offer to Alice...');
      socketB.emit('voice-offer', {
        to: 'user_Alice',
        offer: { type: 'offer', sdp: 'dummy-voice-sdp' }
      });
    });

    // Client A receives voice offer
    socketA.on('voice-offer', (data) => {
      console.log('✅ [Client A] Received voice-offer from:', data.from);
      if (data.from === 'user_Bob') {
        tests.voiceOfferReceivedA = true;

        // Client A answers back
        console.log('🔄 [Client A] Sending voice-answer to Bob...');
        socketA.emit('voice-answer', {
          to: 'user_Bob',
          answer: { type: 'answer', sdp: 'dummy-voice-answer-sdp' }
        });
      }
    });

    // Client B receives voice answer
    socketB.on('voice-answer', (data) => {
      console.log('✅ [Client B] Received voice-answer from:', data.from);
      if (data.from === 'user_Alice') {
        tests.voiceAnswerReceivedB = true;

        // Test 3: Voice Activity Detection (Speaking state)
        console.log('🔄 [Client A] Transmitting VAD speaking state = true...');
        socketA.emit('voice-speaking-state', { isSpeaking: true });
      }
    });

    // Client B receives speaking event
    socketB.on('user-speaking', (data) => {
      console.log('✅ [Client B] Received user-speaking event for:', data.userId, 'isSpeaking:', data.isSpeaking);
      if (data.userId === 'user_Alice' && data.isSpeaking === true) {
        tests.speakingStateReceivedB = true;

        socketA.disconnect();
        socketB.disconnect();

        const allPassed = Object.values(tests).every(v => v === true);
        if (allPassed) {
          console.log('\n🎉 ALL DISCORD CORE & LOW-LATENCY VOICE TESTS PASSED 100%!\n');
          resolve(true);
        } else {
          reject(new Error('Tests failed: ' + JSON.stringify(tests, null, 2)));
        }
      }
    });

    setTimeout(() => {
      socketA.disconnect();
      socketB.disconnect();
      reject(new Error('Timeout during Discord test: ' + JSON.stringify(tests, null, 2)));
    }, 8000);
  });
}

async function run() {
  try {
    await testHttpEndpoint();
    await testDiscordSocketAndVoice();
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

run();
