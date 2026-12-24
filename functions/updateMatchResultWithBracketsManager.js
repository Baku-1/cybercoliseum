const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
const { BracketsManagerIntegration } = require('./bracketsManagerIntegration');
const { 
    handleSingleEliminationProgression, 
    handleDoubleEliminationProgression, 
    handleRoundRobinProgression 
} = require('./manualProgressionHandlers');

/**
 * Update match result using enhanced brackets-manager integration
 * @param {Object} data - Request data
 * @param {Object} context - Function context
 * @returns {Promise<Object>} Result
 */
async function updateMatchResultWithBracketsManager(data, context) {
    // Check if user is authenticated
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated to update match results');
    }

    const { tournamentId, matchId, result, userWalletAddress } = data;
    if (!tournamentId || !matchId || !result || !userWalletAddress) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing required fields including userWalletAddress');
    }

    const db = admin.firestore();
    const tournamentRef = db.collection('tournaments').doc(tournamentId);
    const walletAddress = userWalletAddress.toLowerCase();

    try {
        // Use a transaction to ensure atomicity
        await db.runTransaction(async (transaction) => {
            const tournamentDoc = await transaction.get(tournamentRef);
            if (!tournamentDoc.exists) {
                throw new functions.https.HttpsError('not-found', 'Tournament not found');
            }

            const tournament = tournamentDoc.data();

            // Verify user is a participant using wallet address
            let isParticipant = false;

            // Check individual tournament participants
            if (tournament.participants && tournament.participants.length > 0) {
                isParticipant = tournament.participants.some(p =>
                    (typeof p === 'string' && p.toLowerCase() === walletAddress) ||
                    (typeof p === 'object' && p.id && p.id.toLowerCase() === walletAddress)
                );
            }

            // Check team tournament participants (if not found in individual participants)
            if (!isParticipant && tournament.teamParticipants && tournament.teamParticipants.length > 0) {
                isParticipant = tournament.teamParticipants.some(team =>
                    team.members && Array.isArray(team.members) &&
                    team.members.some(member => member.toLowerCase() === walletAddress)
                );
            }

            if (!isParticipant) {
                throw new functions.https.HttpsError('permission-denied', 'User wallet address is not a participant in this tournament');
            }

            // Verify tournament is in progress
            if (tournament.status !== 'live') {
                throw new functions.https.HttpsError('failed-precondition', 'Tournament is not in progress');
            }

            // Find the match in the existing bracket data
            const match = tournament.bracketData.matchesById[matchId];
            if (!match) {
                throw new functions.https.HttpsError('not-found', 'Match not found');
            }

            // Validate that both participants are properly set before allowing result submission
            const participantValidation = validateMatchParticipants(match, tournament.bracketData.participants || []);
            if (!participantValidation.isValid) {
                throw new functions.https.HttpsError('failed-precondition', participantValidation.error);
            }

            // Special handling for BYE matches - automatically advance the bye participant
            if (match.status === 'BYE') {
                // For BYE matches, the participant with a real ID (not TBD) automatically wins
                const byeParticipant = match.participant1Id && !match.participant1Id.startsWith('TBD_') ? 
                    match.participant1Id : match.participant2Id;
                
                if (!byeParticipant || byeParticipant.startsWith('TBD_')) {
                    throw new functions.https.HttpsError('failed-precondition', 'BYE match must have one real participant');
                }

                // Update match result for BYE
                match.status = 'completed';
                match.winnerId = byeParticipant;
                match.loserId = null; // No loser in a BYE
                match.score = { participant1: 1, participant2: 0 }; // Default score for BYE
                match.completedAt = admin.firestore.Timestamp.now();
                match.submittedBy = 'system'; // System automatically processes BYE
                match.submittedAt = admin.firestore.Timestamp.now();
            } else {
                // Normal match validation and processing
                // Verify the user is a participant in this match
                let isMatchParticipant = false;

                // Check direct wallet address match (individual tournaments)
                if (match.participant1Id?.toLowerCase() === walletAddress ||
                    match.participant2Id?.toLowerCase() === walletAddress) {
                    isMatchParticipant = true;
                }

                // If not a direct match, check team membership (team tournaments)
                if (!isMatchParticipant && tournament.bracketData && tournament.bracketData.participants) {
                    const participant1 = tournament.bracketData.participants.find(p => p.id === match.participant1Id);
                    const participant2 = tournament.bracketData.participants.find(p => p.id === match.participant2Id);

                    // Check if user is a member of participant1's team
                    if (participant1 && participant1.members && Array.isArray(participant1.members)) {
                        isMatchParticipant = participant1.members.some(member =>
                            member.toLowerCase() === walletAddress
                        );
                    }

                    // Check if user is a member of participant2's team
                    if (!isMatchParticipant && participant2 && participant2.members && Array.isArray(participant2.members)) {
                        isMatchParticipant = participant2.members.some(member =>
                            member.toLowerCase() === walletAddress
                        );
                    }
                }

                if (!isMatchParticipant) {
                    throw new functions.https.HttpsError('permission-denied', 'User is not a participant in this match');
                }

                // Validate scores against match format requirements
                const matchFormat = match.matchFormat || tournament.bracketData?.metadata?.matchFormat || tournament.matchFormat || 'bo1';
                const formatValidation = validateMatchFormatScore(
                    result.score,
                    result.winnerId,
                    matchFormat,
                    match.participant1Id,
                    match.participant2Id
                );

                if (!formatValidation.isValid) {
                    throw new functions.https.HttpsError('invalid-argument', formatValidation.error);
                }

                // Update match result
                match.status = 'completed';
                match.winnerId = result.winnerId;
                match.loserId = result.winnerId === match.participant1Id ? match.participant2Id : match.participant1Id;
                match.score = result.score;
                match.completedAt = admin.firestore.Timestamp.now();
                match.submittedBy = walletAddress; // Use wallet address instead of Firebase UID
                match.submittedAt = admin.firestore.Timestamp.now();
            }

            // Sync the match data in the rounds array
            tournament.bracketData.rounds.forEach(round => {
                round.matches.forEach(roundMatch => {
                    if (roundMatch.id === match.id) {
                        roundMatch.status = match.status;
                        roundMatch.winnerId = match.winnerId;
                        roundMatch.loserId = match.loserId;
                        roundMatch.score = match.score;
                        roundMatch.completedAt = match.completedAt;
                        roundMatch.submittedBy = match.submittedBy;
                        roundMatch.submittedAt = match.submittedAt;
                    }
                });
            });

            // Use enhanced progression handling
            await handleEnhancedProgression(transaction, tournament, match, tournamentRef);

            // Update the tournament document
            transaction.update(tournamentRef, {
                bracketData: tournament.bracketData
            });
        });

        return { success: true };
    } catch (error) {
        console.error('Error updating match result with enhanced integration:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
}

/**
 * Handle enhanced bracket progression
 * @param {Object} transaction - Firestore transaction
 * @param {Object} tournament - Tournament data
 * @param {Object} completedMatch - Completed match data
 * @param {Object} tournamentRef - Tournament document reference
 */
async function handleEnhancedProgression(transaction, tournament, completedMatch, tournamentRef) {
    try {
        // Initialize enhanced brackets-manager integration
        const bracketsManager = new BracketsManagerIntegration(admin.firestore());
        
        // Use enhanced progression handling
        const updatedTournament = bracketsManager.handleEnhancedProgression(tournament, completedMatch);
        
        // Handle bracket progression based on tournament format
        switch (tournament.bracketData.format) {
            case 'single-elimination':
                await handleSingleEliminationProgression(transaction, tournament, completedMatch, tournamentRef);
                break;
            case 'double-elimination':
                await handleDoubleEliminationProgression(transaction, tournament, completedMatch, tournamentRef);
                break;
            case 'round-robin':
                await handleRoundRobinProgression(transaction, tournament, completedMatch, tournamentRef);
                break;
        }
        
        console.log(`✅ Enhanced progression handled for match ${completedMatch.id}`);
        
    } catch (error) {
        console.error('❌ Error handling enhanced progression:', error);
        // Fall back to manual progression if enhanced handling fails
        await handleManualProgression(transaction, tournament, completedMatch, tournamentRef);
    }
}

/**
 * Fallback manual progression handling
 * @param {Object} transaction - Firestore transaction
 * @param {Object} tournament - Tournament data
 * @param {Object} completedMatch - Completed match data
 * @param {Object} tournamentRef - Tournament document reference
 */
async function handleManualProgression(transaction, tournament, completedMatch, tournamentRef) {
    console.log('⚠️ Falling back to manual progression handling');
    
    // Handle bracket progression based on tournament format
    switch (tournament.bracketData.format) {
        case 'single-elimination':
            await handleSingleEliminationProgression(transaction, tournament, completedMatch, tournamentRef);
            break;
        case 'double-elimination':
            await handleDoubleEliminationProgression(transaction, tournament, completedMatch, tournamentRef);
            break;
        case 'round-robin':
            await handleRoundRobinProgression(transaction, tournament, completedMatch, tournamentRef);
            break;
    }
}

/**
 * Validates that both participants in a match are properly set and ready for result submission
 * @param {Object} match - The match object to validate
 * @param {Array} participants - Array of tournament participants
 * @returns {Object} Validation result with isValid boolean and error message if invalid
 */
function validateMatchParticipants(match, participants = []) {
    // Check if match exists
    if (!match) {
        return { isValid: false, error: 'Match not found' };
    }

    // Check if both participant IDs are set
    if (!match.participant1Id || !match.participant2Id) {
        return { isValid: false, error: 'Both participants must be assigned before submitting results' };
    }

    // Check if match already has a result (check this before status to give more specific error)
    if (match.winnerId || match.status === 'completed') {
        return { isValid: false, error: 'Match result has already been submitted' };
    }

    // Check if either participant is a TBD placeholder
    if (match.participant1Id.startsWith('TBD_') || match.participant2Id.startsWith('TBD_')) {
        return { isValid: false, error: 'Cannot submit results while participants are still being determined (TBD)' };
    }

    // Check if match status allows result submission
    const validStatuses = ['PENDING', 'ready', 'pending', 'BYE'];
    if (!validStatuses.includes(match.status)) {
        return { isValid: false, error: `Cannot submit results for match with status: ${match.status}` };
    }

    // If participants array is provided, validate that both participants exist
    if (participants.length > 0) {
        const participant1Exists = participants.some(p => p.id === match.participant1Id);
        const participant2Exists = participants.some(p => p.id === match.participant2Id);

        if (!participant1Exists || !participant2Exists) {
            return { isValid: false, error: 'One or both participants are not valid tournament participants' };
        }
    }

    return { isValid: true };
}

/**
 * Validates that submitted match scores align with the tournament's "Best of X" format requirements
 * @param {Object} score - Score object with participant1 and participant2 scores
 * @param {string} winnerId - ID of the winning participant
 * @param {string} matchFormat - Match format (bo1, bo3, bo5, etc.)
 * @param {string} participant1Id - ID of the first participant
 * @param {string} participant2Id - ID of the second participant
 * @returns {Object} Validation result with isValid boolean and error message if invalid
 */
function validateMatchFormatScore(score, winnerId, matchFormat, participant1Id, participant2Id) {
    if (!score || typeof score.participant1 !== 'number' || typeof score.participant2 !== 'number') {
        return { isValid: false, error: 'Invalid score format. Must include participant1 and participant2 scores as numbers.' };
    }

    const { participant1, participant2 } = score;

    // Basic score validation
    if (participant1 < 0 || participant2 < 0) {
        return { isValid: false, error: 'Scores cannot be negative' };
    }

    // Validate winner matches the score
    const expectedWinner = participant1 > participant2 ? participant1Id : participant2Id;
    if (winnerId !== expectedWinner) {
        return { isValid: false, error: 'Winner ID does not match the score. The participant with the higher score should be the winner.' };
    }

    // Handle different match formats
    switch (matchFormat.toLowerCase()) {
        case 'bo1':
            // Best of 1: First to 1 wins
            if (participant1 !== 1 && participant2 !== 1) {
                return { isValid: false, error: 'Best of 1 requires exactly one participant to have 1 win' };
            }
            if (participant1 === participant2) {
                return { isValid: false, error: 'Best of 1 cannot end in a tie' };
            }
            break;

        case 'bo3':
            // Best of 3: First to 2 wins
            if (participant1 < 2 && participant2 < 2) {
                return { isValid: false, error: 'Best of 3 requires at least one participant to have 2 wins' };
            }
            if (participant1 >= 2 && participant2 >= 2) {
                return { isValid: false, error: 'Best of 3 cannot have both participants with 2+ wins' };
            }
            if (participant1 + participant2 > 3) {
                return { isValid: false, error: 'Best of 3 cannot have more than 3 total games' };
            }
            break;

        case 'bo5':
            // Best of 5: First to 3 wins
            if (participant1 < 3 && participant2 < 3) {
                return { isValid: false, error: 'Best of 5 requires at least one participant to have 3 wins' };
            }
            if (participant1 >= 3 && participant2 >= 3) {
                return { isValid: false, error: 'Best of 5 cannot have both participants with 3+ wins' };
            }
            if (participant1 + participant2 > 5) {
                return { isValid: false, error: 'Best of 5 cannot have more than 5 total games' };
            }
            break;

        default:
            // For other formats, just ensure there's a clear winner
            if (participant1 === participant2) {
                return { isValid: false, error: 'Match cannot end in a tie' };
            }
            break;
    }

    return { isValid: true };
}

module.exports = { 
    updateMatchResultWithBracketsManager,
    handleEnhancedProgression,
    handleManualProgression,
    validateMatchParticipants,
    validateMatchFormatScore
}; 