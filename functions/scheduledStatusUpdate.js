const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
const { generateBracket } = require('./bracketGenerator');

exports.scheduledTournamentStatusUpdate = functions.pubsub.schedule('every 5 minutes').onRun(async (context) => {
  const now = admin.firestore.Timestamp.now();
  const tournamentsRef = admin.firestore().collection('tournaments');
  
  // First, handle tournaments that need to close registration
  const registrationSnapshot = await tournamentsRef
    .where('status', '==', 'upcoming')
    .where('startDate', '<=', now)
    .get();

  if (!registrationSnapshot.empty) {
    const registrationBatch = admin.firestore().batch();
    
    for (const doc of registrationSnapshot.docs) {
      const tournament = doc.data();
      
      // Generate bracket if there are participants
      if (tournament.participants && tournament.participants.length > 0) {
        try {
          const participants = tournament.participants.map((address, index) => ({
            id: address,
            name: `Player ${index + 1}`,
            seed: index + 1
          }));

          const bracketData = generateBracket(
            participants,
            tournament.tournamentFormat || 'single-elim'
          );

          registrationBatch.update(doc.ref, { 
            status: 'registrationClosed',
            registrationClosedAt: now,
            bracketData: bracketData
          });
        } catch (error) {
          console.error(`Error generating bracket for tournament ${doc.id}:`, error);
          // Still update status even if bracket generation fails
          registrationBatch.update(doc.ref, { 
            status: 'registrationClosed',
            registrationClosedAt: now
          });
        }
      } else {
        // No participants, just update status
        registrationBatch.update(doc.ref, { 
          status: 'registrationClosed',
          registrationClosedAt: now
        });
      }
      
      console.log(`Tournament ${doc.id} status set to registrationClosed`);
    }
    
    await registrationBatch.commit();
  }

  // Then, handle tournaments that should start (30 minutes after registration closed)
  const thirtyMinutesAgo = new admin.firestore.Timestamp(
    now.seconds - (30 * 60), // 30 minutes in seconds
    now.nanoseconds
  );

  const startSnapshot = await tournamentsRef
    .where('status', '==', 'registrationClosed')
    .where('registrationClosedAt', '<=', thirtyMinutesAgo)
    .get();

  if (!startSnapshot.empty) {
    const startBatch = admin.firestore().batch();
    startSnapshot.forEach(doc => {
      startBatch.update(doc.ref, { 
        status: 'live',
        startedAt: now
      });
      console.log(`Tournament ${doc.id} status set to live`);
    });
    await startBatch.commit();
  }

  return null;
}); 