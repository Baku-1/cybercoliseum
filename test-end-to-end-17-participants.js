// test-end-to-end-17-participants.js
// Comprehensive end-to-end test for 17 participants
// Simulates complete tournament progression including Redemption Matches

const { 
    generateDoubleEliminationBracket,
    detectRedemptionMatchNeeded,
    createRedemptionMatch 
} = require('./functions/bracketGenerator.js');

console.log('🏆 End-to-End Test: 17 Participants Tournament\n');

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
    
    // Simulate tournament progression
    function simulateTournamentProgression() {
        const { matchesById } = bracket;
        let completedMatches = [];
        let redemptionMatches = [];
        
        console.log('=== TOURNAMENT PROGRESSION SIMULATION ===\n');
        
        // Phase 1: Complete Winners Bracket Round 1
        console.log('📋 Phase 1: Winners Bracket Round 1');
        const wbRound1Matches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR1') && match.isUpperBracket
        );
        
        console.log(`Found ${wbRound1Matches.length} matches in Winners Bracket Round 1`);
        
        // Simulate match results (alternating wins for variety)
        wbRound1Matches.forEach((match, index) => {
            const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
            const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
            
            match.status = 'completed';
            match.winnerId = winner;
            match.loserId = loser;
            match.score = { participant1: index % 2 === 0 ? 2 : 0, participant2: index % 2 === 0 ? 0 : 2 };
            
            completedMatches.push(match);
            console.log(`✅ ${match.id}: ${winner} defeats ${loser} (2-0)`);
        });
        
        // Check for Redemption Match after Round 1
        const round1Losers = completedMatches.filter(match => match.loserId);
        console.log(`\nRound 1 losers: ${round1Losers.map(m => m.loserId).join(', ')}`);
        const redemptionCheck = detectRedemptionMatchNeeded(round1Losers);
        
        if (redemptionCheck.needsRedemption) {
            console.log(`\n🔄 Redemption Match needed: ${redemptionCheck.loserCount} losers detected`);
            const redemptionMatch = createRedemptionMatch(redemptionCheck.loserPool, 'WBR1', 1);
            redemptionMatches.push(redemptionMatch);
            console.log(`Created Redemption Match: ${redemptionMatch.participant1Id} vs ${redemptionMatch.participant2Id}`);
            console.log(`Eliminated: ${redemptionMatch.eliminatedParticipants.join(', ')}`);
        } else {
            console.log(`\n✅ No redemption match needed (${redemptionCheck.loserCount} losers)`);
        }
        
        // Phase 2: Complete Winners Bracket Round 2
        console.log('\n📋 Phase 2: Winners Bracket Round 2');
        const wbRound2Matches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR2') && match.isUpperBracket
        );
        
        console.log(`Found ${wbRound2Matches.length} matches in Winners Bracket Round 2`);
        
        wbRound2Matches.forEach((match, index) => {
            const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
            const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
            
            match.status = 'completed';
            match.winnerId = winner;
            match.loserId = loser;
            match.score = { participant1: index % 2 === 0 ? 2 : 0, participant2: index % 2 === 0 ? 0 : 2 };
            
            completedMatches.push(match);
            console.log(`✅ ${match.id}: ${winner} defeats ${loser} (2-0)`);
        });
        
        // Phase 3: Complete Winners Bracket Round 3
        console.log('\n📋 Phase 3: Winners Bracket Round 3');
        const wbRound3Matches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR3') && match.isUpperBracket
        );
        
        console.log(`Found ${wbRound3Matches.length} matches in Winners Bracket Round 3`);
        
        wbRound3Matches.forEach((match, index) => {
            const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
            const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
            
            match.status = 'completed';
            match.winnerId = winner;
            match.loserId = loser;
            match.score = { participant1: index % 2 === 0 ? 2 : 0, participant2: index % 2 === 0 ? 0 : 2 };
            
            completedMatches.push(match);
            console.log(`✅ ${match.id}: ${winner} defeats ${loser} (2-0)`);
        });
        
        // Phase 4: Complete Winners Bracket Round 4
        console.log('\n📋 Phase 4: Winners Bracket Round 4');
        const wbRound4Matches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR4') && match.isUpperBracket
        );
        
        console.log(`Found ${wbRound4Matches.length} matches in Winners Bracket Round 4`);
        
        wbRound4Matches.forEach((match, index) => {
            const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
            const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
            
            match.status = 'completed';
            match.winnerId = winner;
            match.loserId = loser;
            match.score = { participant1: index % 2 === 0 ? 2 : 0, participant2: index % 2 === 0 ? 0 : 2 };
            
            completedMatches.push(match);
            console.log(`✅ ${match.id}: ${winner} defeats ${loser} (2-0)`);
        });
        
        // Phase 5: Complete Winners Bracket Round 5 (Final)
        console.log('\n📋 Phase 5: Winners Bracket Final');
        const wbFinalMatches = Object.values(matchesById).filter(match => 
            match.id.startsWith('WBR5') && match.isUpperBracket
        );
        
        console.log(`Found ${wbFinalMatches.length} matches in Winners Bracket Final`);
        
        wbFinalMatches.forEach((match, index) => {
            const winner = match.participant1Id; // First player wins
            const loser = match.participant2Id;
            
            match.status = 'completed';
            match.winnerId = winner;
            match.loserId = loser;
            match.score = { participant1: 2, participant2: 0 };
            
            completedMatches.push(match);
            console.log(`✅ ${match.id}: ${winner} defeats ${loser} (2-0)`);
            console.log(`🏆 Winners Bracket Champion: ${winner}`);
        });
        
        // Phase 6: Complete Losers Bracket Rounds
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
            lbRounds[roundNum].forEach((match, index) => {
                const winner = index % 2 === 0 ? match.participant1Id : match.participant2Id;
                const loser = index % 2 === 0 ? match.participant2Id : match.participant1Id;
                
                match.status = 'completed';
                match.winnerId = winner;
                match.loserId = loser;
                match.score = { participant1: index % 2 === 0 ? 2 : 0, participant2: index % 2 === 0 ? 0 : 2 };
                
                completedMatches.push(match);
                console.log(`✅ ${match.id}: ${winner} defeats ${loser} (2-0)`);
            });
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
                console.log(`✅ ${match.id}: ${winner} defeats ${loser} (2-0)`);
                console.log(`🔄 Redemption Winner: ${winner} advances`);
                console.log(`❌ Redemption Loser: ${loser} eliminated`);
                console.log(`❌ Eliminated: ${match.eliminatedParticipants.join(', ')}`);
            });
        }
        
        // Phase 8: Grand Final
        console.log('\n📋 Phase 8: Grand Final');
        const grandFinal = Object.values(matchesById).find(match => 
            match.identifier === "Grand Final"
        );
        
        if (grandFinal) {
            const winner = grandFinal.participant1Id; // Winners bracket champion wins
            const loser = grandFinal.participant2Id;
            
            grandFinal.status = 'completed';
            grandFinal.winnerId = winner;
            grandFinal.loserId = loser;
            grandFinal.score = { participant1: 3, participant2: 1 };
            
            completedMatches.push(grandFinal);
            console.log(`✅ ${grandFinal.id}: ${winner} defeats ${loser} (3-1)`);
            console.log(`🏆 TOURNAMENT CHAMPION: ${winner}`);
        } else {
            console.log('❌ Grand Final not found');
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
                console.log(`  - ${match.id}: ${match.participant1Id || 'TBD'} vs ${match.participant2Id || 'TBD'}`);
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
    const results = simulateTournamentProgression();
    
    console.log('\n🎉 End-to-end test completed successfully!');
    console.log(`🏆 Tournament Champion: ${results.tournamentChampion}`);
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
    
    console.log('\n🎯 End-to-end test with 17 participants completed successfully!');
    
} catch (error) {
    console.error('❌ Error during test:', error);
    console.error('Stack trace:', error.stack);
} 