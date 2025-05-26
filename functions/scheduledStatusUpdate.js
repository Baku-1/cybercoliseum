const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');

exports.scheduledTournamentStatusUpdate = functions.pubsub.schedule('every 5 minutes').onRun(async (context) => {
  const now = admin.firestore.Timestamp.now();
  const tournamentsRef = admin.firestore().collection('tournaments');
  const snapshot = await tournamentsRef
    .where('status', '==', 'upcoming')
    .where('startDate', '<=', now)
    .get();

  if (snapshot.empty) {
    console.log('No tournaments to update.');
    return null;
  }

  const batch = admin.firestore().batch();
  snapshot.forEach(doc => {
    batch.update(doc.ref, { status: 'registrationClosed' });
    console.log(`Tournament ${doc.id} status set to registrationClosed`);
  });

  await batch.commit();
  return null;
}); 