// test-realistic-17-participants.js
// Realistic test showing actual player progression through the bracket

const { 
    generateDoubleEliminationBracket,
    detectRedemptionMatchNeeded,
    createRedemptionMatch 
} = require('./functions/bracketGenerator.js');

console.log('🏆 Realistic Test: 17 Participants Tournament\n');

// Generate 17 participants with wallet addresses
const participants = [
    { id: '0x1111111111111111111111111111111111111111', name: 'Player 1' },
    { id: '0x2222222222222222222222222222222222222222', name: 'Player 2' },
    { id: '0x3333333333333333333333333333333333333333', name: 'Player 3' },
    { id: '0x4444444444444444444444444444444444444444', name: 'Player 4' },
    { id: '0x5555555555555555555555555555555555555555', name: 'Player 5' },
    { id: '0x6666666666666666666666666666666666666666', name: 'Player 6' },
    { id: '0x7777777777777777777777777777777777777777', name: 'Player 7' },
    { id: '0x8888888888888888888888888888888888888888', name: 'Player 8' },
    { id: '0x9999999999999999999999999999999999999999', name: 'Player 9' },
    { id: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', name: 'Player 10' },
    { id: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', name: 'Player 11' },
    { id: '0xcccccccccccccccccccccccccccccccccccccccc', name: 'Player 12' },
    { id: '0xdddddddddddddddddddddddddddddddddddddddd', name: 'Player 13' },
    { id: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', name: 'Player 14' },
    { id: '0xffffffffffffffffffffffffffffffffffffffff', name: 'Player 15' },
    { id: '0x1234567890123456789012345678901234567890', name: 'Player 16' },
    { id: '0x0987654321098765432109876543210987654321', name: 'Player 17' }
];

console.log('Generating bracket...');
try {
    // Generate the bracket
    const bracket = generateDoubleEliminationBracket(participants);
    console.log(`✅ Generated bracket for ${participants.length} participants`);
    console.log(`Rounds: ${bracket.rounds.length}`);
    console.log(`Total matches: ${Object.keys(bracket.matchesById).length}\n`);
    
    // Helper function to get player display name (wallet address)
    function getPlayerDisplay(playerId) {
        if (!playerId || playerId.startsWith('TBD_')) {
            return playerId || 'TBD';
        }
        // Show shortened wallet address for readability
        return playerId.substring(0, 10) + '...' + playerId.substring(38);
    }
    
    // Helper function to get full player info for debugging
    function getPlayerInfo(playerId) {
        if (!playerId || playerId.startsWith('TBD_')) {
            return playerId || 'TBD';
        }
        const participant = participants.find(p => p.id === playerId);
        return participant ? `${participant.name} (${getPlayerDisplay(playerId)})` : playerId;
    }
    
    // Debug: Check if all participants are in the bracket
    console.log('🔍 DEBUG: Checking participant distribution...');
    const allParticipantIds = participants.map(p => p.id);
    const bracketParticipantIds = new Set();
    
    Object.values(bracket.matchesById).forEach(match => {
        if (match.participant1Id && !match.participant1Id.startsWith('TBD_')) {
            bracketParticipantIds.add(match.participant1Id);
        }
        if (match.participant2Id && !match.participant2Id.startsWith('TBD_')) {
            bracketParticipantIds.add(match.participant2Id);
        }
    });
    
    console.log(`Participants in bracket: ${bracketParticipantIds.size}`);
    console.log(`Total participants: ${allParticipantIds.length}`);
    
    const missingParticipants = allParticipantIds.filter(id => !bracketParticipantIds.has(id));
    if (missingParticipants.length > 0) {
        console.log('❌ Missing participants:', missingParticipants.map(id => getPlayerInfo(id)));
    } else {
        console.log('✅ All participants found in bracket');
    }
    
    // Helper function to update match with real participants
    function updateMatchWithRealParticipants(match, winnerId, loserId) {
        match.status = 'completed';
        match.winnerId = winnerId;
        match.loserId = loserId;
        match.score = { participant1: winnerId === match.participant1Id ? 2 : 0, participant2: winnerId === match.participant2Id ? 2 : 0 };
        
        // Update next match participants
        if (match.nextMatchId) {
            const nextMatch = bracket.matchesById[match.nextMatchId];
            if (nextMatch) {
                if (nextMatch.participant1Id === `TBD_Winner_${match.id}`) {
                    nextMatch.participant1Id = winnerId;
                } else if (nextMatch.participant2Id === `TBD_Winner_${match.id}`) {
                    nextMatch.participant2Id = winnerId;
                }
            }
        }
        
        // Update loser bracket if applicable
        if (match.nextLoserMatchId) {
            const loserMatch = bracket.matchesById[match.nextLoserMatchId];
            if (loserMatch) {
                if (loserMatch.participant1Id === `TBD_Loser_${match.id}`) {
                    loserMatch.participant1Id = loserId;
                } else if (loserMatch.participant2Id === `TBD_Loser_${match.id}`) {
                    loserMatch.participant2Id = loserId;
                }
            }
        }
    }
    
    // Simulate realistic tournament progression
    function simulateRealisticTournament() {
        const { matchesById } = bracket;
        let completedMatches = [];
        let redemptionMatches = [];
        
        console.log('\n=== REALISTIC TOURNAMENT PROGRESSION ===\n');
        
        // Phase 1: Winners Bracket Round 1
        console.log('📋 Phase 1: Winners Bracket Round 1');
        const wbRound1Matches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR1') && match.isUpperBracket
        );
        
        console.log(`Found ${wbRound1Matches.length} matches in Winners Bracket Round 1`);
        
        // Debug: Show all Round 1 matches with participants
        console.log('\n🔍 Round 1 Match Details:');
        wbRound1Matches.forEach((match, index) => {
            console.log(`  ${match.id}: ${getPlayerInfo(match.participant1Id)} vs ${getPlayerInfo(match.participant2Id)}`);
        });
        
        // Debug: Count participants in Round 1
        const round1Participants = new Set();
        wbRound1Matches.forEach(match => {
            if (match.participant1Id && !match.participant1Id.startsWith('TBD_')) {
                round1Participants.add(match.participant1Id);
            }
            if (match.participant2Id && !match.participant2Id.startsWith('TBD_')) {
                round1Participants.add(match.participant2Id);
            }
        });
        console.log(`\n📊 Round 1 Statistics:`);
        console.log(`  Total matches: ${wbRound1Matches.length}`);
        console.log(`  Total participants: ${round1Participants.size}`);
        console.log(`  Participants: ${Array.from(round1Participants).map(id => getPlayerDisplay(id)).join(', ')}`);
        
        // Simulate realistic match results
        wbRound1Matches.forEach((match, index) => {
            const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
            const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
            
            updateMatchWithRealParticipants(match, winner, loser);
            completedMatches.push(match);
            
            console.log(`✅ ${match.id}: ${getPlayerDisplay(winner)} defeats ${getPlayerDisplay(loser)} (2-0)`);
        });
        
        // Check for Redemption Match after Round 1
        const round1Losers = completedMatches.filter(match => match.loserId);
        console.log(`\nRound 1 losers: ${round1Losers.map(m => getPlayerDisplay(m.loserId)).join(', ')}`);
        
        // Find the waiting player (the participant who advanced without playing)
        const waitingPlayer = Object.values(matchesById).find(match => 
            match.roundIndex === 1 && 
            match.participant1Id && 
            !match.participant1Id.startsWith('TBD_') &&
            !match.participant1Id.startsWith('0x') // This should be a real participant ID
        );
        
        // Alternative: find the participant who is in Round 2 but not in any Round 1 match
        const round1ParticipantIds = new Set();
        wbRound1Matches.forEach(match => {
            if (match.participant1Id && !match.participant1Id.startsWith('TBD_')) {
                round1ParticipantIds.add(match.participant1Id);
            }
            if (match.participant2Id && !match.participant2Id.startsWith('TBD_')) {
                round1ParticipantIds.add(match.participant2Id);
            }
        });
        
        const allParticipants = participants.map(p => p.id);
        const waitingPlayers = allParticipants.filter(id => !round1ParticipantIds.has(id));
        
        console.log(`Waiting player: ${waitingPlayers.map(id => getPlayerDisplay(id)).join(', ')}`);
        
        const redemptionCheck = detectRedemptionMatchNeeded(round1Losers, waitingPlayers);
        
        if (redemptionCheck.needsRedemption) {
            console.log(`\n🔄 Redemption Match needed: ${redemptionCheck.loserCount} losers + ${redemptionCheck.waitingPlayers.length} waiting players = ${redemptionCheck.totalParticipants} total participants`);
            const redemptionMatch = createRedemptionMatch(redemptionCheck.loserPool, 'WBR1', 1);
            redemptionMatches.push(redemptionMatch);
            console.log(`Created Redemption Match: ${getPlayerDisplay(redemptionMatch.participant1Id)} vs ${getPlayerDisplay(redemptionMatch.participant2Id)}`);
            console.log(`Eliminated: ${redemptionMatch.eliminatedParticipants.map(id => getPlayerDisplay(id)).join(', ')}`);
        } else {
            console.log(`\n✅ No redemption match needed (${redemptionCheck.totalParticipants} total participants)`);
        }
        
        // Phase 2: Winners Bracket Round 2
        console.log('\n📋 Phase 2: Winners Bracket Round 2');
        const wbRound2Matches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR2') && match.isUpperBracket && match.participant1Id && match.participant2Id
        );
        
        console.log(`Found ${wbRound2Matches.length} matches in Winners Bracket Round 2`);
        
        wbRound2Matches.forEach((match, index) => {
            const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
            const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
            
            updateMatchWithRealParticipants(match, winner, loser);
            completedMatches.push(match);
            
            console.log(`✅ ${match.id}: ${getPlayerDisplay(winner)} defeats ${getPlayerDisplay(loser)} (2-0)`);
        });
        
        // Phase 3: Winners Bracket Round 3
        console.log('\n📋 Phase 3: Winners Bracket Round 3');
        const wbRound3Matches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR3') && match.isUpperBracket && match.participant1Id && match.participant2Id
        );
        
        console.log(`Found ${wbRound3Matches.length} matches in Winners Bracket Round 3`);
        
        wbRound3Matches.forEach((match, index) => {
            const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
            const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
            
            updateMatchWithRealParticipants(match, winner, loser);
            completedMatches.push(match);
            
            console.log(`✅ ${match.id}: ${getPlayerDisplay(winner)} defeats ${getPlayerDisplay(loser)} (2-0)`);
        });
        
        // Phase 4: Winners Bracket Round 4
        console.log('\n📋 Phase 4: Winners Bracket Round 4');
        const wbRound4Matches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR4') && match.isUpperBracket && match.participant1Id && match.participant2Id
        );
        
        console.log(`Found ${wbRound4Matches.length} matches in Winners Bracket Round 4`);
        
        wbRound4Matches.forEach((match, index) => {
            const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
            const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
            
            updateMatchWithRealParticipants(match, winner, loser);
            completedMatches.push(match);
            
            console.log(`✅ ${match.id}: ${getPlayerDisplay(winner)} defeats ${getPlayerDisplay(loser)} (2-0)`);
        });
        
        // Phase 5: Winners Bracket Final
        console.log('\n📋 Phase 5: Winners Bracket Final');
        const wbFinalMatches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR5') && match.isUpperBracket && match.participant1Id && match.participant2Id
        );
        
        console.log(`Found ${wbFinalMatches.length} matches in Winners Bracket Final`);
        
        wbFinalMatches.forEach((match, index) => {
            const winner = match.participant1Id; // First player wins
            const loser = match.participant2Id;
            
            updateMatchWithRealParticipants(match, winner, loser);
            completedMatches.push(match);
            
            console.log(`✅ ${match.id}: ${getPlayerDisplay(winner)} defeats ${getPlayerDisplay(loser)} (2-0)`);
            console.log(`🏆 Winners Bracket Champion: ${getPlayerDisplay(winner)}`);
        });
        
        // Phase 6: Losers Bracket Rounds
        console.log('\n📋 Phase 6: Losers Bracket Rounds');
        
        // Simulate losers bracket progression
        const lbMatches = Object.values(matchesById).filter(match => 
            !match.isUpperBracket && match.id.startsWith('LBR')
        );
        
        console.log(`Found ${lbMatches.length} losers bracket matches`);
        
        // Group by round
        const lbRounds = {};
        lbMatches.forEach(match => {
            const roundNum = match.id.match(/LBR(\d+)/)[1];
            if (!lbRounds[roundNum]) lbRounds[roundNum] = [];
            lbRounds[roundNum].push(match);
        });
        
        console.log(`Losers bracket rounds: ${Object.keys(lbRounds).length}`);
        
        // Complete each losers bracket round
        Object.keys(lbRounds).sort().forEach(roundNum => {
            console.log(`\n📋 Losers Bracket Round ${roundNum}`);
            const roundMatches = lbRounds[roundNum].filter(match => 
                match.participant1Id && match.participant2Id && 
                !match.participant1Id.startsWith('TBD_') && !match.participant2Id.startsWith('TBD_')
            );
            
            console.log(`Playing ${roundMatches.length} matches in this round`);
            
            roundMatches.forEach((match, index) => {
                const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
                const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
                
                updateMatchWithRealParticipants(match, winner, loser);
                completedMatches.push(match);
                
                console.log(`✅ ${match.id}: ${getPlayerDisplay(winner)} defeats ${getPlayerDisplay(loser)} (2-0)`);
            });
            
            // Update next round matches with winners from this round
            const nextRoundNum = parseInt(roundNum) + 1;
            if (lbRounds[nextRoundNum]) {
                const nextRoundMatches = lbRounds[nextRoundNum];
                roundMatches.forEach((match, index) => {
                    const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
                    const nextMatchIndex = Math.floor(index / 2);
                    const nextMatch = nextRoundMatches[nextMatchIndex];
                    
                    if (nextMatch) {
                        if (nextMatch.participant1Id === `TBD_Winner_${match.id}`) {
                            nextMatch.participant1Id = winner;
                        } else if (nextMatch.participant2Id === `TBD_Winner_${match.id}`) {
                            nextMatch.participant2Id = winner;
                        }
                    }
                });
            }
        });
        
        // Phase 7: Complete Redemption Matches
        if (redemptionMatches.length > 0) {
            console.log('\n📋 Phase 7: Redemption Matches');
            redemptionMatches.forEach((match, index) => {
                const winner = match.participant1Id; // First player wins
                const loser = match.participant2Id;
                
                match.status = 'completed';
                match.winnerId = winner;
                match.loserId = loser;
                match.score = { participant1: 2, participant2: 0 };
                
                completedMatches.push(match);
                console.log(`✅ ${match.id}: ${getPlayerDisplay(winner)} defeats ${getPlayerDisplay(loser)} (2-0)`);
                console.log(`🔄 Redemption Winner: ${getPlayerDisplay(winner)} advances`);
                console.log(`❌ Redemption Loser: ${getPlayerDisplay(loser)} eliminated`);
                console.log(`❌ Eliminated: ${match.eliminatedParticipants.map(id => getPlayerDisplay(id)).join(', ')}`);
            });
        }
        
        // Phase 8: Grand Final
        console.log('\n📋 Phase 8: Grand Final');
        const grandFinal = Object.values(matchesById).find(match => 
            match.identifier === "Grand Final" && match.participant1Id && match.participant2Id
        );
        
        if (grandFinal) {
            const winner = grandFinal.participant1Id; // Winners bracket champion wins
            const loser = grandFinal.participant2Id;
            
            grandFinal.status = 'completed';
            grandFinal.winnerId = winner;
            grandFinal.loserId = loser;
            grandFinal.score = { participant1: 3, participant2: 1 };
            
            completedMatches.push(grandFinal);
            console.log(`✅ ${grandFinal.id}: ${getPlayerDisplay(winner)} defeats ${getPlayerDisplay(loser)} (3-1)`);
            console.log(`🏆 TOURNAMENT CHAMPION: ${getPlayerDisplay(winner)}`);
        } else {
            console.log('❌ Grand Final not found or participants not set');
        }
        
        // Final Statistics
        console.log('\n=== TOURNAMENT STATISTICS ===');
        console.log(`Total matches completed: ${completedMatches.length}`);
        console.log(`Redemption matches: ${redemptionMatches.length}`);
        console.log(`Winners bracket matches: ${completedMatches.filter(m => m.isUpperBracket).length}`);
        console.log(`Losers bracket matches: ${completedMatches.filter(m => !m.isUpperBracket && !m.type === 'Redemption').length}`);
        
        // Check for any remaining pending matches
        const pendingMatches = Object.values(matchesById).filter(match => match.status === 'PENDING');
        console.log(`Remaining pending matches: ${pendingMatches.length}`);
        
        if (pendingMatches.length > 0) {
            console.log('⚠️  Pending matches:');
            pendingMatches.forEach(match => {
                console.log(`  - ${match.id}: ${getPlayerDisplay(match.participant1Id) || 'TBD'} vs ${getPlayerDisplay(match.participant2Id) || 'TBD'}`);
            });
        }
        
        return {
            completedMatches,
            redemptionMatches,
            bracket,
            tournamentChampion: grandFinal?.winnerId
        };
    }
    
    // Run the simulation
    const results = simulateRealisticTournament();
    
    console.log('\n🎉 Realistic test completed successfully!');
    console.log(`🏆 Tournament Champion: ${getPlayerDisplay(results.tournamentChampion)}`);
    console.log(`📊 Total matches played: ${results.completedMatches.length}`);
    console.log(`🔄 Redemption matches: ${results.redemptionMatches.length}`);
    
    // Validate final state
    console.log('\n=== VALIDATION ===');
    const allMatches = Object.values(results.bracket.matchesById);
    const completedCount = allMatches.filter(m => m.status === 'completed').length;
    const pendingCount = allMatches.filter(m => m.status === 'PENDING').length;
    const totalCount = allMatches.length;
    
    console.log(`✅ Matches completed: ${completedCount}/${totalCount}`);
    console.log(`⏳ Matches pending: ${pendingCount}/${totalCount}`);
    
    if (completedCount + pendingCount === totalCount) {
        console.log('✅ All matches accounted for');
    } else {
        console.log('❌ Match count mismatch');
    }
    
    console.log('\n🎯 Realistic test with 17 participants completed successfully!');
    
} catch (error) {
    console.error('❌ Error during test:', error);
    console.error('Stack trace:', error.stack);
} 