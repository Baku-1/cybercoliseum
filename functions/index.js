const functions = require('firebase-functions');
const admin = require('firebase-admin');

const { generateBracket } = require('./bracketGenerator'); // Assuming bracketGenerator.js is in the same directory

exports.generateBracketAfterRegistrationClosed = functions.database.ref('/tournaments/{tournamentId}/status')
    .onUpdate(async (change, context) => {
        const newStatus = change.after.val();
        const tournamentId = context.params.tournamentId;

        // Check if the status changed to 'registrationClosed'
        if (newStatus === 'registrationClosed') {
            // Initialize admin only once
            if (!admin.apps.length) {
                admin.initializeApp();
            }
            console.log(`Registration closed for tournament: ${tournamentId}. Waiting for cooldown.`);

            // Implement a 30-minute cooldown
            const cooldownDuration = 30 * 60 * 1000; // 30 minutes in milliseconds
            await new Promise(resolve => setTimeout(resolve, cooldownDuration));

            console.log(`Cooldown finished for tournament: ${tournamentId}. Generating bracket.`);

            try {
                // Read tournament data and participants
                const tournamentSnapshot = await admin.database().ref(`/tournaments/${tournamentId}`).once('value');
                const tournamentData = tournamentSnapshot.val();

                if (!tournamentData) {
                    console.error(`Tournament data not found for ID: ${tournamentId}`);
                    return null;
                }

                const participants = tournamentData.participants || []; // Assuming participants are stored under 'participants' key
                const format = tournamentData.format || 'single-elim'; // Assuming format is stored under 'format' key, default to single-elim

                if (!Array.isArray(participants) || participants.length < 2) {
                     console.log(`Not enough participants (${participants.length}) for tournament ${tournamentId}. Skipping bracket generation.`);
                     // Optionally update tournament status or add a note
                     await admin.database().ref(`/tournaments/${tournamentId}/notes`).push('Bracket generation skipped due to insufficient participants.');
                     return null;
                }


                // Generate the bracket
                const bracketData = generateBracket(participants, format);
                console.log(`Bracket generated for tournament: ${tournamentId}`);

                // Save the generated bracket to the database
                await admin.database().ref(`/tournaments/${tournamentId}/bracket`).set(bracketData);
                console.log(`Bracket saved for tournament: ${tournamentId}`);

                // Optionally update tournament status to indicate bracket is generated
                await admin.database().ref(`/tournaments/${tournamentId}/status`).set('bracketGenerated');

                return null; // Indicate success

            } catch (error) {
                console.error(`Error generating or saving bracket for tournament ${tournamentId}:`, error);

                // Optionally update tournament status or add an error note
                 await admin.database().ref(`/tournaments/${tournamentId}/notes`).push(`Bracket generation failed: ${error.message}`);

                return null; // Indicate that the function finished with an error
            }
        }

        return null; // Do nothing if status is not 'registrationClosed'
    });