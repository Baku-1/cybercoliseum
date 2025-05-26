const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
admin.initializeApp();

const { generateBracket } = require('./bracketGenerator');
const { scheduledTournamentStatusUpdate } = require('./scheduledStatusUpdate');

exports.generateBracketAfterRegistrationClosed = functions.firestore
    .document('tournaments/{tournamentId}')
    .onUpdate(async (change, context) => {
        const newData = change.after.data();
        const previousData = change.before.data();
        const tournamentId = context.params.tournamentId;

        // Check if the status changed to 'registrationClosed'
        if (newData.status === 'registrationClosed' && previousData.status !== 'registrationClosed') {
            console.log(`Registration closed for tournament: ${tournamentId}. Waiting for cooldown.`);

            // Implement a 30-minute cooldown
            const cooldownDuration = 30 * 60 * 1000; // 30 minutes in milliseconds
            await new Promise(resolve => setTimeout(resolve, cooldownDuration));

            console.log(`Cooldown finished for tournament: ${tournamentId}. Generating bracket.`);

            try {
                const participants = newData.participants || [];
                const format = newData.tournamentFormat || 'single-elim';

                if (!Array.isArray(participants) || participants.length < 2) {
                    console.log(`Not enough participants (${participants.length}) for tournament ${tournamentId}. Skipping bracket generation.`);
                    await admin.firestore().collection('tournaments').doc(tournamentId).update({
                        notes: admin.firestore.FieldValue.arrayUnion('Bracket generation skipped due to insufficient participants.')
                    });
                    return null;
                }

                // Generate the bracket
                const bracketData = generateBracket(participants, format);
                console.log(`Bracket generated for tournament: ${tournamentId}`);

                // Save the generated bracket to Firestore
                await admin.firestore().collection('tournaments').doc(tournamentId).update({
                    bracket: bracketData,
                    status: 'bracketGenerated'
                });
                console.log(`Bracket saved for tournament: ${tournamentId}`);

                return null;
            } catch (error) {
                console.error(`Error generating or saving bracket for tournament ${tournamentId}:`, error);
                await admin.firestore().collection('tournaments').doc(tournamentId).update({
                    notes: admin.firestore.FieldValue.arrayUnion(`Bracket generation failed: ${error.message}`)
                });
                return null;
            }
        }
        return null;
    });

exports.scheduledTournamentStatusUpdate = scheduledTournamentStatusUpdate;