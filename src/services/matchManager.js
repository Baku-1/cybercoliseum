import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

// Get the Firebase instance
const getDb = () => {
    if (!window.app) {
        throw new Error('Firebase is not initialized. Please ensure Firebase is properly set up.');
    }
    return firebase.firestore();
};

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
        const db = getDb();
        
        // Get tournament data
        const tournamentRef = db.collection('tournaments').doc(tournamentId);
        const tournamentDoc = await tournamentRef.get();
        const tournament = tournamentDoc.data();

        if (!tournament || !tournament.bracketData) {
            throw new Error('Tournament or bracket data not found');
        }

        // Find the match in bracketData
        const match = tournament.bracketData.matchesById[matchId];
        if (!match) {
            throw new Error('Match not found in bracket data');
        }

        // Update match result
        match.status = 'completed';
        match.winnerId = result.winnerId;
        match.loserId = result.winnerId === match.participant1Id ? match.participant2Id : match.participant1Id;
        match.score = result.score;
        match.completedAt = new Date().toISOString();

        // Update the tournament document with the modified bracketData
        await tournamentRef.update({
            bracketData: tournament.bracketData
        });

        // Handle bracket progression based on tournament format
        switch (tournament.bracketData.format) {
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
    const db = getDb();
    const tournamentRef = db.collection('tournaments').doc(tournamentId);
    const tournamentDoc = await tournamentRef.get();
    const tournament = tournamentDoc.data();

    if (!tournament || !tournament.bracketData) {
        throw new Error('Tournament or bracket data not found');
    }

    const { matchesById } = tournament.bracketData;

    // Find the next match that needs to be updated
    const nextMatch = Object.values(matchesById).find(match => 
        match.status === 'pending' &&
        (match.participant1Id === completedMatch.id || match.participant2Id === completedMatch.id)
    );

    if (nextMatch) {
        // Update the next match with the winner
        if (nextMatch.participant1Id === completedMatch.id) {
            nextMatch.participant1Id = completedMatch.winnerId;
        } else {
            nextMatch.participant2Id = completedMatch.winnerId;
        }

        // Check if both participants are now set
        if (nextMatch.participant1Id && nextMatch.participant2Id) {
            nextMatch.status = 'ready';
        }

        // Update the tournament document with the modified bracketData
        await tournamentRef.update({
            bracketData: tournament.bracketData
        });
    }
};

/**
 * Handles progression for double elimination brackets
 */
const handleDoubleEliminationProgression = async (tournamentId, completedMatch) => {
    const db = getDb();
    const tournamentRef = db.collection('tournaments').doc(tournamentId);
    const tournamentDoc = await tournamentRef.get();
    const tournament = tournamentDoc.data();

    if (!tournament || !tournament.bracketData) {
        throw new Error('Tournament or bracket data not found');
    }

    const { matchesById } = tournament.bracketData;

    // Handle winner's bracket progression
    if (completedMatch.isUpperBracket) {
        const nextUpperMatch = Object.values(matchesById).find(match => 
            match.isUpperBracket && 
            match.status === 'pending' &&
            (match.participant1Id === completedMatch.id || match.participant2Id === completedMatch.id)
        );

        if (nextUpperMatch) {
            if (nextUpperMatch.participant1Id === completedMatch.id) {
                nextUpperMatch.participant1Id = completedMatch.winnerId;
            } else {
                nextUpperMatch.participant2Id = completedMatch.winnerId;
            }
        }

        // Handle loser's bracket progression
        const loserNextMatch = Object.values(matchesById).find(match => 
            !match.isUpperBracket && 
            match.status === 'pending' &&
            (match.participant1Id === completedMatch.id || match.participant2Id === completedMatch.id)
        );

        if (loserNextMatch) {
            if (loserNextMatch.participant1Id === completedMatch.id) {
                loserNextMatch.participant1Id = completedMatch.loserId;
            } else {
                loserNextMatch.participant2Id = completedMatch.loserId;
            }
        }
    } else {
        // Handle loser's bracket progression
        const nextLowerMatch = Object.values(matchesById).find(match => 
            !match.isUpperBracket && 
            match.status === 'pending' &&
            (match.participant1Id === completedMatch.id || match.participant2Id === completedMatch.id)
        );

        if (nextLowerMatch) {
            if (nextLowerMatch.participant1Id === completedMatch.id) {
                nextLowerMatch.participant1Id = completedMatch.winnerId;
            } else {
                nextLowerMatch.participant2Id = completedMatch.winnerId;
            }
        }
    }

    // Update match status to ready if both participants are set
    Object.values(matchesById).forEach(match => {
        if (match.status === 'pending' && match.participant1Id && match.participant2Id) {
            match.status = 'ready';
        }
    });

    // Update the tournament document with the modified bracketData
    await tournamentRef.update({
        bracketData: tournament.bracketData
    });
};

/**
 * Handles progression for round robin tournaments
 */
const handleRoundRobinProgression = async (tournamentId, completedMatch) => {
    const db = getDb();
    const tournamentRef = db.collection('tournaments').doc(tournamentId);
    const tournamentDoc = await tournamentRef.get();
    const tournament = tournamentDoc.data();

    if (!tournament || !tournament.bracketData) {
        throw new Error('Tournament or bracket data not found');
    }

    const { matchesById } = tournament.bracketData;

    // Check if all matches are completed
    const allMatchesCompleted = Object.values(matchesById).every(match => match.status === 'completed');
    
    if (allMatchesCompleted) {
        // Update tournament status to completed
        await tournamentRef.update({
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
        const db = getDb();
        const tournamentRef = db.collection('tournaments').doc(tournamentId);
        const tournamentDoc = await tournamentRef.get();
        const tournament = tournamentDoc.data();

        if (!tournament || !tournament.bracketData) {
            throw new Error('Tournament or bracket data not found');
        }

        const match = tournament.bracketData.matchesById[matchId];
        if (!match) {
            throw new Error('Match not found in bracket data');
        }

        // Update match with resolution
        match.status = 'completed';
        match.winnerId = resolution.winnerId;
        match.loserId = resolution.winnerId === resolution.participant1Id ? resolution.participant2Id : resolution.participant1Id;
        match.score = resolution.score;
        match.resolvedBy = resolution.resolvedBy;
        match.resolvedAt = new Date().toISOString();

        // Update the tournament document with the modified bracketData
        await tournamentRef.update({
            bracketData: tournament.bracketData
        });

        // Handle bracket progression after resolution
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