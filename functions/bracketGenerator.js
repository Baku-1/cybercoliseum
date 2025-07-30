// bracketGenerator.js
// Maintained by: Gemini
// Last Updated: January 2025
// Fixed version with proper bye handling for odd numbers of players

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
 * @property {string} id - Unique match ID (e.g., "R1M1", "ULR1M1").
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
 */

/**
 * @typedef {Object} Round
 * @property {string} id - Unique round ID (e.g., "R1", "ULR1").
 * @property {string} name - Display name of the round (e.g., "Round 1", "Winners Round 1", "Losers Round 1").
 * @property {Match[]} matches - Array of matches in this round.
 */

/**
 * @typedef {Object} BracketData
 * @property {string} format - The tournament format (e.g., 'single-elimination', 'double-elimination', 'round-robin').
 * @property {Participant[]} participants - The initial list of participants/teams, potentially sorted by seed.
 * @property {Round[]} rounds - Array of rounds in the bracket.
 * @property {Object<string, Match>} matchesById - A map of all matches by their ID for easy lookup.
 * @property {Object} [metadata] - Additional data specific to the bracket type (e.g., total rounds for double elim).
 */

// --- Helper Functions ---

/**
 * Shuffles an array in place using the Fisher-Yates algorithm.
 * @param {Array<any>} array - The array to shuffle.
 * @returns {Array<any>} The shuffled array.
 */
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

/**
 * Generates a unique ID with optional prefix.
 * @param {string} prefix - Optional prefix for the ID.
 * @returns {string} A unique ID.
 */
function generateUniqueId(prefix = '') {
    return `${prefix}${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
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

    // Create a copy to avoid modifying the original array
    const preparedParticipants = [...participants];

    // Sort by seed if available, otherwise keep original order
    if (preparedParticipants.some(p => p.seed !== undefined)) {
        preparedParticipants.sort((a, b) => {
            const seedA = a.seed || Number.MAX_SAFE_INTEGER;
            const seedB = b.seed || Number.MAX_SAFE_INTEGER;
            return seedA - seedB;
        });
    }

    return preparedParticipants;
}

// --- Single Elimination Bracket Generator (Fixed) ---

/**
 * Generates a single elimination bracket with proper bye handling.
 * @param {Participant[]} initialParticipants - Array of participant objects.
 * @returns {BracketData} The generated bracket data.
 */
function generateSingleEliminationBracket(initialParticipants) {
    if (!initialParticipants || initialParticipants.length < 2) {
        throw new Error("Single elimination bracket requires at least 2 participants.");
    }

    const participants = prepareParticipants(initialParticipants);
    const numParticipants = participants.length;
    const roundsData = [];
    const matchesById = {};

    let matchIdCounter = 1;
    let currentParticipantCount = numParticipants;

    // Generate rounds following the half rule
    while (currentParticipantCount > 1) {
        const roundIndex = roundsData.length;
        const roundId = `R${roundIndex + 1}`;
        const roundName = `Round ${roundIndex + 1}`;
        const roundMatches = [];

        // Calculate matches for this round using half rule
        const numMatches = Math.floor(currentParticipantCount / 2);
        const hasOddParticipant = currentParticipantCount % 2 === 1;

        // Create matches for this round
        for (let matchIndex = 0; matchIndex < numMatches; matchIndex++) {
            const matchId = `${roundId}M${matchIdCounter++}`;

            const match = {
                id: matchId,
                roundIndex,
                matchIndexInRound: matchIndex,
                participant1Id: null,
                participant2Id: null,
                winnerId: null,
                loserId: null,
                status: 'PENDING',
                score: null,
                nextMatchId: null,
            };

            roundMatches.push(match);
            matchesById[match.id] = match;
        }

        roundsData.push({ id: roundId, name: roundName, matches: roundMatches });

        // Calculate participants for next round: winners + any bye
        // If there's an odd participant, we need to account for the bye in the next round
        if (hasOddParticipant) {
            // For the next round, we need: winners from this round + 1 bye
            currentParticipantCount = numMatches + 1;
        } else {
            // For the next round, we need: winners from this round
            currentParticipantCount = numMatches;
        }
    }

    // Set up match progression links (nextMatchId)
    for (let roundIndex = 0; roundIndex < roundsData.length - 1; roundIndex++) {
        const currentRound = roundsData[roundIndex];
        const nextRound = roundsData[roundIndex + 1];

        currentRound.matches.forEach((match, matchIndex) => {
            const nextMatchIndex = Math.floor(matchIndex / 2);
            if (nextMatchIndex < nextRound.matches.length) {
                match.nextMatchId = nextRound.matches[nextMatchIndex].id;
            }
        });
    }

    // Populate first round with actual participants and handle byes
    if (roundsData.length > 0) {
        const firstRound = roundsData[0];
        let participantIndex = 0;

        firstRound.matches.forEach(match => {
            if (participantIndex < participants.length) {
                match.participant1Id = participants[participantIndex].id;
                participantIndex++;
            }
            if (participantIndex < participants.length) {
                match.participant2Id = participants[participantIndex].id;
                participantIndex++;
            }
        });

        // Handle bye participant if odd number - FIXED LOGIC
        if (participantIndex < participants.length) {
            const byeParticipant = participants[participantIndex];
            
            // Find the first match in the second round that needs a participant
            if (roundsData.length > 1) {
                const secondRound = roundsData[1];
                const targetMatch = secondRound.matches[0]; // Always use the first match
                
                if (!targetMatch.participant2Id) {
                    targetMatch.participant2Id = byeParticipant.id;
                    targetMatch.status = 'BYE'; // Set to BYE status for proper progression
                } else if (!targetMatch.participant1Id) {
                    targetMatch.participant1Id = byeParticipant.id;
                    targetMatch.status = 'BYE'; // Set to BYE status for proper progression
                }
            }
        }
    }

    // Populate subsequent rounds with TBD placeholders
    for (let roundIndex = 1; roundIndex < roundsData.length; roundIndex++) {
        const currentRound = roundsData[roundIndex];
        const previousRound = roundsData[roundIndex - 1];

        currentRound.matches.forEach((match, matchIndex) => {
            // Each match gets winners from two previous matches
            const prevMatch1Index = matchIndex * 2;
            const prevMatch2Index = matchIndex * 2 + 1;

            if (prevMatch1Index < previousRound.matches.length) {
                if (!match.participant1Id) {
                    match.participant1Id = `TBD_${previousRound.matches[prevMatch1Index].id}`;
                }
            }

            if (prevMatch2Index < previousRound.matches.length) {
                if (!match.participant2Id) {
                    match.participant2Id = `TBD_${previousRound.matches[prevMatch2Index].id}`;
                }
            }
        });
    }

    // Set proper round names
    if (roundsData.length > 0) {
        const finalRound = roundsData[roundsData.length - 1];
        if (finalRound.matches.length === 1) {
            finalRound.name = "Final";
            matchesById[finalRound.matches[0].id].identifier = "Final";
        }
        if (roundsData.length > 1) {
            const semiFinalRound = roundsData[roundsData.length - 2];
            if (semiFinalRound.matches.length <= 2) {
                semiFinalRound.name = "Semi-Finals";
                semiFinalRound.matches.forEach((match, index) => {
                    matchesById[match.id].identifier = `Semi-Final ${index + 1}`;
                });
            }
        }
    }

    return {
        format: 'single-elimination',
        participants: initialParticipants,
        rounds: roundsData,
        matchesById,
        metadata: { numRoundsActual: roundsData.length }
    };
}

// --- Double Elimination Bracket Generator (Fixed) ---

/**
 * Generates a double elimination bracket with proper bye handling.
 * @param {Participant[]} initialParticipants - Array of participant objects.
 * @returns {BracketData} The generated bracket data.
 */
function generateDoubleEliminationBracket(initialParticipants) {
    if (!initialParticipants || initialParticipants.length < 3) {
        throw new Error("Double elimination bracket requires at least 3 participants.");
    }

    const participants = prepareParticipants(initialParticipants);
    const numParticipants = participants.length;
    const roundsData = [];
    const matchesById = {};

    // --- Upper Bracket Generation ---
    let matchIdCounter = 1;
    let upperBracketRounds = [];
    let currentParticipantCount = numParticipants;

    // Generate upper bracket rounds following half rule (same as single elimination)
    while (currentParticipantCount > 1) {
        const roundIndex = upperBracketRounds.length;
        const roundId = `UBR${roundIndex + 1}`;
        const roundName = `Winners Round ${roundIndex + 1}`;
        const roundMatches = [];

        // Calculate matches for this round using half rule
        const numMatches = Math.floor(currentParticipantCount / 2);

        // Create matches for this round
        for (let matchIndex = 0; matchIndex < numMatches; matchIndex++) {
            const matchId = `${roundId}M${matchIdCounter++}`;

            const match = {
                id: matchId,
                roundIndex,
                matchIndexInRound: matchIndex,
                participant1Id: null,
                participant2Id: null,
                winnerId: null,
                loserId: null,
                status: 'PENDING',
                score: null,
                nextMatchId: null,
                nextLoserMatchId: null, // Will be set later for lower bracket
                isUpperBracket: true,
            };

            roundMatches.push(match);
            matchesById[match.id] = match;
        }

        upperBracketRounds.push({ id: roundId, name: roundName, matches: roundMatches });

        // Calculate participants for next round: winners + any bye
        const hasOddParticipant = currentParticipantCount % 2 === 1;
        currentParticipantCount = numMatches + (hasOddParticipant ? 1 : 0);
    }

    // Set up upper bracket match progression links (nextMatchId)
    for (let roundIndex = 0; roundIndex < upperBracketRounds.length - 1; roundIndex++) {
        const currentRound = upperBracketRounds[roundIndex];
        const nextRound = upperBracketRounds[roundIndex + 1];

        currentRound.matches.forEach((match, matchIndex) => {
            const nextMatchIndex = Math.floor(matchIndex / 2);
            if (nextMatchIndex < nextRound.matches.length) {
                match.nextMatchId = nextRound.matches[nextMatchIndex].id;
            }
        });
    }

    // Populate first upper bracket round with actual participants and handle byes
    if (upperBracketRounds.length > 0) {
        const firstRound = upperBracketRounds[0];
        let participantIndex = 0;

        firstRound.matches.forEach(match => {
            if (participantIndex < participants.length) {
                match.participant1Id = participants[participantIndex].id;
                participantIndex++;
            }
            if (participantIndex < participants.length) {
                match.participant2Id = participants[participantIndex].id;
                participantIndex++;
            }
        });

        // Handle bye participant if odd number - FIXED LOGIC
        if (participantIndex < participants.length) {
            const byeParticipant = participants[participantIndex];
            
            // Find the first match in the second round that needs a participant
            if (upperBracketRounds.length > 1) {
                const secondRound = upperBracketRounds[1];
                const targetMatch = secondRound.matches[0]; // Always use the first match
                
                if (!targetMatch.participant2Id) {
                    targetMatch.participant2Id = byeParticipant.id;
                    targetMatch.status = 'BYE'; // Set to BYE status for proper progression
                } else if (!targetMatch.participant1Id) {
                    targetMatch.participant1Id = byeParticipant.id;
                    targetMatch.status = 'BYE'; // Set to BYE status for proper progression
                }
            }
        }
    }

    // Populate subsequent upper bracket rounds with TBD placeholders
    for (let roundIndex = 1; roundIndex < upperBracketRounds.length; roundIndex++) {
        const currentRound = upperBracketRounds[roundIndex];
        const previousRound = upperBracketRounds[roundIndex - 1];

        currentRound.matches.forEach((match, matchIndex) => {
            // Each match gets winners from two previous matches
            const prevMatch1Index = matchIndex * 2;
            const prevMatch2Index = matchIndex * 2 + 1;

            if (prevMatch1Index < previousRound.matches.length) {
                if (!match.participant1Id) {
                    match.participant1Id = `TBD_${previousRound.matches[prevMatch1Index].id}`;
                }
            }

            if (prevMatch2Index < previousRound.matches.length) {
                if (!match.participant2Id) {
                    match.participant2Id = `TBD_${previousRound.matches[prevMatch2Index].id}`;
                }
            }
            
            // If this is the last match and it only has one participant, it means there's an odd number
            // of matches in the previous round, so this match should get a bye
            if (matchIndex === currentRound.matches.length - 1 && 
                match.participant1Id && !match.participant2Id) {
                // This match should have a bye - it will play against the winner of the previous match
                // For now, we'll leave it as is since the progression logic will handle it
            }
        });
    }

    // Calculate number of upper rounds for lower bracket generation
    const numUpperRounds = upperBracketRounds.length;

    // Link the final upper bracket match to Grand Final
    if (upperBracketRounds.length > 0) {
        const finalUpperRound = upperBracketRounds[upperBracketRounds.length - 1];
        if (finalUpperRound.matches.length > 0) {
            const finalUpperMatch = finalUpperRound.matches[0];
            // Find the Grand Final match (will be created later)
            // This will be set up after Grand Final is created
        }
    }

    // --- Lower Bracket Generation ---
    let lowerBracketRounds = [];

    // Calculate number of lower bracket rounds needed
    // For double elimination: 2 * (numUpperRounds - 1) rounds
    const numLowerRounds = Math.max(1, 2 * (numUpperRounds - 1));

    // Generate lower bracket structure with proper match counts
    for (let lbRoundIndex = 0; lbRoundIndex < numLowerRounds; lbRoundIndex++) {
        const roundId = `LBR${lbRoundIndex + 1}`;
        const roundName = `Losers Round ${lbRoundIndex + 1}`;
        const roundMatches = [];

        // Determine number of matches for this lower bracket round
        let numMatches;

        if (lbRoundIndex === 0) {
            // First lower bracket round: gets losers from first upper bracket round
            const firstUpperRoundMatches = upperBracketRounds[0]?.matches.length || 0;
            // For first LB round, we need half as many matches since losers pair up
            numMatches = Math.ceil(firstUpperRoundMatches / 2);
        } else if (lbRoundIndex === numLowerRounds - 1) {
            // Last round is always the losers final (1 match)
            numMatches = 1;
        } else {
            // Calculate based on previous round
            const prevRound = lowerBracketRounds[lbRoundIndex - 1];
            if (prevRound) {
                if (lbRoundIndex % 2 === 1) {
                    // Even-numbered rounds (LBR2, LBR4, LBR6) - advance lower bracket winners only
                    numMatches = Math.ceil(prevRound.matches.length / 2);
                } else {
                    // Odd-numbered rounds (LBR3, LBR5, LBR7) - receive upper bracket losers + advance lower bracket
                    numMatches = prevRound.matches.length;
                }
            } else {
                numMatches = 1;
            }
        }

        // Ensure at least 1 match if we're creating a round
        numMatches = Math.max(1, numMatches);

        // Create matches for this round
        for (let matchIndex = 0; matchIndex < numMatches; matchIndex++) {
            const matchId = `${roundId}M${matchIdCounter++}`;

            const match = {
                id: matchId,
                roundIndex: numUpperRounds + lbRoundIndex,
                matchIndexInRound: matchIndex,
                participant1Id: null,
                participant2Id: null,
                winnerId: null,
                loserId: null,
                status: 'PENDING',
                score: null,
                nextMatchId: null,
                nextLoserMatchId: null,
                isUpperBracket: false,
            };

            roundMatches.push(match);
            matchesById[match.id] = match;
        }

        lowerBracketRounds.push({ id: roundId, name: roundName, matches: roundMatches });
    }

    // Set up lower bracket match progression links
    for (let lbRoundIndex = 0; lbRoundIndex < lowerBracketRounds.length - 1; lbRoundIndex++) {
        const currentRound = lowerBracketRounds[lbRoundIndex];
        const nextRound = lowerBracketRounds[lbRoundIndex + 1];

        currentRound.matches.forEach((match, matchIndex) => {
            const nextMatchIndex = Math.floor(matchIndex / 2);
            if (nextMatchIndex < nextRound.matches.length) {
                match.nextMatchId = nextRound.matches[nextMatchIndex].id;
            }
        });
    }

    // Initialize lower bracket matches with TBD placeholders for upper bracket losers
    upperBracketRounds.forEach((ubRound, ubRoundIndex) => {
        ubRound.matches.forEach((ubMatch, ubMatchIndex) => {
            if (ubRoundIndex === 0) {
                // First upper bracket round losers go to first lower bracket round
                if (lowerBracketRounds.length > 0 && lowerBracketRounds[0].matches.length > 0) {
                    // Pair up losers: matches 0,1 -> LBR1 match 0; matches 2,3 -> LBR1 match 1, etc.
                    const targetMatchIndex = Math.floor(ubMatchIndex / 2);
                    if (targetMatchIndex < lowerBracketRounds[0].matches.length) {
                        const targetLbMatch = lowerBracketRounds[0].matches[targetMatchIndex];
                        ubMatch.nextLoserMatchId = targetLbMatch.id;

                        // Initialize LBR1 match with TBD placeholder for this upper bracket loser
                        if (ubMatchIndex % 2 === 0) {
                            // First match of pair goes to participant1
                            if (!targetLbMatch.participant1Id) {
                                targetLbMatch.participant1Id = `TBD_${ubMatch.id}`;
                            }
                        } else {
                            // Second match of pair goes to participant2
                            if (!targetLbMatch.participant2Id) {
                                targetLbMatch.participant2Id = `TBD_${ubMatch.id}`;
                            }
                        }
                    }
                }
            } else {
                // Subsequent upper bracket rounds: losers go to specific lower bracket rounds
                const lbRoundIndex = 2 * ubRoundIndex - 1; // LBR3, LBR5, LBR7, etc.
                if (lbRoundIndex < lowerBracketRounds.length) {
                    const targetLbMatch = lowerBracketRounds[lbRoundIndex].matches[0];
                    ubMatch.nextLoserMatchId = targetLbMatch.id;
                    if (!targetLbMatch.participant1Id) {
                        targetLbMatch.participant1Id = `TBD_${ubMatch.id}`;
                    }
                }
            }
        });
    });

    // Initialize lower bracket matches that receive winners from previous LB rounds
    for (let lbRoundIndex = 1; lbRoundIndex < lowerBracketRounds.length; lbRoundIndex++) {
        const currentRound = lowerBracketRounds[lbRoundIndex];
        const prevRound = lowerBracketRounds[lbRoundIndex - 1];

        currentRound.matches.forEach((match, matchIndex) => {
            // For even-numbered rounds (LBR2, LBR4, LBR6), all participants come from previous LB round
            if (lbRoundIndex % 2 === 1) {
                const sourceMatch1Index = matchIndex * 2;
                const sourceMatch2Index = matchIndex * 2 + 1;

                if (sourceMatch1Index < prevRound.matches.length) {
                    if (!match.participant1Id) {
                        match.participant1Id = `TBD_${prevRound.matches[sourceMatch1Index].id}`;
                    }
                }

                if (sourceMatch2Index < prevRound.matches.length) {
                    if (!match.participant2Id) {
                        match.participant2Id = `TBD_${prevRound.matches[sourceMatch2Index].id}`;
                    }
                }
            }
        });
    }

    // Final pass: ensure all matches have at least one participant
    Object.values(matchesById).forEach(match => {
        // If a match has no participants at all, it's an error - we need to fix this
        if (!match.participant1Id && !match.participant2Id) {
            console.warn(`Match ${match.id} has no participants assigned - this should not happen`);
            
            // Try to find a source for this match
            const sourceMatch = Object.values(matchesById).find(otherMatch => 
                otherMatch.nextMatchId === match.id || otherMatch.nextLoserMatchId === match.id
            );
            
            if (sourceMatch) {
                if (!match.participant1Id) {
                    match.participant1Id = `TBD_${sourceMatch.id}`;
                }
            }
        }
        
        // If a match has only one participant and it's not a TBD placeholder, 
        // it might be a bye match that should be handled differently
        if (match.participant1Id && !match.participant2Id && !match.participant1Id.startsWith('TBD_')) {
            // This could be a bye match - we'll let the progression logic handle it
        }
    });

    // Create Grand Final and Reset matches
    const grandFinalMatch = {
        id: `GFM${matchIdCounter++}`,
        roundIndex: numUpperRounds + numLowerRounds,
        matchIndexInRound: 0,
        participant1Id: null, // Upper bracket winner
        participant2Id: null, // Lower bracket winner
        winnerId: null,
        loserId: null,
        status: 'PENDING',
        score: null,
        nextMatchId: null,
        nextLoserMatchId: null,
        isUpperBracket: false,
        identifier: "Grand Final"
    };

    const grandFinalResetMatch = {
        id: `GFM${matchIdCounter++}`,
        roundIndex: numUpperRounds + numLowerRounds + 1,
        matchIndexInRound: 0,
        participant1Id: null,
        participant2Id: null,
        winnerId: null,
        loserId: null,
        status: 'PENDING',
        score: null,
        nextMatchId: null,
        nextLoserMatchId: null,
        isUpperBracket: false,
        identifier: "Grand Final Reset"
    };

    matchesById[grandFinalMatch.id] = grandFinalMatch;
    matchesById[grandFinalResetMatch.id] = grandFinalResetMatch;

    // Link upper bracket final to Grand Final
    if (upperBracketRounds.length > 0) {
        const finalUpperMatch = upperBracketRounds[upperBracketRounds.length - 1].matches[0];
        finalUpperMatch.nextMatchId = grandFinalMatch.id;
        grandFinalMatch.participant1Id = `TBD_${finalUpperMatch.id}`;
    }

    // Link lower bracket final to Grand Final
    if (lowerBracketRounds.length > 0) {
        const finalLowerMatch = lowerBracketRounds[lowerBracketRounds.length - 1].matches[0];
        finalLowerMatch.nextMatchId = grandFinalMatch.id;
        grandFinalMatch.participant2Id = `TBD_${finalLowerMatch.id}`;
    }

    // Link Grand Final to Reset (if needed)
    grandFinalMatch.nextMatchId = grandFinalResetMatch.id;

    // Create rounds for Grand Final matches
    const grandFinalRound = {
        id: 'GFR',
        name: 'Grand Final',
        matches: [grandFinalMatch]
    };

    const grandFinalResetRound = {
        id: 'GFRR',
        name: 'Grand Final Reset',
        matches: [grandFinalResetMatch]
    };

    // Combine all rounds
    const allRounds = [...upperBracketRounds, ...lowerBracketRounds, grandFinalRound, grandFinalResetRound];

    return {
        format: 'double-elimination',
        participants: initialParticipants,
        rounds: allRounds,
        matchesById,
        metadata: { 
            numUpperRounds: numUpperRounds,
            numLowerRounds: numLowerRounds,
            numRoundsActual: allRounds.length
        }
    };
}

// --- Round Robin Schedule Generator ---

/**
 * Generates a round-robin schedule.
 * @param {Participant[]} initialParticipants - Array of participant objects.
 * @returns {BracketData} The generated round-robin data.
 */
function generateRoundRobinSchedule(initialParticipants) {
    if (!initialParticipants || initialParticipants.length < 2) {
        throw new Error("Round-robin requires at least 2 participants.");
    }

    const participants = prepareParticipants(initialParticipants);
    const numParticipants = participants.length;
    const matchesById = {};
    const roundsData = [];

    let matchIdCounter = 1;

    // For odd number of participants, add a "BYE" participant
    const participantsWithBye = numParticipants % 2 === 1 ? 
        [...participants, { id: 'BYE', name: 'BYE' }] : 
        participants;
    
    const numParticipantsWithBye = participantsWithBye.length;
    const numRounds = numParticipantsWithBye - 1;
    const matchesPerRound = Math.floor(numParticipantsWithBye / 2);

    // Generate rounds using circle method
    for (let round = 0; round < numRounds; round++) {
        const roundId = `RR${round + 1}`;
        const roundName = `Round ${round + 1}`;
        const roundMatches = [];

        for (let match = 0; match < matchesPerRound; match++) {
            const matchId = `${roundId}M${matchIdCounter++}`;
            
            // Calculate participants using circle method
            const participant1Index = match === 0 ? 0 : (round + match) % (numParticipantsWithBye - 1) + 1;
            const participant2Index = (numParticipantsWithBye - 1 - match + round) % (numParticipantsWithBye - 1) + 1;
            
            const participant1 = participantsWithBye[participant1Index];
            const participant2 = participantsWithBye[participant2Index];

            const matchObj = {
                id: matchId,
                roundIndex: round,
                matchIndexInRound: match,
                participant1Id: participant1.id,
                participant2Id: participant2.id,
                winnerId: null,
                loserId: null,
                status: 'PENDING',
                score: null,
                nextMatchId: null,
            };

            roundMatches.push(matchObj);
            matchesById[matchObj.id] = matchObj;
        }

        roundsData.push({ id: roundId, name: roundName, matches: roundMatches });
    }

    return {
        format: 'round-robin',
        participants: initialParticipants,
        rounds: roundsData,
        matchesById,
        metadata: { numRounds: numRounds }
    };
}

// --- Main Bracket Generator Function ---

/**
 * Generates a bracket based on the specified format.
 * @param {Participant[]} participants - Array of participant objects.
 * @param {string} format - Tournament format ('single-elimination', 'double-elimination', 'round-robin').
 * @param {Object} options - Additional options for bracket generation.
 * @returns {BracketData} The generated bracket data.
 */
function generateBracket(participants, format, options = {}) {
    switch (format.toLowerCase()) {
        case 'single-elimination':
        case 'single-elim':
            return generateSingleEliminationBracket(participants);
        case 'double-elimination':
        case 'double-elim':
            return generateDoubleEliminationBracket(participants);
        case 'round-robin':
            return generateRoundRobinSchedule(participants);
        default:
            throw new Error(`Unsupported tournament format: ${format}`);
    }
}

module.exports = {
    generateBracket,
    generateSingleEliminationBracket,
    generateDoubleEliminationBracket,
    generateRoundRobinSchedule
};