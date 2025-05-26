import { doc, updateDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';

// Use the global Firebase instance
const db = window.db;

/**
 * Updates a match with the result and handles bracket progression
 * @param {string} tournamentId - The ID of the tournament
 * @param {string} matchId - The ID of the match to update
 * @param {Object} result - The match result
 * @param {string} result.winnerId - The ID of the winning participant
 * @param {Object} result.score - The match score
 * @param {number} result.score.participant1 - Score for participant 1
 * @param {number} result.score.participant2 - Score for participant 2
 */
export const updateMatchResult = async (tournamentId, matchId, result) => {
    try {
        // Get tournament and match data
        const tournamentRef = doc(db, 'tournaments', tournamentId);
        const tournamentDoc = await getDoc(tournamentRef);
        const tournament = tournamentDoc.data();

        const matchRef = doc(db, 'tournaments', tournamentId, 'matches', matchId);
        const matchDoc = await getDoc(matchRef);
        const match = matchDoc.data();

        // Update match with result
        await updateDoc(matchRef, {
            status: 'completed',
            winnerId: result.winnerId,
            loserId: result.winnerId === match.participant1Id ? match.participant2Id : match.participant1Id,
            score: result.score,
            completedAt: new Date().toISOString()
        });

        // Handle bracket progression based on tournament format
        switch (tournament.format) {
            case 'single-elimination':
                await handleSingleEliminationProgression(tournamentId, match);
                break;
            case 'double-elimination':
                await handleDoubleEliminationProgression(tournamentId, match);
                break;
            case 'round-robin':
                await handleRoundRobinProgression(tournamentId, match);
                break;
        }

        return { success: true };
    } catch (error) {
        console.error('Error updating match result:', error);
        throw error;
    }
};

/**
 * Handles progression for single elimination brackets
 */
const handleSingleEliminationProgression = async (tournamentId, completedMatch) => {
    const matchesRef = collection(db, 'tournaments', tournamentId, 'matches');
    const matchesQuery = query(matchesRef, where('status', '==', 'pending'));
    const matchesSnapshot = await getDocs(matchesQuery);
    const pendingMatches = matchesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Find the next match that needs to be updated
    const nextMatch = pendingMatches.find(match => 
        match.participant1Id === completedMatch.id || 
        match.participant2Id === completedMatch.id
    );

    if (nextMatch) {
        const nextMatchRef = doc(db, 'tournaments', tournamentId, 'matches', nextMatch.id);
        
        // Update the next match with the winner
        if (nextMatch.participant1Id === completedMatch.id) {
            await updateDoc(nextMatchRef, {
                participant1Id: completedMatch.winnerId
            });
        } else {
            await updateDoc(nextMatchRef, {
                participant2Id: completedMatch.winnerId
            });
        }

        // Check if both participants are now set
        const updatedNextMatch = await getDoc(nextMatchRef);
        const nextMatchData = updatedNextMatch.data();
        
        if (nextMatchData.participant1Id && nextMatchData.participant2Id) {
            await updateDoc(nextMatchRef, {
                status: 'ready'
            });
        }
    }
};

/**
 * Handles progression for double elimination brackets
 */
const handleDoubleEliminationProgression = async (tournamentId, completedMatch) => {
    const matchesRef = collection(db, 'tournaments', tournamentId, 'matches');
    const matchesQuery = query(matchesRef, where('status', '==', 'pending'));
    const matchesSnapshot = await getDocs(matchesQuery);
    const pendingMatches = matchesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Handle winner's bracket progression
    if (completedMatch.isUpperBracket) {
        const nextUpperMatch = pendingMatches.find(match => 
            match.isUpperBracket && 
            (match.participant1Id === completedMatch.id || match.participant2Id === completedMatch.id)
        );

        if (nextUpperMatch) {
            const nextMatchRef = doc(db, 'tournaments', tournamentId, 'matches', nextUpperMatch.id);
            if (nextUpperMatch.participant1Id === completedMatch.id) {
                await updateDoc(nextMatchRef, {
                    participant1Id: completedMatch.winnerId
                });
            } else {
                await updateDoc(nextMatchRef, {
                    participant2Id: completedMatch.winnerId
                });
            }
        }

        // Handle loser's bracket progression
        const loserNextMatch = pendingMatches.find(match => 
            !match.isUpperBracket && 
            (match.participant1Id === completedMatch.id || match.participant2Id === completedMatch.id)
        );

        if (loserNextMatch) {
            const nextMatchRef = doc(db, 'tournaments', tournamentId, 'matches', loserNextMatch.id);
            if (loserNextMatch.participant1Id === completedMatch.id) {
                await updateDoc(nextMatchRef, {
                    participant1Id: completedMatch.loserId
                });
            } else {
                await updateDoc(nextMatchRef, {
                    participant2Id: completedMatch.loserId
                });
            }
        }
    } else {
        // Handle loser's bracket progression
        const nextLowerMatch = pendingMatches.find(match => 
            !match.isUpperBracket && 
            (match.participant1Id === completedMatch.id || match.participant2Id === completedMatch.id)
        );

        if (nextLowerMatch) {
            const nextMatchRef = doc(db, 'tournaments', tournamentId, 'matches', nextLowerMatch.id);
            if (nextLowerMatch.participant1Id === completedMatch.id) {
                await updateDoc(nextMatchRef, {
                    participant1Id: completedMatch.winnerId
                });
            } else {
                await updateDoc(nextMatchRef, {
                    participant2Id: completedMatch.winnerId
                });
            }
        }
    }

    // Update match status to ready if both participants are set
    for (const match of pendingMatches) {
        if (match.participant1Id && match.participant2Id) {
            const matchRef = doc(db, 'tournaments', tournamentId, 'matches', match.id);
            await updateDoc(matchRef, {
                status: 'ready'
            });
        }
    }
};

/**
 * Handles progression for round robin tournaments
 */
const handleRoundRobinProgression = async (tournamentId, completedMatch) => {
    // For round robin, we just need to check if all matches are completed
    const matchesRef = collection(db, 'tournaments', tournamentId, 'matches');
    const matchesQuery = query(matchesRef);
    const matchesSnapshot = await getDocs(matchesQuery);
    const allMatches = matchesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const allMatchesCompleted = allMatches.every(match => match.status === 'completed');
    
    if (allMatchesCompleted) {
        // Update tournament status to completed
        const tournamentRef = doc(db, 'tournaments', tournamentId);
        await updateDoc(tournamentRef, {
            status: 'completed',
            completedAt: new Date().toISOString()
        });
    }
};

/**
 * Resolves a disputed match
 */
export const resolveDisputedMatch = async (tournamentId, matchId, resolution) => {
    try {
        const matchRef = doc(db, 'tournaments', tournamentId, 'matches', matchId);
        await updateDoc(matchRef, {
            status: 'completed',
            winnerId: resolution.winnerId,
            loserId: resolution.winnerId === resolution.participant1Id ? resolution.participant2Id : resolution.participant1Id,
            score: resolution.score,
            resolvedBy: resolution.resolvedBy,
            resolvedAt: new Date().toISOString()
        });

        // Handle bracket progression after resolution
        const matchDoc = await getDoc(matchRef);
        const match = matchDoc.data();
        
        switch (resolution.tournamentFormat) {
            case 'single-elimination':
                await handleSingleEliminationProgression(tournamentId, match);
                break;
            case 'double-elimination':
                await handleDoubleEliminationProgression(tournamentId, match);
                break;
            case 'round-robin':
                await handleRoundRobinProgression(tournamentId, match);
                break;
        }

        return { success: true };
    } catch (error) {
        console.error('Error resolving disputed match:', error);
        throw error;
    }
}; 