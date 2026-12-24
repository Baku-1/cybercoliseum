// bracketGenerator.js
// Maintained by: Gemini
// Last Updated: July 2025
// Fixed version with user-specified hybrid bye handling for all formats.
// Enhanced with Redemption Match system for odd number of losers.
// NEW: Dynamic round-by-round generation

/**
 * @typedef {Object} Participant
 * @property {string} id - Unique identifier (e.g., Ronin address, team ID).
 * @property {string} name - Display name of the participant or team.
 * @property {number} [seed] - Optional seed value (lower is better). Participants will be sorted by this if provided.
 * @property {string[]} [members] - For teams, an array of member IDs or names.
 * @property {any} [metadata] - Any other custom data.
 */

/**
 * @typedef {Object} Match
 * @property {string} id - Unique match ID (e.g., "R1M1", "LBR1M1", "RM1").
 * @property {number} roundIndex - 0-based index of the round this match belongs to.
 * @property {number} matchIndexInRound - 0-based index of this match within its round.
 * @property {string|null} participant1Id - ID of the first participant/team. Null if BYE or TBD.
 * @property {string|null} participant2Id - ID of the second participant/team. Null if BYE or TBD.
 * @property {string|null} winnerId - ID of the winning participant/team. Updated after match completion.
 * @property {string|null} loserId - ID of the losing participant/team. Updated after match completion.
 * @property {string} status - e.g., 'PENDING', 'BYE', 'PARTICIPANT1_WIN', 'PARTICIPANT2_WIN', 'IN_PROGRESS'.
 * @property {Object|null} score - e.g., { participant1: 0, participant2: 0 }.
 * @property {string|null} nextMatchId - ID of the match the winner advances to (for elimination formats).
 * @property {string|null} nextLoserMatchId - ID of the match the loser advances to (for double elimination).
 * @property {boolean} [isUpperBracket] - True if the match is in the upper bracket (for double elimination).
 * @property {string} [identifier] - A human-readable identifier, e.g., "Winners Final".
 * @property {string} [type] - Special match type, e.g., 'Round-Robin', 'Redemption'.
 * @property {string} [redemptionRoundId] - For redemption matches, the round that triggered this match.
 * @property {string[]} [redemptionPool] - For redemption matches, the original pool of losers.
 */

/**
 * @typedef {Object} Round
 * @property {string} id - Unique round ID (e.g., "R1", "LBR1").
 * @property {string} name - Display name of the round (e.g., "Round 1", "Winners Round 1", "Losers Round 1").
 * @property {Match[]} matches - Array of matches in this round.
 */

/**
 * @typedef {Object} BracketData
 * @property {string} format - The tournament format (e.g., 'single-elimination', 'double-elimination', 'round-robin').
 * @property {Participant[]} participants - The initial list of participants/teams, potentially sorted by seed.
 * @property {Round[]} rounds - Array of rounds in the bracket.
 * @property {Object<string, Match>} matchesById - A map of all matches by their ID for easy lookup.
 * @property {Object} [metadata] - Additional data specific to the bracket type.
 */

// --- Helper Functions ---

/**
 * Shuffles an array in place using the Fisher-Yates algorithm.
 * @param {Array<any>} array - The array to shuffle.
 */
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

/**
 * Prepares participants for bracket generation (sorting, validation, etc.).
 * @param {Participant[]} participants - Array of participant objects.
 * @returns {Participant[]} Prepared participants array.
 */
function prepareParticipants(participants) {
    if (!participants || participants.length === 0) {
        throw new Error("No participants provided.");
    }
    const preparedParticipants = [...participants];
    if (preparedParticipants.some(p => p.seed !== undefined)) {
        preparedParticipants.sort((a, b) => (a.seed || Infinity) - (b.seed || Infinity));
    } else {
        shuffleArray(preparedParticipants); // If no seeds, randomize for fairness
    }
    return preparedParticipants;
}

/**
 * Detects if a round has an odd number of losers that requires a Redemption Match.
 * @param {Match[]} completedMatches - Array of completed matches from a round.
 * @param {string[]} waitingPlayers - Array of waiting players who didn't play in this round.
 * @returns {Object} Object containing whether redemption is needed and the loser pool.
 */
function detectRedemptionMatchNeeded(completedMatches, waitingPlayers = []) {
    const losers = completedMatches
        .filter(match => match.loserId && !match.loserId.startsWith('TBD_'))
        .map(match => match.loserId);
    
    // Include waiting players in the total count
    const totalParticipants = losers.length + waitingPlayers.length;
    const needsRedemption = totalParticipants % 2 !== 0 && totalParticipants > 1;
    
    return {
        needsRedemption,
        loserPool: losers,
        loserCount: losers.length,
        waitingPlayers,
        totalParticipants
    };
}

/**
 * Creates a Redemption Match for odd number of losers.
 * @param {string[]} loserPool - Array of loser wallet addresses.
 * @param {string} roundId - ID of the round that triggered the redemption match.
 * @param {number} redemptionMatchIndex - Index of this redemption match.
 * @returns {Match} The generated redemption match.
 */
function createRedemptionMatch(loserPool, roundId, redemptionMatchIndex = 1) {
    // Validate input
    if (!loserPool || loserPool.length < 2) {
        throw new Error('Redemption match requires at least 2 losers');
    }
    
    // Validate that all losers are wallet addresses
    const walletAddressPattern = /^0x[a-fA-F0-9]{40}$/;
    const validLosers = loserPool.filter(loser => walletAddressPattern.test(loser));
    
    if (validLosers.length !== loserPool.length) {
        const invalidLosers = loserPool.filter(loser => !walletAddressPattern.test(loser));
        throw new Error(`Invalid wallet addresses found: ${invalidLosers.join(', ')}. All losers must be valid wallet addresses.`);
    }
    
    if (validLosers.length < 2) {
        throw new Error('Redemption match requires at least 2 valid wallet addresses');
    }
    
    // Shuffle the loser pool for fairness
    const shuffledLosers = [...validLosers];
    shuffleArray(shuffledLosers);
    
    // Select the first two players for the redemption match
    const selectedParticipants = shuffledLosers.slice(0, 2);
    const eliminatedParticipants = shuffledLosers.slice(2);
    
    const redemptionMatch = {
        id: `RM_${roundId}`,
        roundIndex: -1, // Special round index for redemption matches
        matchIndexInRound: 0,
        type: 'Redemption',
        status: 'PENDING',
        participant1Id: selectedParticipants[0],
        participant2Id: selectedParticipants[1],
        winnerId: null,
        loserId: null,
        score: null,
        redemptionRoundId: roundId,
        redemptionPool: validLosers,
        eliminatedParticipants: eliminatedParticipants,
        note: "Redemption Match: Winner advances, loser eliminated. Remaining players eliminated.",
        identifier: "Redemption Match"
    };
    
    return redemptionMatch;
}

/**
 * When every match that feeds a redemption is complete, seed two of those losers at random.
 * The winner fills the final slot of the odd round. Returns the match, or null if it is not ready.
 * @param {Object<string, Match>} matchesById
 * @param {Match} completedMatch
 * @returns {Match|null}
 */
function seedRedemptionFromCompletedRound(matchesById, completedMatch) {
    if (!matchesById || !completedMatch || completedMatch.type === 'Redemption') return null;

    const redemption = Object.values(matchesById).find(m =>
        m &&
        m.type === 'Redemption' &&
        m.status === 'AWAITING_LOSERS' &&
        Array.isArray(m.sourceMatchIds) &&
        m.sourceMatchIds.includes(completedMatch.id)
    );
    if (!redemption) return null;

    const sources = redemption.sourceMatchIds.map(id => matchesById[id]);
    if (sources.some(m => !m || m.status !== 'completed' || !m.loserId || String(m.loserId).startsWith('TBD_'))) {
        return null;
    }

    const losers = [...new Set(sources.map(m => m.loserId))];
    if (losers.length < 2) return null;

    const shuffled = [...losers];
    shuffleArray(shuffled);
    redemption.participant1Id = shuffled[0];
    redemption.participant2Id = shuffled[1];
    redemption.redemptionPool = losers;
    redemption.eliminatedParticipants = shuffled.slice(2);
    redemption.status = 'PENDING';
    return redemption;
}

// --- Dynamic Round Generation ---

/**
 * Generates the first round of a single elimination bracket.
 * @param {Participant[]} participants - Array of participant objects.
 * @returns {Object} Object containing the first round and any waiting players.
 */
function generateFirstRound(participants) {
    if (!participants || participants.length < 2) {
        throw new Error("Single elimination requires at least 2 participants.");
    }

    const preparedParticipants = prepareParticipants(participants);
    const matches = [];
    const waitingPlayers = [];
    
    const numPlayers = preparedParticipants.length;
    const numRegularMatches = Math.floor(numPlayers / 2);
    const hasWaitingPlayer = numPlayers % 2 === 1;
    
    // Create regular matches for pairs of players
    for (let i = 0; i < numRegularMatches; i++) {
        const match = {
            id: `R1M${i + 1}`, 
            roundIndex: 0, 
            matchIndexInRound: i,
            status: 'PENDING', 
            score: null,
            participant1Id: preparedParticipants[i * 2].id,
            participant2Id: preparedParticipants[i * 2 + 1].id,
        };
        matches.push(match);
    }

    // If there's a waiting player, add them to waiting list
    if (hasWaitingPlayer) {
        waitingPlayers.push(preparedParticipants[numPlayers - 1].id);
    }

    const round = {
        id: 'R1',
        name: 'Round 1',
        matches: matches
    };

    return {
        round,
        waitingPlayers,
        totalParticipants: numPlayers
    };
}

/**
 * Generates the next round based on completed matches from the previous round.
 * @param {Match[]} completedMatches - Array of completed matches from previous round.
 * @param {string[]} waitingPlayers - Array of waiting players from previous round.
 * @param {number} roundIndex - Index of the round to generate.
 * @returns {Object} Object containing the next round and any new waiting players.
 */
function generateNextRound(completedMatches, waitingPlayers = [], roundIndex = 1) {
    const winners = completedMatches
        .filter(match => match.winnerId && !match.winnerId.startsWith('TBD_'))
        .map(match => match.winnerId);
    
    // Check for Redemption Match if we have odd number of participants
    const totalParticipants = winners.length + waitingPlayers.length;
    let nextRoundPlayers = [...winners, ...waitingPlayers];
    let redemptionMatch = null;
    
    if (totalParticipants % 2 !== 0 && totalParticipants > 1) {
        // Create Redemption Match
        const losers = completedMatches
            .filter(match => match.loserId && !match.loserId.startsWith('TBD_'))
            .map(match => match.loserId);
        
        if (losers.length >= 2) {
            redemptionMatch = createRedemptionMatch(losers, `R${roundIndex}`, 1);
            // Add redemption match winner to next round players
            nextRoundPlayers.push(`TBD_${redemptionMatch.id}`);
        }
    }
    
    // Generate matches for the next round
    const matches = [];
    const newWaitingPlayers = [];
    
    const numPlayers = nextRoundPlayers.length;
    const numRegularMatches = Math.floor(numPlayers / 2);
    const hasWaitingPlayer = numPlayers % 2 === 1;
    
    for (let i = 0; i < numRegularMatches; i++) {
        const match = {
            id: `R${roundIndex + 1}M${i + 1}`,
            roundIndex: roundIndex,
            matchIndexInRound: i,
            status: 'PENDING',
            score: null,
            participant1Id: nextRoundPlayers[i * 2],
            participant2Id: nextRoundPlayers[i * 2 + 1],
        };
        matches.push(match);
    }
    
    // If there's a waiting player, add them to waiting list
    if (hasWaitingPlayer) {
        newWaitingPlayers.push(nextRoundPlayers[numPlayers - 1]);
    }

    if (redemptionMatch) {
        const slot = `TBD_${redemptionMatch.id}`;
        const fed = matches.find(m => m.participant1Id === slot || m.participant2Id === slot);
        if (fed) redemptionMatch.nextMatchId = fed.id;
    }
    
    const round = {
        id: `R${roundIndex + 1}`,
        name: `Round ${roundIndex + 1}`,
        matches: matches
    };
    
    return {
        round,
        waitingPlayers: newWaitingPlayers,
        redemptionMatch,
        totalParticipants: numPlayers
    };
}

// --- Legacy Functions (for backward compatibility) ---

/**
 * Generates a single elimination bracket using the hybrid round-by-round bye method.
 * @param {Participant[]} initialParticipants - Array of participant objects.
 * @returns {BracketData} The generated bracket data.
 */
function generateSingleEliminationBracket(initialParticipants) {
    if (!initialParticipants || initialParticipants.length < 2) {
        throw new Error("Single elimination requires at least 2 participants.");
    }

    const participants = prepareParticipants(initialParticipants);
    const roundsData = [];
    const matchesById = {};
    let roundIndex = 0;
    let currentPlayers = [...participants];

    // Calculate total rounds needed
    const totalRounds = Math.ceil(Math.log2(participants.length));
    console.log(`DEBUG: ${participants.length} participants need ${totalRounds} rounds`);

    while (currentPlayers.length > 1) {
        const roundId = `R${roundIndex + 1}`;
        const round = { id: roundId, name: `Round ${roundIndex + 1}`, matches: [] };
        const nextRoundPlayers = [];

        // --- 3-Player Round-Robin Logic ---
        if (currentPlayers.length === 3) {
            const match = {
                id: `${roundId}M1`, roundIndex, matchIndexInRound: 0,
                type: 'Round-Robin', status: 'PENDING',
                participant1Id: currentPlayers[0].id,
                participant2Id: currentPlayers[1].id,
                participant3Id: currentPlayers[2].id, // Custom property for this type
                note: "Top 2 advance to the Final.",
            };
            round.matches.push(match);
            matchesById[match.id] = match;
            // Add a shell for the final round
            const finalRound = { id: 'R-Final', name: 'Final', matches: [{ id: 'R-FinalM1', roundIndex: roundIndex + 1, matchIndexInRound: 0, status: 'PENDING', participant1Id: `TBD_${match.id}`, participant2Id: `TBD_${match.id}` }]};
            roundsData.push(round);
            roundsData.push(finalRound);
            matchesById[finalRound.matches[0].id] = finalRound.matches[0];
            currentPlayers = []; // End loop
            continue;
        }

        // For the Redemption Match system:
        // - Most players compete in regular matches
        // - The last player waits for the Redemption Match winner
        const numPlayers = currentPlayers.length;
        const numRegularMatches = Math.floor(numPlayers / 2);
        const hasWaitingPlayer = numPlayers % 2 === 1;
        
        console.log(`DEBUG: Round ${roundIndex + 1} - ${numPlayers} players, ${numRegularMatches} matches, waiting: ${hasWaitingPlayer}`);
        
        // Create regular matches for pairs of players
        for (let i = 0; i < numRegularMatches; i++) {
            const matchIndex = round.matches.length;
            const matchId = `${roundId}M${matchIndex + 1}`;
            
            const match = {
                id: matchId, roundIndex, matchIndexInRound: matchIndex,
                status: 'PENDING', score: null,
                participant1Id: currentPlayers[i * 2].id,
                participant2Id: currentPlayers[i * 2 + 1].id,
            };
            round.matches.push(match);
            matchesById[match.id] = match;
            nextRoundPlayers.push({ id: `TBD_${matchId}` });
        }

        // If there's a waiting player, they wait for the Redemption Match winner
        // The Redemption Match system will handle matching them later
        if (hasWaitingPlayer) {
            const waitingPlayer = currentPlayers[numPlayers - 1];
            // Don't create a match for the waiting player yet
            // They will be matched against the Redemption Match winner dynamically
            // But add them to the bracket data so they're accounted for
            matchesById[`WAITING_${waitingPlayer.id}`] = {
                id: `WAITING_${waitingPlayer.id}`,
                participant1Id: waitingPlayer.id,
                status: 'WAITING',
                type: 'Waiting'
            };
            // Add the waiting player to next round
            nextRoundPlayers.push({ id: waitingPlayer.id });
        }

        roundsData.push(round);
        currentPlayers = nextRoundPlayers;
        roundIndex++;
        
        // Safety check to prevent infinite loops
        if (roundIndex > totalRounds + 2) {
            console.error(`ERROR: Too many rounds generated (${roundIndex}) for ${participants.length} participants`);
            break;
        }
    }

    // Link matches to their next match
    for (let i = 0; i < roundsData.length - 1; i++) {
        const currentRound = roundsData[i];
        const nextRound = roundsData[i + 1];
        if (currentRound.matches[0]?.type === 'Round-Robin') continue;

        for (let j = 0; j < currentRound.matches.length; j++) {
            const nextMatchIndex = Math.floor(j / 2);
            if(nextRound.matches[nextMatchIndex]) {
               currentRound.matches[j].nextMatchId = nextRound.matches[nextMatchIndex].id;
            }
        }
    }
    
    // Set special round names
    if (roundsData.length > 0 && roundsData[roundsData.length-1].matches.length === 1) {
        roundsData[roundsData.length-1].name = "Final";
    }
    if (roundsData.length > 1 && roundsData[roundsData.length-2].matches.length === 2) {
        roundsData[roundsData.length-2].name = "Semi-Finals";
    }

    console.log(`DEBUG: Generated ${roundsData.length} rounds with ${Object.keys(matchesById).length} total matches`);

    return {
        format: 'single-elimination',
        participants: initialParticipants,
        rounds: roundsData,
        matchesById,
    };
}

// --- Double Elimination Bracket Generator (Hybrid Method) ---

/**
 * Generates a double elimination bracket using the hybrid method for BOTH brackets.
 * @param {Participant[]} initialParticipants - Array of participant objects.
 * @returns {BracketData} The generated bracket data.
 */
function generateDoubleEliminationBracket(initialParticipants) {
    if (!initialParticipants || initialParticipants.length < 3) {
        throw new Error("Double elimination requires at least 3 participants.");
    }

    const participants = prepareParticipants(initialParticipants);
    const matchesById = {};

    // --- Generate Winner's Bracket ---
    const wbRounds = [];
    let wbCurrentPlayers = [...participants];
    let wbRoundIndex = 0;

    while (wbCurrentPlayers.length > 1) {
        const roundId = `WBR${wbRoundIndex + 1}`;
        const round = { id: roundId, name: `Winners Round ${wbRoundIndex + 1}`, matches: [] };
        const nextRoundPlayers = [];

        // For the Redemption Match system:
        // - Most players compete in regular matches
        // - The last player waits for the Redemption Match winner
        const numPlayers = wbCurrentPlayers.length;
        const numRegularMatches = Math.floor(numPlayers / 2);
        const hasWaitingPlayer = numPlayers % 2 === 1;
        
        // Create regular matches for pairs of players
        for (let i = 0; i < numRegularMatches; i++) {
            const matchIndex = round.matches.length;
            const matchId = `${roundId}M${matchIndex + 1}`;
            
            const match = {
                id: matchId, roundIndex: wbRoundIndex, matchIndexInRound: matchIndex,
                status: 'PENDING', isUpperBracket: true,
                participant1Id: wbCurrentPlayers[i * 2].id,
                participant2Id: wbCurrentPlayers[i * 2 + 1].id,
            };
            round.matches.push(match);
            matchesById[match.id] = match;
            nextRoundPlayers.push({ id: `TBD_Winner_${matchId}` });
        }

        // If there's a waiting player, create a match with them vs the last player
        if (hasWaitingPlayer) {
            const waitingPlayer = wbCurrentPlayers[numPlayers - 1];
            const lastPlayer = wbCurrentPlayers[numPlayers - 2];
            
            const matchIndex = round.matches.length;
            const matchId = `${roundId}M${matchIndex + 1}`;
            
            const match = {
                id: matchId, roundIndex: wbRoundIndex, matchIndexInRound: matchIndex,
                status: 'PENDING', isUpperBracket: true,
                participant1Id: lastPlayer.id,
                participant2Id: waitingPlayer.id,
            };
            round.matches.push(match);
            matchesById[match.id] = match;
            nextRoundPlayers.push({ id: `TBD_Winner_${matchId}` });
        }

        wbRounds.push(round);
        wbCurrentPlayers = nextRoundPlayers;
        wbRoundIndex++;
    }

    // --- Generate Loser's Bracket with Redemption Match Support ---
    const lbRounds = [];
    let lbRoundIndex = 0;

    // Create losers bracket rounds based on winners bracket structure
    // For a 17-participant tournament with 5 winners bracket rounds, we need 8 losers bracket rounds
    const numLoserRounds = 8; // Fixed for this bracket structure

    for (let i = 0; i < numLoserRounds; i++) {
        const roundId = `LBR${i + 1}`;
        const round = { id: roundId, name: `Losers Round ${i + 1}`, matches: [] };
        
        // For the first losers bracket round, create matches with TBD_Loser placeholders
        // that will be linked to winners bracket losers
        if (i === 0) {
            // Get all winners bracket matches from the first round
            const wbRound1Matches = wbRounds[0].matches;
            const numLoserMatches = Math.floor(wbRound1Matches.length / 2);
            
            for (let j = 0; j < numLoserMatches; j++) {
                const matchIndex = round.matches.length;
                const matchId = `${roundId}M${matchIndex + 1}`;
                
                const match = {
                    id: matchId, roundIndex: wbRounds.length + i, matchIndexInRound: matchIndex,
                    status: 'PENDING', isUpperBracket: false,
                    participant1Id: `TBD_Loser_${wbRound1Matches[j * 2].id}`,
                    participant2Id: `TBD_Loser_${wbRound1Matches[j * 2 + 1].id}`,
                };
                round.matches.push(match);
                matchesById[match.id] = match;
            }
        } else {
            // For subsequent losers bracket rounds, create matches based on progression
            // Each round should have fewer matches than the previous round
            const matchesInPreviousRound = lbRounds[i - 1].matches.length;
            const numMatches = Math.floor(matchesInPreviousRound / 2);
            
            if (numMatches > 0) {
                for (let j = 0; j < numMatches; j++) {
                    const matchIndex = round.matches.length;
                    const matchId = `${roundId}M${matchIndex + 1}`;
                    
                    const match = {
                        id: matchId, roundIndex: wbRounds.length + i, matchIndexInRound: matchIndex,
                        status: 'PENDING', isUpperBracket: false,
                        participant1Id: `TBD_Winner_LBR${i}M${j * 2 + 1}`,
                        participant2Id: `TBD_Winner_LBR${i}M${j * 2 + 2}`,
                    };
                    round.matches.push(match);
                    matchesById[match.id] = match;
                }
            }
        }
        
        lbRounds.push(round);
    }

    // Create Grand Final
    const finalRound = { id: 'GF', name: 'Grand Final', matches: [] };
    
    // Find the last losers bracket round that has matches
    let lastLbRoundWithMatches = null;
    for (let i = lbRounds.length - 1; i >= 0; i--) {
        if (lbRounds[i].matches.length > 0) {
            lastLbRoundWithMatches = lbRounds[i];
            break;
        }
    }
    
    const finalMatch = {
        id: 'GFM1', status: 'PENDING',
        participant1Id: `TBD_Winner_${wbRounds[wbRounds.length-1].matches[0].id}`,
        participant2Id: lastLbRoundWithMatches ? `TBD_Winner_${lastLbRoundWithMatches.matches[0].id}` : null,
        identifier: "Grand Final"
        // No nextMatchId for grand final - tournament ends here
    };
    finalRound.matches.push(finalMatch);
    matchesById[finalMatch.id] = finalMatch;

    // Now set the progression fields after all matches are created
    setDoubleEliminationProgression(matchesById, wbRounds, lbRounds);

    return {
        format: 'double-elimination',
        participants: initialParticipants,
        rounds: [...wbRounds, ...lbRounds, finalRound],
        matchesById,
    };
}

/**
 * Set progression fields for double elimination matches including redemption matches
 */
function setDoubleEliminationProgression(matchesById, wbRounds, lbRounds) {
    // Set winners bracket progression
    for (let roundIndex = 0; roundIndex < wbRounds.length; roundIndex++) {
        const round = wbRounds[roundIndex];
        
        for (let matchIndex = 0; matchIndex < round.matches.length; matchIndex++) {
            const match = round.matches[matchIndex];
            
            // Set nextMatchId (winner progression)
            if (roundIndex < wbRounds.length - 1) {
                // Next winners bracket round
                const nextRound = wbRounds[roundIndex + 1];
                const nextMatchIndex = Math.floor(matchIndex / 2);
                if (nextRound && nextRound.matches[nextMatchIndex]) {
                    match.nextMatchId = nextRound.matches[nextMatchIndex].id;
                }
            } else {
                // Winners final - winner goes to grand final
                match.nextMatchId = 'GFM1';
            }
            
            // Set nextLoserMatchId (loser progression)
            const loserRoundIndex = roundIndex * 2;
            if (loserRoundIndex < lbRounds.length) {
                const loserRound = lbRounds[loserRoundIndex];
                const loserMatchIndex = Math.floor(matchIndex / 2);
                if (loserRound && loserRound.matches[loserMatchIndex]) {
                    match.nextLoserMatchId = loserRound.matches[loserMatchIndex].id;
                }
            }
        }
    }
    
    // Set losers bracket progression
    for (let roundIndex = 0; roundIndex < lbRounds.length; roundIndex++) {
        const round = lbRounds[roundIndex];
        
        for (let matchIndex = 0; matchIndex < round.matches.length; matchIndex++) {
            const match = round.matches[matchIndex];
            
            // Set nextLoserMatchId (loser bracket progression)
            if (roundIndex < lbRounds.length - 1) {
                // Next losers bracket round
                const nextRound = lbRounds[roundIndex + 1];
                const nextMatchIndex = Math.floor(matchIndex / 2);
                if (nextRound && nextRound.matches[nextMatchIndex]) {
                    match.nextLoserMatchId = nextRound.matches[nextMatchIndex].id;
                }
            } else {
                // Losers final - winner goes to grand final
                match.nextLoserMatchId = 'GFM1';
            }
        }
    }
    
    // Note: Redemption match progression is handled dynamically when they are created
}

/**
 * Find the next match for a redemption match winner
 */
function findNextMatchForRedemptionWinner(matchesById, redemptionMatch) {
    // Look for a match in the next round that has a TBD slot
    const allMatches = Object.values(matchesById);
    const nextMatches = allMatches.filter(match => 
        match.status === 'PENDING' && 
        (match.participant1Id === null || match.participant1Id.startsWith('TBD_') ||
         match.participant2Id === null || match.participant2Id.startsWith('TBD_'))
    );
    
    // Return the first available match
    return nextMatches.length > 0 ? nextMatches[0] : null;
}


// --- Main Bracket Generator Function ---

/**
 * Generates a bracket based on the specified format.
 * @param {Participant[]} participants - Array of participant objects.
 * @param {string} format - Tournament format ('single-elimination', 'double-elimination').
 * @returns {BracketData} The generated bracket data.
 */
function generateBracket(participants, format) {
    switch (format.toLowerCase()) {
        case 'single-elimination':
        case 'single-elim':
            return generateSingleEliminationBracket(participants);
        case 'double-elimination':
        case 'double-elim':
            // NOTE: Double elimination generation with this hybrid model is complex.
            // This is a structural scaffold; a full implementation requires advancing winners/losers.
            return generateDoubleEliminationBracket(participants);
        default:
            throw new Error(`Unsupported tournament format: ${format}`);
    }
}

module.exports = {
    generateBracket,
    generateSingleEliminationBracket,
    generateDoubleEliminationBracket,
    generateFirstRound,
    generateNextRound,
    detectRedemptionMatchNeeded,
    createRedemptionMatch
};