const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
admin.initializeApp();

const { generateBracket } = require('./bracketGenerator');
const { scheduledTournamentStatusUpdate } = require('./scheduledStatusUpdate');
const { generateBracketForTournament } = require('./generateBracketForTournament');

exports.generateBracketAfterRegistrationClosed = functions.firestore
    .document('tournaments/{tournamentId}')
    .onUpdate(async (change, context) => {
        const newData = change.after.data();
        const previousData = change.before.data();
        const tournamentId = context.params.tournamentId;

        // Check if the status changed to 'registrationClosed'
        if (newData.status === 'registrationClosed' && previousData.status !== 'registrationClosed') {
            console.log(`Registration closed for tournament: ${tournamentId}. Generating bracket...`);
            
            // Generate bracket if there are participants
            if (newData.participants && newData.participants.length > 0) {
                try {
                    const participants = newData.participants.map((address, index) => ({
                        id: address,
                        name: `Player ${index + 1}`,
                        seed: index + 1
                    }));

                    const bracketData = generateBracket(
                        participants,
                        newData.tournamentFormat || 'single-elim'
                    );

                    // Update the tournament with the bracket data
                    await change.after.ref.update({ 
                        bracketData: bracketData
                    });
                    
                    console.log(`Bracket generated for tournament: ${tournamentId}`);
                } catch (error) {
                    console.error(`Error generating bracket for tournament ${tournamentId}:`, error);
                }
            } else {
                console.log(`No participants for tournament: ${tournamentId}`);
            }
        }
        return null;
    });

// Function to manually update tournament status
exports.regenerateBracket = functions.https.onRequest(async (req, res) => {
    const db = admin.firestore();
    const tournamentsRef = db.collection('tournaments');
    
    try {
        // Get tournaments that are in 'live' status
        const snapshot = await tournamentsRef
            .where('status', '==', 'live')
            .get();
            
        const batch = db.batch();
        const now = admin.firestore.Timestamp.now();
        
        snapshot.forEach(doc => {
            // First update to registrationClosed
            batch.update(doc.ref, { 
                status: 'registrationClosed',
                registrationClosedAt: now
            });
        });
        
        // Commit the batch to update all tournaments to registrationClosed
        await batch.commit();
        
        // Wait a moment for the bracket generation to complete
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // Now update back to live
        const batch2 = db.batch();
        snapshot.forEach(doc => {
            batch2.update(doc.ref, { 
                status: 'live',
                startedAt: now
            });
        });
        
        // Commit the second batch to update all tournaments back to live
        await batch2.commit();
        
        res.json({
            message: 'Successfully triggered bracket regeneration for live tournaments',
            count: snapshot.size
        });
    } catch (error) {
        console.error('Error updating tournaments:', error);
        res.status(500).json({ error: error.message });
    }
});

// Temporary function to check tournament data
exports.checkTournamentData = functions.https.onRequest(async (req, res) => {
    const db = admin.firestore();
    const tournamentsRef = db.collection('tournaments');
    
    try {
        // Get tournaments that are in 'live' status
        const snapshot = await tournamentsRef
            .where('status', '==', 'live')
            .get();
            
        const tournaments = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            tournaments.push({
                id: doc.id,
                status: data.status,
                hasBracketData: !!data.bracketData,
                bracketFormat: data.bracketData?.format,
                numRounds: data.bracketData?.rounds?.length,
                numParticipants: data.participants?.length || 0,
                registrationClosedAt: data.registrationClosedAt?.toDate(),
                startedAt: data.startedAt?.toDate()
            });
        });
        
        res.json({
            count: tournaments.length,
            tournaments: tournaments
        });
    } catch (error) {
        console.error('Error fetching tournaments:', error);
        res.status(500).json({ error: error.message });
    }
});

exports.scheduledTournamentStatusUpdate = scheduledTournamentStatusUpdate;

// Function to generate bracket for a specific tournament
exports.generateBracketForTournament = functions.https.onRequest(async (req, res) => {
    const tournamentId = req.query.tournamentId;
    
    if (!tournamentId) {
        res.status(400).json({ error: 'Tournament ID is required' });
        return;
    }
    
    try {
        const bracketData = await generateBracketForTournament(tournamentId);
        res.json({
            message: 'Successfully generated bracket',
            tournamentId,
            bracketData
        });
    } catch (error) {
        console.error('Error generating bracket:', error);
        res.status(500).json({ error: error.message });
    }
});