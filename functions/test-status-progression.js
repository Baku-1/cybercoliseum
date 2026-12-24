const admin = require('firebase-admin');

// Initialize Firebase Admin (if not already initialized)
if (!admin.apps.length) {
  const serviceAccount = require('./cyberfield-2e321-firebase-adminsdk-fbsvc-921eb93ea2.json');
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: 'cyberfield-2e321'
  });
}

async function testStatusProgression() {
  console.log('🧪 Testing Tournament Status Progression');
  console.log('=' .repeat(50));

  const db = admin.firestore();
  const now = admin.firestore.Timestamp.now();
  const tournamentsRef = db.collection('tournaments');

  try {
    // Test 1: Check for upcoming tournaments that should start
    console.log('\n📋 Test 1: Check for upcoming tournaments that should start');
    console.log('-'.repeat(40));
    
    const upcomingSnapshot = await tournamentsRef
      .where('status', '==', 'upcoming')
      .where('startDate', '<=', now)
      .get();

    console.log(`✅ Found ${upcomingSnapshot.size} upcoming tournaments that should start`);
    
    if (!upcomingSnapshot.empty) {
      upcomingSnapshot.forEach(doc => {
        const tournament = doc.data();
        console.log(`   Tournament: ${tournament.tournamentName}`);
        console.log(`   Start Date: ${tournament.startDate?.toDate()}`);
        console.log(`   Current Time: ${now.toDate()}`);
        console.log(`   Should transition to: registration`);
      });
    }

    // Test 2: Check for registration tournaments that should close
    console.log('\n📋 Test 2: Check for registration tournaments that should close');
    console.log('-'.repeat(40));
    
    const thirtyMinutesAgo = new admin.firestore.Timestamp(
      now.seconds - (30 * 60), // 30 minutes in seconds
      now.nanoseconds
    );

    const registrationSnapshot = await tournamentsRef
      .where('status', '==', 'registration')
      .where('createdAt', '<=', thirtyMinutesAgo)
      .get();

    console.log(`✅ Found ${registrationSnapshot.size} registration tournaments that should close`);
    
    if (!registrationSnapshot.empty) {
      registrationSnapshot.forEach(doc => {
        const tournament = doc.data();
        console.log(`   Tournament: ${tournament.tournamentName}`);
        console.log(`   Created At: ${tournament.createdAt?.toDate()}`);
        console.log(`   Participants: ${tournament.participants?.length || 0}`);
        console.log(`   Should transition to: registrationClosed`);
      });
    }

    // Test 3: Check for registrationClosed tournaments that should go live
    console.log('\n📋 Test 3: Check for registrationClosed tournaments that should go live');
    console.log('-'.repeat(40));
    
    const thirtyMinutesAfterRegistration = new admin.firestore.Timestamp(
      now.seconds - (30 * 60), // 30 minutes in seconds
      now.nanoseconds
    );

    const startSnapshot = await tournamentsRef
      .where('status', '==', 'registrationClosed')
      .where('registrationClosedAt', '<=', thirtyMinutesAfterRegistration)
      .get();

    console.log(`✅ Found ${startSnapshot.size} registrationClosed tournaments that should go live`);
    
    if (!startSnapshot.empty) {
      startSnapshot.forEach(doc => {
        const tournament = doc.data();
        console.log(`   Tournament: ${tournament.tournamentName}`);
        console.log(`   Registration Closed At: ${tournament.registrationClosedAt?.toDate()}`);
        console.log(`   Should transition to: live`);
      });
    }

    // Test 4: Show current tournament statuses
    console.log('\n📋 Test 4: Current tournament statuses');
    console.log('-'.repeat(40));
    
    const allTournamentsSnapshot = await tournamentsRef
      .orderBy('createdAt', 'desc')
      .limit(10)
      .get();

    console.log(`✅ Found ${allTournamentsSnapshot.size} recent tournaments`);
    
    allTournamentsSnapshot.forEach(doc => {
      const tournament = doc.data();
      console.log(`   ${tournament.tournamentName}: ${tournament.status}`);
      if (tournament.status === 'upcoming') {
        console.log(`     Start Date: ${tournament.startDate?.toDate()}`);
        console.log(`     Time until start: ${Math.floor((tournament.startDate?.toDate() - now.toDate()) / (1000 * 60))} minutes`);
      }
    });

    console.log('\n🎉 Status progression test completed successfully!');
    console.log('=' .repeat(50));

  } catch (error) {
    console.error('❌ Test failed:', error);
    throw error;
  }
}

// Run test
console.log('🚀 Starting Tournament Status Progression Test');
console.log('=' .repeat(50));

testStatusProgression()
  .then(() => {
    console.log('\n✅ Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  }); 