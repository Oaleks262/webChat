const http = require('http');
const { io } = require('./node_modules/socket.io-client');

const SERVER_URL = 'http://localhost:1245';

async function testHttpEndpoint() {
  return new Promise((resolve, reject) => {
    http.get(SERVER_URL, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200 && data.includes('<!DOCTYPE html>') && data.includes('Відео-чат')) {
          console.log('✅ [HTTP Test] Server correctly serves index.html (200 OK)');
          resolve(true);
        } else {
          reject(new Error(`HTTP test failed. Status: ${res.statusCode}`));
        }
      });
    }).on('error', reject);
  });
}

async function testSocketAndWebRtcSignaling() {
  console.log('🔄 [Socket Test] Starting multi-client Socket.IO and WebRTC signaling test...');

  return new Promise((resolve, reject) => {
    const roomId = 'TEST_ROOM_' + Math.floor(Math.random() * 1000);
    const userA = 'user_Alice_123';
    const userB = 'user_Bob_456';

    const socketA = io(SERVER_URL, { forceNew: true });
    const socketB = io(SERVER_URL, { forceNew: true });

    let testsPassed = {
      connectedA: false,
      connectedB: false,
      userBJoinedNotifiedA: false,
      offerReceivedByA: false,
      answerReceivedByB: false,
      iceReceivedByB: false,
      chatReceivedByB: false,
      userBLeftNotifiedA: false
    };

    socketA.on('connect', () => {
      console.log('✅ [Client A] Connected to socket server');
      testsPassed.connectedA = true;
      socketA.emit('join-room', roomId, userA);
    });

    socketA.on('existing-users', (data) => {
      console.log('✅ [Client A] Received existing-users event:', data);
      // Now connect client B
      socketB.connect();
    });

    socketB.on('connect', () => {
      console.log('✅ [Client B] Connected to socket server');
      testsPassed.connectedB = true;
      socketB.emit('join-room', roomId, userB);
    });

    // Client A should be notified that B joined
    socketA.on('user-connected', (data) => {
      console.log('✅ [Client A] Received user-connected event for user:', data.userId);
      if (data.userId === userB) {
        testsPassed.userBJoinedNotifiedA = true;
      }
    });

    // Client B receives existing-users (with userA)
    socketB.on('existing-users', (data) => {
      console.log('✅ [Client B] Received existing users list:', data);
      
      // Client B (new user / initiator) sends Offer to User A
      console.log('🔄 [Client B] Emitting WebRTC Offer to Client A...');
      socketB.emit('offer', {
        from: userB,
        to: userA,
        offer: { type: 'offer', sdp: 'dummy-offer-sdp-data' }
      });
    });

    // Client A receives offer from B
    socketA.on('offer', (data) => {
      console.log('✅ [Client A] Successfully received WebRTC Offer from:', data.from);
      if (data.from === userB) {
        testsPassed.offerReceivedByA = true;

        // Client A sends Answer back to B
        console.log('🔄 [Client A] Emitting WebRTC Answer to Client B...');
        socketA.emit('answer', {
          from: userA,
          to: userB,
          answer: { type: 'answer', sdp: 'dummy-answer-sdp-data' }
        });
      }
    });

    // Client B receives answer from A
    socketB.on('answer', (data) => {
      console.log('✅ [Client B] Successfully received WebRTC Answer from:', data.from);
      if (data.from === userA) {
        testsPassed.answerReceivedByB = true;

        // Client A sends ICE candidate to B
        console.log('🔄 [Client A] Emitting ICE candidate to Client B...');
        socketA.emit('ice-candidate', {
          from: userA,
          to: userB,
          candidate: { candidate: 'candidate:dummy-ice-string', sdpMid: '0', sdpMLineIndex: 0 }
        });
      }
    });

    // Client B receives ICE candidate
    socketB.on('ice-candidate', (data) => {
      console.log('✅ [Client B] Successfully received ICE candidate from:', data.from);
      if (data.from === userA) {
        testsPassed.iceReceivedByB = true;

        // Now test Chat Messaging!
        console.log('🔄 [Client A] Sending chat message to room...');
        socketA.emit('chat-message', {
          message: 'Привіт, це перевірка чату!'
        });
      }
    });

    // Client B receives Chat message
    socketB.on('chat-message', (data) => {
      console.log('✅ [Client B] Successfully received Chat Message:', data);
      if (data.from === userA && data.message === 'Привіт, це перевірка чату!') {
        testsPassed.chatReceivedByB = true;

        // Now test disconnect / leave
        console.log('🔄 [Client B] Leaving room...');
        socketB.emit('leave-room');
        socketB.disconnect();
      }
    });

    // Client A receives user-disconnected
    socketA.on('user-disconnected', (data) => {
      console.log('✅ [Client A] Successfully received user-disconnected event:', data);
      if (data.userId === userB) {
        testsPassed.userBLeftNotifiedA = true;

        socketA.disconnect();

        // Check if all passed
        const allPassed = Object.values(testsPassed).every(v => v === true);
        if (allPassed) {
          console.log('\n🎉 ALL INTEGRATION AND SIGNALING TESTS PASSED PERFECTLY!\n');
          resolve(true);
        } else {
          reject(new Error('Some tests failed: ' + JSON.stringify(testsPassed, null, 2)));
        }
      }
    });

    setTimeout(() => {
      socketA.disconnect();
      socketB.disconnect();
      reject(new Error('Timeout during socket test. State: ' + JSON.stringify(testsPassed, null, 2)));
    }, 8000);
  });
}

async function runAll() {
  try {
    await testHttpEndpoint();
    await testSocketAndWebRtcSignaling();
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

runAll();
