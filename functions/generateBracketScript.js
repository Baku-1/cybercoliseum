const admin = require('firebase-admin');
const { generateBracket } = require('./bracketGenerator');

// Initialize Firebase Admin with service account credentials
const serviceAccount = require('../cyberfield-2e321-firebase-adminsdk-fbsvc-58fd78d24e.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'cyberfield-2e321'
});

async function generateBracketForTournament(tournamentId) {
  try {
    // Get the tournament document
    const tournamentDoc = await admin.firestore()
      .collection('tournaments')
      .doc(tournamentId)
      .get();

    if (!tournamentDoc.exists) {
      throw new Error('Tournament not found');
    }

    const tournamentData = tournamentDoc.data();
    console.log('Tournament data:', tournamentData);

    // Check if tournament has participants
    if (!tournamentData.participants || tournamentData.participants.length === 0) {
      throw new Error('Tournament has no participants');
    }

    // Prepare participants for bracket generation
    const participants = tournamentData.participants.map((address, index) => ({
      id: address,
      name: address,
      seed: index + 1
    }));

    console.log('Participants:', participants);

    // Generate bracket data using tournamentFormat
    const bracketData = generateBracket(participants, tournamentData.tournamentFormat);
    console.log('Generated bracket data:', bracketData);

    // Update tournament document with bracket data
    await tournamentDoc.ref.update({
      bracketData: bracketData
    });

    console.log('Successfully updated tournament with bracket data');
    return bracketData;
  } catch (error) {
    console.error('Error generating bracket:', error);
    throw error;
  }
}

// Get tournament ID from command line argument
const tournamentId = process.argv[2];
if (!tournamentId) {
  console.error('Please provide a tournament ID as a command line argument');
  process.exit(1);
}

// Run the function
generateBracketForTournament(tournamentId)
  .then(() => {
    console.log('Bracket generation completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed to generate bracket:', error);
    process.exit(1);
  }); 