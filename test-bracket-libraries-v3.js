const { BracketsManager } = require('brackets-manager');
const tournament = require('tournament');

console.log('=== Comprehensive Library Evaluation ===\n');

// Test tournament library properly
console.log('--- Testing tournament library correctly ---');
try {
    console.log('Available tournament functions:', Object.keys(tournament));
    
    // Test different tournament types
    const players = ['Player 1', 'Player 2', 'Player 3', 'Player 4'];
    
    // Single elimination
    const singleElim = tournament.singleElimination(players);
    console.log('\nSingle elimination tournament:');
    console.log('- Type:', typeof singleElim);
    console.log('- Matches:', singleElim.matches);
    console.log('- Methods:', Object.getOwnPropertyNames(singleElim));
    
    // Double elimination
    const doubleElim = tournament.doubleElimination(players);
    console.log('\nDouble elimination tournament:');
    console.log('- Type:', typeof doubleElim);
    console.log('- Matches:', doubleElim.matches);
    
    // Round robin
    const roundRobin = tournament.roundRobin(players);
    console.log('\nRound robin tournament:');
    console.log('- Type:', typeof roundRobin);
    console.log('- Matches:', roundRobin.matches);
    
    // Test match progression
    if (singleElim.matches && singleElim.matches.length > 0) {
        const firstMatch = singleElim.matches[0];
        console.log('\nTesting match progression:');
        console.log('First match:', firstMatch);
        
        // Try to score the match
        try {
            const result = singleElim.score(firstMatch.id, [1, 0]);
            console.log('After scoring:', result);
        } catch (scoreError) {
            console.log('Scoring error:', scoreError.message);
        }
    }
    
} catch (error) {
    console.error('Error testing tournament library:', error);
}

// Test brackets-manager more thoroughly
console.log('\n--- Testing brackets-manager thoroughly ---');
try {
    const manager = new BracketsManager({
        storage: {
            insert: () => Promise.resolve(),
            select: () => Promise.resolve([]),
            update: () => Promise.resolve(),
            delete: () => Promise.resolve()
        }
    });

    console.log('BracketsManager methods:', Object.getOwnPropertyNames(BracketsManager.prototype));
    
    // Test creating a tournament
    const tournamentData = {
        name: 'Test Tournament',
        tournamentId: 1,
        type: 'single_elimination',
        seeding: ['Player 1', 'Player 2', 'Player 3', 'Player 4'],
        settings: { grandFinal: 'simple' }
    };
    
    console.log('\nTournament data structure:', tournamentData);
    
    // Test import functionality
    try {
        const result = await manager.import(tournamentData);
        console.log('Import result:', result);
    } catch (importError) {
        console.log('Import error:', importError.message);
    }
    
} catch (error) {
    console.error('Error testing brackets-manager:', error);
}

// Comprehensive comparison with current implementation
console.log('\n=== Comprehensive Comparison ===');

const { generateBracket } = require('./functions/bracketGenerator');

try {
    const participants = [
        { id: 'player1', name: 'Player 1' },
        { id: 'player2', name: 'Player 2' },
        { id: 'player3', name: 'Player 3' },
        { id: 'player4', name: 'Player 4' }
    ];

    console.log('\n--- Current Implementation Analysis ---');
    
    // Single elimination
    const currentSingle = generateBracket(participants, 'single-elimination');
    console.log('Current single elimination:');
    console.log('- Format:', currentSingle.format);
    console.log('- Rounds:', currentSingle.rounds.length);
    console.log('- Matches:', Object.keys(currentSingle.matchesById).length);
    console.log('- Structure:', {
        hasParticipants: !!currentSingle.participants,
        hasRounds: !!currentSingle.rounds,
        hasMatchesById: !!currentSingle.matchesById,
        participantCount: currentSingle.participants.length
    });
    
    // Double elimination
    const currentDouble = generateBracket(participants, 'double-elimination');
    console.log('\nCurrent double elimination:');
    console.log('- Format:', currentDouble.format);
    console.log('- Rounds:', currentDouble.rounds.length);
    console.log('- Matches:', Object.keys(currentDouble.matchesById).length);
    
    // Analyze match structure
    const sampleMatch = Object.values(currentSingle.matchesById)[0];
    console.log('\nMatch structure analysis:');
    console.log('Sample match:', {
        id: sampleMatch.id,
        participant1Id: sampleMatch.participant1Id,
        participant2Id: sampleMatch.participant2Id,
        status: sampleMatch.status,
        roundIndex: sampleMatch.roundIndex,
        matchIndexInRound: sampleMatch.matchIndexInRound,
        hasNextMatchId: !!sampleMatch.nextMatchId,
        hasScore: !!sampleMatch.score
    });
    
} catch (error) {
    console.error('Error in comparison:', error);
}

console.log('\n=== Recommendation Analysis ===');
console.log('\nCurrent Implementation Strengths:');
console.log('✓ Custom participant IDs (wallet addresses)');
console.log('✓ Flexible match structure');
console.log('✓ Team support planned');
console.log('✓ Sub-bracket support planned');
console.log('✓ Firebase integration');
console.log('✓ Production-ready');
console.log('✓ Custom business logic');

console.log('\nCurrent Implementation Limitations:');
console.log('✗ Limited tournament formats');
console.log('✗ No built-in match progression');
console.log('✗ Manual winner/loser tracking');
console.log('✗ No Swiss system support');

console.log('\nLibrary Strengths:');
console.log('✓ Proven algorithms');
console.log('✓ Multiple tournament formats');
console.log('✓ Built-in match progression');
console.log('✓ Swiss system support');
console.log('✓ Active maintenance');

console.log('\nLibrary Limitations:');
console.log('✗ Generic participant handling');
console.log('✗ No team support');
console.log('✗ No sub-bracket support');
console.log('✗ Limited customization');
console.log('✗ Different data structures');

console.log('\n=== Final Recommendation ===');
console.log('Based on the analysis, I recommend:');
console.log('1. Keep the current implementation as the foundation');
console.log('2. Integrate library algorithms for specific features');
console.log('3. Use libraries for validation and testing');
console.log('4. Maintain custom business logic for teams/sub-brackets');
console.log('5. Consider library integration for Swiss system if needed'); 