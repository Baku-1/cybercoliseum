// bracketGenerator.js
// Maintained by: Gemini
// Last Updated: May 19, 2025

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
 * Generates a simple unique ID. For production, consider UUIDs.
 * @param {string} [prefix=''] - Prefix for the ID.
 * @returns {string} A unique ID string.
 */
function generateUniqueId(prefix = '') {
    return prefix + Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
}

/**
 * Sorts participants by seed if provided, otherwise shuffles them.
 * @param {Participant[]} participants - Array of participants.
 * @returns {Participant[]} Sorted or shuffled participants.
 */
function prepareParticipants(participants) {
    const hasSeeds = participants.some(p => typeof p.seed === 'number');
    if (hasSeeds) {
        // Sort by seed (lower is better), then by name for tie-breaking
        return [...participants].sort((a, b) => {
            const seedA = typeof a.seed === 'number' ? a.seed : Infinity;
            const seedB = typeof b.seed === 'number' ? b.seed : Infinity;
            if (seedA !== seedB) {
                return seedA - seedB;
            }
            return a.name.localeCompare(b.name);
        });
    }
    return shuffleArray([...participants]); // Shuffle if no seeds
}


// --- Single Elimination Bracket Generator ---

/**
 * Generates a single elimination bracket.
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

    // Calculate rounds and byes
    const numRounds = Math.ceil(Math.log2(numParticipants));
    const numMatchesInFirstRound = numParticipants - (Math.pow(2, numRounds) - numParticipants);
    const numByes = Math.pow(2, numRounds) - numParticipants;

    let currentRoundParticipants = [...participants];
    let roundIndex = 0;
    let matchIdCounter = 1;

    // Distribute byes (typically top seeds get byes)
    // For simplicity here, byes are implicitly handled by pairing.
    // A more advanced system would explicitly assign BYE status to matches.

    let previousRoundMatches = [];

    while (currentRoundParticipants.length > 1 || (roundIndex === 0 && numParticipants > 0) || (previousRoundMatches.length > 0 && previousRoundMatches.some(m => !m.winnerId && m.status !== 'BYE'))) {
        const roundMatches = [];
        const roundId = `R${roundIndex + 1}`;
        const roundName = `Round ${roundIndex + 1}`;
        let matchIndexInRound = 0;
        const nextRoundParticipants = [];

        if (roundIndex === 0) {
            // First round: pair participants, handle byes implicitly
            let participantIdx = 0;
            const firstRoundSlots = Math.pow(2, numRounds); // Total slots in the first full round
            const playersToPlayInRound1 = numParticipants - numByes;


            for (let i = 0; i < firstRoundSlots / 2; i++) {
                const matchId = `${roundId}M${matchIndexInRound + 1}`;
                let p1 = null;
                let p2 = null;
                let status = 'PENDING';

                // Assign players to ensure byes are handled correctly for a standard bracket
                // This simplified logic pairs available players. A proper seeding/bye distribution is more complex.
                if (participantIdx < playersToPlayInRound1) {
                    p1 = currentRoundParticipants[participantIdx++];
                }
                if (participantIdx < playersToPlayInRound1) {
                    p2 = currentRoundParticipants[participantIdx++];
                } else if (p1 && participantIdx >= playersToPlayInRound1 && (numByes > 0 && (firstRoundSlots/2 - (i+1)) < numByes)) {
                    // This is a slot that should be a bye if p1 exists
                    // The player who got p1 here should get a bye
                    nextRoundParticipants.push(p1); // p1 advances directly
                    status = 'BYE';
                    p2 = null; // Explicitly mark p2 as null for a bye match for p1
                }


                // If only one participant remains to be assigned in this round (odd number of active players)
                // This scenario is mostly for later rounds. First round handles byes differently.
                if (p1 && !p2 && participantIdx >= playersToPlayInRound1 && roundIndex > 0) {
                     nextRoundParticipants.push(p1);
                     status = 'BYE';
                }


                const match = {
                    id: matchId,
                    roundIndex,
                    matchIndexInRound,
                    participant1Id: p1 ? p1.id : null,
                    participant2Id: p2 ? p2.id : null,
                    winnerId: null,
                    loserId: null,
                    status: (p1 && !p2 && status !== 'BYE') ? 'BYE' : status, // if p1 exists but p2 doesn't, it's a bye for p1
                    score: null,
                    nextMatchId: null, // Will be set later
                };
                
                if (match.status === 'BYE' && p1) {
                    match.winnerId = p1.id;
                }


                roundMatches.push(match);
                matchesById[match.id] = match;
                matchIndexInRound++;
            }
            // Add remaining actual bye players (who didn't even get a match slot in round 1)
            while(participantIdx < numParticipants) {
                nextRoundParticipants.push(currentRoundParticipants[participantIdx++]);
            }

        } else { // Subsequent rounds
            let currentMatchIdx = 0;
            for (let i = 0; i < previousRoundMatches.length / 2; i++) {
                const matchId = `${roundId}M${matchIndexInRound + 1}`;
                const prevMatch1 = previousRoundMatches[currentMatchIdx++];
                const prevMatch2 = previousRoundMatches[currentMatchIdx++];

                const match = {
                    id: matchId,
                    roundIndex,
                    matchIndexInRound,
                    participant1Id: null, // TBD from prevMatch1 winner
                    participant2Id: null, // TBD from prevMatch2 winner
                    winnerId: null,
                    loserId: null,
                    status: 'PENDING',
                    score: null,
                    nextMatchId: null,
                };
                
                // Link previous matches to this one
                if(prevMatch1) matchesById[prevMatch1.id].nextMatchId = matchId;
                if(prevMatch2) matchesById[prevMatch2.id].nextMatchId = matchId;

                roundMatches.push(match);
                matchesById[match.id] = match;
                matchIndexInRound++;
            }
        }
        
        if (roundMatches.length > 0) {
             roundsData.push({ id: roundId, name: roundName, matches: roundMatches });
        }
        previousRoundMatches = roundMatches; // For linking nextMatchId in the next iteration
        currentRoundParticipants = nextRoundParticipants; // These are participants who got byes in the current round
        roundIndex++;

        if (roundMatches.length === 1 && roundMatches[0].status !== 'PENDING') { // Final match decided or was a bye
            break;
        }
        if (roundIndex > numRounds + 2) { // Safety break for complex scenarios
            console.warn("Breaking SE generation due to excessive rounds.");
            break;
        }
    }
    
    // Refine naming for final and semi-finals if possible
    if (roundsData.length > 0) {
        const finalRound = roundsData[roundsData.length - 1];
        if (finalRound.matches.length === 1) {
            finalRound.name = "Final";
            matchesById[finalRound.matches[0].id].identifier = "Final";
        }
        if (roundsData.length > 1) {
            const semiFinalRound = roundsData[roundsData.length - 2];
            if (semiFinalRound.matches.length === 2) {
                semiFinalRound.name = "Semi-Finals";
                matchesById[semiFinalRound.matches[0].id].identifier = "Semi-Final 1";
                matchesById[semiFinalRound.matches[1].id].identifier = "Semi-Final 2";
            }
        }
    }


    return {
        format: 'single-elimination',
        participants: initialParticipants, // Original list
        rounds: roundsData,
        matchesById,
        metadata: { numRoundsActual: roundsData.length }
    };
}


// --- Double Elimination Bracket Generator ---
/**
 * Generates a double elimination bracket.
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
    const numUpperRounds = Math.ceil(Math.log2(numParticipants));
    let currentUpperParticipants = [...participants];
    let upperBracketRounds = [];
    let ubMatchesById = {};
    let previousUBRoundMatches = [];

    for (let r = 0; r < numUpperRounds; r++) {
        const roundId = `UBR${r + 1}`;
        const roundName = `Winners Round ${r + 1}`;
        const roundMatches = [];
        let matchIndexInRound = 0;

        let participantsForThisRound = r === 0 ? [...currentUpperParticipants] : previousUBRoundMatches;

        if (r === 0) {
            const firstRoundSlots = Math.pow(2, numUpperRounds);
            const numByes = firstRoundSlots - numParticipants;
            const playersToPlayInRound1 = numParticipants - numByes;
            let participantIdx = 0;

             for (let i = 0; i < firstRoundSlots / 2; i++) {
                const matchId = `${roundId}M${matchIndexInRound + 1}`;
                let p1 = null;
                let p2 = null;
                let status = 'PENDING';

                if (participantIdx < playersToPlayInRound1) {
                    p1 = participantsForThisRound[participantIdx++];
                }
                if (participantIdx < playersToPlayInRound1) {
                    p2 = participantsForThisRound[participantIdx++];
                } else if (p1 && participantIdx >= playersToPlayInRound1 && (numByes > 0 && (firstRoundSlots/2 - (i+1)) < numByes)) {
                    status = 'BYE';
                    p2 = null;
                } else if (p1 && !p2 && roundIndex > 0) {
                     status = 'BYE';
                }


                const match = {
                    id: matchId,
                    roundIndex: r,
                    matchIndexInRound,
                    participant1Id: p1 ? p1.id : null,
                    participant2Id: p2 ? p2.id : null,
                    winnerId: null,
                    loserId: null,
                    status: (p1 && !p2 && status !== 'BYE') ? 'BYE' : status,
                    score: null,
                    nextMatchId: null,
                    nextLoserMatchId: null,
                    isUpperBracket: true,
                };
                
                if (match.status === 'BYE' && p1) {
                    match.winnerId = p1.id;
                    // Loser of a bye in UB doesn't go to LB Round 1 in standard brackets.
                    // They effectively didn't lose a match.
                }

                roundMatches.push(match);
                ubMatchesById[match.id] = match;
                matchIndexInRound++;
            }

        } else {
            let currentMatchIdx = 0;
            for (let i = 0; i < participantsForThisRound.length / 2; i++) {
                const matchId = `${roundId}M${matchIndexInRound + 1}`;
                const prevMatch1 = participantsForThisRound[currentMatchIdx++];
                const prevMatch2 = participantsForThisRound[currentMatchIdx++];

                 const match = {
                    id: matchId,
                    roundIndex: r,
                    matchIndexInRound,
                    participant1Id: null, // TBD from prevMatch1 winner
                    participant2Id: null, // TBD from prevMatch2 winner
                    winnerId: null,
                    loserId: null,
                    status: 'PENDING',
                    score: null,
                    nextMatchId: null,
                    nextLoserMatchId: null,
                    isUpperBracket: true,
                };
                
                if(prevMatch1) ubMatchesById[prevMatch1.id].nextMatchId = matchId;
                if(prevMatch2) ubMatchesById[prevMatch2.id].nextMatchId = matchId;

                roundMatches.push(match);
                ubMatchesById[match.id] = match;
                matchIndexInRound++;
            }
        }

        if (roundMatches.length > 0) {
             upperBracketRounds.push({ id: roundId, name: roundName, matches: roundMatches });
        }
        previousUBRoundMatches = roundMatches;
    }

     if (upperBracketRounds.length > 0) {
        const ubFinalRound = upperBracketRounds[upperBracketRounds.length - 1];
        if (ubFinalRound.matches.length === 1) {
            ubFinalRound.name = "Winners Final";
            ubMatchesById[ubFinalRound.matches[0].id].identifier = "Winners Final";
        }
        if (upperBracketRounds.length > 1) {
            const ubSemiFinalRound = upperBracketRounds[upperBracketRounds.length - 2];
             if (ubSemiFinalRound.matches.length === 2) {
                ubSemiFinalRound.name = "Winners Semi-Finals";
                ubMatchesById[ubSemiFinalRound.matches[0].id].identifier = "Winners Semi-Final 1";
                ubMatchesById[ubSemiFinalRound.matches[1].id].identifier = "Winners Semi-Final 2";
            }
        }
    }


    // --- Lower Bracket Generation ---
    // The number of rounds and matches in the lower bracket is more complex.
    // It depends on the number of participants and how losers feed in.
    // LB Rounds: LBR1, LBR2, LBR3, LBR4, etc.
    // Pairing:
    // LBR1: Losers of UBR1 vs Byes (if needed) or other LBR1 winners (not in a standard DE)
    // LBR2: Winners of LBR1 vs Losers of UBR2
    // LBR3: Winners of LBR2 vs Winners of LBR2
    // LBR4: Winners of LBR3 vs Losers of UBR3
    // LBR5: Winners of LBR4 vs Winners of LBR4
    // etc. Alternating rounds where LB winners play each other, then play UB losers.

    let lowerBracketRounds = [];
    let lbMatchesById = {};
    let currentLBRoundLosers = []; // Losers coming into the current LB round

    // Start with losers from Upper Bracket Round 1 (that actually played a match)
    const ubR1 = upperBracketRounds[0];
    if (ubR1) {
         currentLBRoundLosers = ubR1.matches.filter(m => m.status === 'PENDING').map(m => m.id);
    }

    let lbRoundIndex = 0;
    let previousLBRoundMatches = []; // Matches from the previous LB round
    let ubLoserRoundIndex = 1; // Which UB round's losers feed into the next LB pairing round

    while (previousUBRoundMatches.length > 1 || currentLBRoundLosers.length > 0 || previousLBRoundMatches.length > 1) {
        const roundId = `LBR${lbRoundIndex + 1}`;
        let roundName = `Losers Round ${lbRoundIndex + 1}`;
        const roundMatches = [];
        let matchIndexInRound = 0;

        let participantsForThisRound = []; // IDs of participants/matches feeding this round

        if (lbRoundIndex % 2 === 0) { // "Consolation" rounds (Winners vs Winners from LB)
            roundName = `Losers Round ${lbRoundIndex + 1}`;
             if (previousLBRoundMatches.length > 0) {
                participantsForThisRound = previousLBRoundMatches.map(m => m.id);
             } else {
                // This case should ideally not happen if structure is correct
                break;
             }

            let currentMatchIdx = 0;
             for (let i = 0; i < participantsForThisRound.length / 2; i++) {
                const matchId = `${roundId}M${matchIndexInRound + 1}`;
                const prevMatch1Id = participantsForThisRound[currentMatchIdx++];
                const prevMatch2Id = participantsForThisRound[currentMatchIdx++];

                 const match = {
                    id: matchId,
                    roundIndex: lbRoundIndex,
                    matchIndexInRound,
                    participant1Id: null, // TBD from prevMatch1 winner
                    participant2Id: null, // TBD from prevMatch2 winner
                    winnerId: null,
                    loserId: null,
                    status: 'PENDING',
                    score: null,
                    nextMatchId: null, // To be linked
                    nextLoserMatchId: null, // Losers are eliminated
                    isUpperBracket: false,
                };

                if(ubMatchesById[prevMatch1Id]) ubMatchesById[prevMatch1Id].nextMatchId = matchId;
                if(ubMatchesById[prevMatch2Id]) ubMatchesById[prevMatch2Id].nextMatchId = matchId;


                roundMatches.push(match);
                lbMatchesById[match.id] = match;
                matchIndexInRound++;
            }


        } else { // "Feeder" rounds (LB Winners vs UB Losers)
            roundName = `Losers Round ${lbRoundIndex + 1}`;
            const ubLosersForThisRound = upperBracketRounds[ubLoserRoundIndex]?.matches.filter(m => m.status === 'PENDING').map(m => m.id) || [];

            // Participants come from the winners of the previous LB round and losers from the next UB round
            // We need to pair them up
            const lbWinnersFromPrevRound = previousLBRoundMatches.map(m => m.id);
             participantsForThisRound = [];

            const numPairs = Math.min(lbWinnersFromPrevRound.length, ubLosersForThisRound.length);

            for(let i = 0; i < numPairs; i++) {
                 participantsForThisRound.push(lbWinnersFromPrevRound[i]);
                 participantsForThisRound.push(ubLosersForThisRound[i]);
            }

            // If there's an odd number, the last one might get a "bye" to the next LB round
            // This is a simplification; actual DE bye rules can be complex.
            if (lbWinnersFromPrevRound.length > numPairs) {
                 participantsForThisRound.push(lbWinnersFromPrevRound[numPairs]);
            } else if (ubLosersForThisRound.length > numPairs) {
                 // This case shouldn't happen in a standard bracket structure where UB losers feed evenly
            }

             let currentParticipantIdx = 0;
             while(currentParticipantIdx < participantsForThisRound.length) {
                const matchId = `${roundId}M${matchIndexInRound + 1}`;
                 const p1MatchId = participantsForThisRound[currentParticipantIdx++];
                 const p2MatchId = participantsForThisRound[currentParticipantIdx++];

                const match = {
                    id: matchId,
                    roundIndex: lbRoundIndex,
                    matchIndexInRound,
                    participant1Id: null, // TBD from winner of p1MatchId
                    participant2Id: null, // TBD from loser of p2MatchId
                    winnerId: null,
                    loserId: null,
                    status: p2MatchId ? 'PENDING' : 'BYE',
                    score: null,
                    nextMatchId: null,
                    nextLoserMatchId: null, // Losers are eliminated
                    isUpperBracket: false,
                };

                 if(ubMatchesById[p1MatchId]) ubMatchesById[p1MatchId].nextMatchId = matchId;
                 if(ubMatchesById[p2MatchId]) ubMatchesById[p2MatchId].nextLoserMatchId = matchId; // Link UB loser to this LB match


                 if (match.status === 'BYE' && p1MatchId) {
                     // If p1 got a bye, their winner advances directly.
                     // Need to find the match associated with p1MatchId to get the participant ID.
                     // This requires the matchesById map to be fully populated before LB generation.
                     // For simplicity here, we'll leave it as TBD. A real system would link the participant ID from the source match.
                 }


                roundMatches.push(match);
                lbMatchesById[match.id] = match;
                matchIndexInRound++;
             }

             ubLoserRoundIndex++; // UB losers from the next round feed the next feeder round
        }

        if (roundMatches.length > 0) {
            lowerBracketRounds.push({ id: roundId, name: roundName, matches: roundMatches });
        }
        previousLBRoundMatches = roundMatches;
        lbRoundIndex++;

         // Stop if no more matches are generated or if we exceed expected bounds
         if (roundMatches.length === 0 && previousLBRoundMatches.length === 0 && currentLBRoundLosers.length === 0) {
             break;
         }
         if (lbRoundIndex > numUpperRounds * 2) { // Safety break
              console.warn("Breaking LB generation due to excessive rounds.");
             break;
         }
    }

    // --- Grand Finals ---
    let grandFinalsRound = [];
    const ubFinalMatch = upperBracketRounds[upperBracketRounds.length - 1]?.matches[0];
    const lbFinalMatch = lowerBracketRounds[lowerBracketRounds.length - 1]?.matches[0];

    if (ubFinalMatch && lbFinalMatch) {
        const gfMatchId = `GFM1`;
        const gfMatch = {
            id: gfMatchId,
            roundIndex: roundsData.length, // After all UB and LB rounds
            matchIndexInRound: 0,
            participant1Id: null, // TBD from UB Final Winner
            participant2Id: null, // TBD from LB Final Winner
            winnerId: null,
            loserId: null,
            status: 'PENDING',
            score: null,
            nextMatchId: null, // Potentially the Reset Match
            isUpperBracket: false, // Technically separate
            identifier: "Grand Final",
        };

        ubMatchesById[ubFinalMatch.id].nextMatchId = gfMatchId;
        lbMatchesById[lbFinalMatch.id].nextMatchId = gfMatchId;

        grandFinalsRound.push({ id: 'GFR1', name: "Grand Final", matches: [gfMatch] });
        ubMatchesById[gfMatchId] = gfMatch; // Add GF matches to the map


        // --- Reset Match (if applicable) ---
        // A reset match occurs if the LB winner beats the UB winner in the first Grand Final match.
        // The system would need to track this outcome.
        // We generate the potential match here, linked from the first Grand Final.
        const resetMatchId = `GFM2`;
        const resetMatch = {
             id: resetMatchId,
             roundIndex: roundsData.length + 1,
             matchIndexInRound: 0,
             participant1Id: null, // TBD from GFM1 Winner (should be LB winner)
             participant2Id: null, // TBD from GFM1 Loser (should be UB winner)
             winnerId: null,
             loserId: null,
             status: 'PENDING',
             score: null,
             nextMatchId: null, // The ultimate tournament winner
             isUpperBracket: false,
             identifier: "Grand Final Reset",
        };
        gfMatch.nextMatchId = resetMatchId;
         grandFinalsRound.push({ id: 'GFR2', name: "Grand Final Reset", matches: [resetMatch] });
        ubMatchesById[resetMatchId] = resetMatch;
    } else if (ubFinalMatch) {
         // If only UB final exists, it's treated as the overall final (e.g., if LB wasn't fully implemented or had issues)
          const gfMatchId = `GFM1`;
            const gfMatch = {
                id: gfMatchId,
                roundIndex: roundsData.length,
                matchIndexInRound: 0,
                participant1Id: null, // TBD from UB Final Winner
                participant2Id: null, // Should be null if no LB winner
                winnerId: null,
                loserId: null,
                status: 'PENDING',
                score: null,
                nextMatchId: null,
                isUpperBracket: false,
                identifier: "Grand Final",
            };
            ubMatchesById[ubFinalMatch.id].nextMatchId = gfMatchId;
            grandFinalsRound.push({ id: 'GFR1', name: "Grand Final", matches: [gfMatch] });
            ubMatchesById[gfMatchId] = gfMatch;
    }



    // Combine all rounds and matches
    roundsData.push(...upperBracketRounds);
    roundsData.push(...lowerBracketRounds);
    roundsData.push(...grandFinalsRound);
    Object.assign(matchesById, ubMatchesById, lbMatchesById); // Combine match maps


    return {
        format: 'double-elimination',
        participants: initialParticipants,
        rounds: roundsData,
        matchesById,
        metadata: {
            numUpperRounds,
            numLowerRounds: lowerBracketRounds.length,
            hasResetMatch: grandFinalsRound.length > 1,
            note: "Double elimination bracket structure generated. Participant progression and match outcomes need to be updated dynamically."
        }
    };
}


// --- Round Robin Schedule Generator ---

/**
 * Generates a round robin schedule (each participant plays every other participant once).
 * @param {Participant[]} initialParticipants - Array of participant objects.
 * @returns {BracketData} The generated schedule data (format is 'round-robin', rounds contain all matches).
 */
function generateRoundRobinSchedule(initialParticipants) {
    if (!initialParticipants || initialParticipants.length < 2) {
        throw new Error("Round robin schedule requires at least 2 participants.");
    }

    const participants = prepareParticipants(initialParticipants); // Shuffle or seed
    const numParticipants = participants.length;
    const matches = [];
    const matchesById = {};
    let matchIdCounter = 1;

    // Algorithm to generate pairs:
    // For each participant, pair them with every subsequent participant in the list.
    for (let i = 0; i < numParticipants; i++) {
        for (let j = i + 1; j < numParticipants; j++) {
            const matchId = `RR_M${matchIdCounter++}`;
            const match = {
                id: matchId,
                roundIndex: 0, // All matches can be considered part of one "round" or phase
                matchIndexInRound: matches.length,
                participant1Id: participants[i].id,
                participant2Id: participants[j].id,
                winnerId: null,
                loserId: null,
                status: 'PENDING',
                score: null,
            };
            matches.push(match);
            matchesById[match.id] = match;
        }
    }

    // Optionally, structure into "rounds" if using the circle method for scheduling
    // For this basic version, all matches are in one conceptual round.
    const roundsData = [{
        id: "RR_R1",
        name: "Round Robin Matches",
        matches: matches
    }];

    return {
        format: 'round-robin',
        participants: initialParticipants,
        rounds: roundsData,
        matchesById,
        metadata: { totalMatches: matches.length }
    };
}


// --- Main Generator Function ---

/**
 * Generates a tournament bracket or schedule based on the specified format.
 * @param {Participant[]} participants - Array of participants or teams.
 * For team formats, each Participant object should represent a team,
 * e.g., { id: 'team1', name: 'Team Alpha', members: ['playerA', 'playerB'] }.
 * @param {string} format - Tournament format ('single-elim', 'double-elim', 'round-robin').
 * @param {Object} [options={}] - Additional options (e.g., { customSeeding: true }).
 * @returns {BracketData} The generated bracket data.
 * @throws {Error} if the format is unsupported or participant numbers are insufficient.
 */
function generateBracket(participants, format, options = {}) {
    if (!participants || !Array.isArray(participants)) {
        throw new Error("Participants must be an array.");
    }

    // Basic validation for team formats (can be expanded in options)
    if (format === '2v2' || format === '3v3') {
        const expectedTeamSize = format === '2v2' ? 2 : 3;
        participants.forEach(team => {
            if (!team.members || team.members.length !== expectedTeamSize) {
                console.warn(`Team ${team.name || team.id} does not have the expected ${expectedTeamSize} members. Proceeding with team as a single entity.`);
            }
        });
        // For bracket generation, we treat teams as single participants
        format = 'single-elim'; // Default to single elimination for team formats
    }

    // Normalize format string
    format = format.toLowerCase().replace(/-/g, '');
    
    // Generate bracket based on format
    switch (format) {
        case 'singleelim':
        case 'single-elim':
        case 'singleelimination':
        case 'single-elimination':
            return generateSingleEliminationBracket(participants);
            
        case 'doubleelim':
        case 'double-elim':
        case 'doubleelimination':
        case 'double-elimination':
            return generateDoubleEliminationBracket(participants);
            
        case 'roundrobin':
        case 'round-robin':
            return generateRoundRobinSchedule(participants);
            
        default:
            throw new Error(`Unsupported tournament format: ${format}`);
    }
}

// Export the main generator
module.exports = {
    generateBracket
};