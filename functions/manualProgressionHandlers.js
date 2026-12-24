const admin = require('firebase-admin');

/**
 * Handle single elimination bracket progression
 * @param {Object} transaction - Firestore transaction
 * @param {Object} tournament - Tournament data
 * @param {Object} completedMatch - Completed match data
 * @param {Object} tournamentRef - Tournament document reference
 */
async function handleSingleEliminationProgression(transaction, tournament, completedMatch, tournamentRef) {
    console.log(`Handling single elimination progression for match ${completedMatch.id}`);
    
    // Find the next match for the winner
    const nextMatch = findNextMatch(tournament.bracketData, completedMatch, 'winner');
    
    if (nextMatch) {
        console.log(`Found next match: ${nextMatch.id}`);
        console.log(`Next match before progression: ${nextMatch.participant1Id} vs ${nextMatch.participant2Id}`);
        
        // Assign the winner to the next match
        // Check for TBD placeholders first
        const tbdPattern = new RegExp(`TBD_${completedMatch.id}`);
        
        if (nextMatch.participant1Id && tbdPattern.test(nextMatch.participant1Id)) {
            // Replace TBD placeholder with actual winner
            nextMatch.participant1Id = completedMatch.winnerId;
            console.log(`✅ Replaced TBD placeholder with winner: ${completedMatch.winnerId}`);
        } else if (nextMatch.participant2Id && tbdPattern.test(nextMatch.participant2Id)) {
            // Replace TBD placeholder with actual winner
            nextMatch.participant2Id = completedMatch.winnerId;
            console.log(`✅ Replaced TBD placeholder with winner: ${completedMatch.winnerId}`);
        } else if (!nextMatch.participant1Id) {
            // No TBD placeholder, just assign to empty slot
            nextMatch.participant1Id = completedMatch.winnerId;
            console.log(`✅ Assigned winner to participant1: ${completedMatch.winnerId}`);
        } else if (!nextMatch.participant2Id) {
            // No TBD placeholder, just assign to empty slot
            nextMatch.participant2Id = completedMatch.winnerId;
            console.log(`✅ Assigned winner to participant2: ${completedMatch.winnerId}`);
        }
        
        console.log(`Next match after progression: ${nextMatch.participant1Id} vs ${nextMatch.participant2Id}`);
        
        // Update match status if both participants are now assigned
        if (nextMatch.participant1Id && nextMatch.participant2Id) {
            nextMatch.status = 'PENDING';
            console.log(`✅ Match ${nextMatch.id} is now ready (PENDING)`);
        }
        
        console.log(`✅ Winner ${completedMatch.winnerId} advanced to match ${nextMatch.id}`);
    } else {
        console.log(`🏆 Tournament completed! Winner: ${completedMatch.winnerId}`);
        
        // Update tournament status to completed
        transaction.update(tournamentRef, {
            status: 'completed',
            winner: completedMatch.winnerId,
            completedAt: admin.firestore.Timestamp.now()
        });
    }
}

/**
 * Handle double elimination bracket progression
 * @param {Object} transaction - Firestore transaction
 * @param {Object} tournament - Tournament data
 * @param {Object} completedMatch - Completed match data
 * @param {Object} tournamentRef - Tournament document reference
 */
async function handleDoubleEliminationProgression(transaction, tournament, completedMatch, tournamentRef) {
    console.log(`Handling double elimination progression for match ${completedMatch.id}`);
    
    // Handle winner progression
    const winnerNextMatch = findNextMatch(tournament.bracketData, completedMatch, 'winner');
    if (winnerNextMatch) {
        console.log(`Found winner next match: ${winnerNextMatch.id}`);
        console.log(`Winner next match before: ${winnerNextMatch.participant1Id} vs ${winnerNextMatch.participant2Id}`);
        
        // Check for TBD placeholders for winner
        const winnerTbdPattern = new RegExp(`TBD_Winner_${completedMatch.id}`);
        
        if (winnerNextMatch.participant1Id && winnerTbdPattern.test(winnerNextMatch.participant1Id)) {
            winnerNextMatch.participant1Id = completedMatch.winnerId;
            console.log(`✅ Replaced winner TBD placeholder with: ${completedMatch.winnerId}`);
        } else if (winnerNextMatch.participant2Id && winnerTbdPattern.test(winnerNextMatch.participant2Id)) {
            winnerNextMatch.participant2Id = completedMatch.winnerId;
            console.log(`✅ Replaced winner TBD placeholder with: ${completedMatch.winnerId}`);
        } else if (!winnerNextMatch.participant1Id) {
            winnerNextMatch.participant1Id = completedMatch.winnerId;
            console.log(`✅ Assigned winner to participant1: ${completedMatch.winnerId}`);
        } else if (!winnerNextMatch.participant2Id) {
            winnerNextMatch.participant2Id = completedMatch.winnerId;
            console.log(`✅ Assigned winner to participant2: ${completedMatch.winnerId}`);
        }
        
        console.log(`Winner next match after: ${winnerNextMatch.participant1Id} vs ${winnerNextMatch.participant2Id}`);
        
        if (winnerNextMatch.participant1Id && winnerNextMatch.participant2Id) {
            winnerNextMatch.status = 'PENDING';
            console.log(`✅ Winner match ${winnerNextMatch.id} is now ready (PENDING)`);
        }
    }
    
    // Handle loser progression (for double elimination)
    const loserNextMatch = findNextMatch(tournament.bracketData, completedMatch, 'loser');
    if (loserNextMatch) {
        console.log(`Found loser next match: ${loserNextMatch.id}`);
        console.log(`Loser next match before: ${loserNextMatch.participant1Id} vs ${loserNextMatch.participant2Id}`);
        
        // Check for TBD placeholders for loser
        const loserTbdPattern = new RegExp(`TBD_Loser_${completedMatch.id}`);
        
        if (loserNextMatch.participant1Id && loserTbdPattern.test(loserNextMatch.participant1Id)) {
            loserNextMatch.participant1Id = completedMatch.loserId;
            console.log(`✅ Replaced loser TBD placeholder with: ${completedMatch.loserId}`);
        } else if (loserNextMatch.participant2Id && loserTbdPattern.test(loserNextMatch.participant2Id)) {
            loserNextMatch.participant2Id = completedMatch.loserId;
            console.log(`✅ Replaced loser TBD placeholder with: ${completedMatch.loserId}`);
        } else if (!loserNextMatch.participant1Id) {
            loserNextMatch.participant1Id = completedMatch.loserId;
            console.log(`✅ Assigned loser to participant1: ${completedMatch.loserId}`);
        } else if (!loserNextMatch.participant2Id) {
            loserNextMatch.participant2Id = completedMatch.loserId;
            console.log(`✅ Assigned loser to participant2: ${completedMatch.loserId}`);
        }
        
        console.log(`Loser next match after: ${loserNextMatch.participant1Id} vs ${loserNextMatch.participant2Id}`);
        
        if (loserNextMatch.participant1Id && loserNextMatch.participant2Id) {
            loserNextMatch.status = 'PENDING';
            console.log(`✅ Loser match ${loserNextMatch.id} is now ready (PENDING)`);
        }
    }
    
    // Check if tournament is completed - only if this is the Grand Final
    if (completedMatch.identifier === "Grand Final") {
        console.log(`🏆 Tournament completed! Winner: ${completedMatch.winnerId}`);
        
        transaction.update(tournamentRef, {
            status: 'completed',
            winner: completedMatch.winnerId,
            completedAt: admin.firestore.Timestamp.now()
        });
    } else if (!winnerNextMatch && !loserNextMatch) {
        // Log warning if no next matches found but it's not the grand final
        console.warn(`⚠️ No next matches found for match ${completedMatch.id}, but tournament should not be completed yet`);
    }
}

/**
 * Handle round robin bracket progression
 * @param {Object} transaction - Firestore transaction
 * @param {Object} tournament - Tournament data
 * @param {Object} completedMatch - Completed match data
 * @param {Object} tournamentRef - Tournament document reference
 */
async function handleRoundRobinProgression(transaction, tournament, completedMatch, tournamentRef) {
    console.log(`Handling round robin progression for match ${completedMatch.id}`);
    
    // For round robin, we need to check if all matches are completed
    const allMatches = tournament.bracketData.rounds.flatMap(round => round.matches);
    const completedMatches = allMatches.filter(match => match.status === 'completed');
    
    if (completedMatches.length === allMatches.length) {
        // All matches completed, determine winner based on points
        const standings = calculateRoundRobinStandings(tournament.bracketData.participants, allMatches);
        const winner = standings[0]; // First place is the winner
        
        console.log(`🏆 Round robin tournament completed! Winner: ${winner.id}`);
        
        transaction.update(tournamentRef, {
            status: 'completed',
            winner: winner.id,
            standings: standings,
            completedAt: admin.firestore.Timestamp.now()
        });
    }
}

/**
 * Find the next match for a participant (winner or loser)
 * @param {Object} bracketData - Bracket data
 * @param {Object} completedMatch - Completed match data
 * @param {string} type - 'winner' or 'loser'
 * @returns {Object|null} Next match or null if not found
 */
function findNextMatch(bracketData, completedMatch, type) {
    const participantId = type === 'winner' ? completedMatch.winnerId : completedMatch.loserId;
    const nextMatchId = type === 'winner' ? completedMatch.nextMatchId : completedMatch.nextLoserMatchId;
    
    if (!nextMatchId) {
        return null;
    }
    
    return bracketData.matchesById[nextMatchId];
}

/**
 * Calculate round robin standings
 * @param {Array} participants - Tournament participants
 * @param {Array} matches - All tournament matches
 * @returns {Array} Standings sorted by points
 */
function calculateRoundRobinStandings(participants, matches) {
    const standings = participants.map(participant => ({
        id: participant.id,
        name: participant.name,
        wins: 0,
        losses: 0,
        points: 0
    }));
    
    // Calculate wins and losses
    matches.forEach(match => {
        if (match.status === 'completed' && match.winnerId) {
            const winner = standings.find(p => p.id === match.winnerId);
            const loser = standings.find(p => p.id === match.loserId);
            
            if (winner) winner.wins++;
            if (loser) loser.losses++;
        }
    });
    
    // Calculate points (3 for win, 1 for loss, 0 for no show)
    standings.forEach(participant => {
        participant.points = participant.wins * 3 + participant.losses * 1;
    });
    
    // Sort by points (descending), then by wins (descending)
    return standings.sort((a, b) => {
        if (b.points !== a.points) {
            return b.points - a.points;
        }
        return b.wins - a.wins;
    });
}

module.exports = {
    handleSingleEliminationProgression,
    handleDoubleEliminationProgression,
    handleRoundRobinProgression
}; 