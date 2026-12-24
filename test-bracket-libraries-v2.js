const { BracketsManager } = require('brackets-manager');
const tournament = require('tournament');

console.log('=== Testing brackets-manager and tournament libraries ===\n');

// Test brackets-manager
console.log('brackets-manager version:', require('brackets-manager/package.json').version);
console.log('tournament version:', require('tournament/package.json').version);

// Test brackets-manager
console.log('\n--- Testing brackets-manager ---');
try {
    const manager = new BracketsManager({
        // In-memory storage for testing
        storage: {
            insert: () => Promise.resolve(),
            select: () => Promise.resolve([]),
            update: () => Promise.resolve(),
            delete: () => Promise.resolve()
        }
    });

    // Create a tournament
    const tournamentData = {
        name: 'Test Tournament',
        tournamentId: 1,
        type: 'single_elimination',
        seeding: [
            'Player 1',
            'Player 2', 
            'Player 3',
            'Player 4',
            'Player 5',
            'Player 6',
            'Player 7',
            'Player 8'
        ],
        settings: {
            grandFinal: 'simple'
        }
    };

    console.log('Tournament data structure:', tournamentData);
    console.log('brackets-manager supports:', Object.getOwnPropertyNames(BracketsManager.prototype));

} catch (error) {
    console.error('Error testing brackets-manager:', error);
}

// Test tournament library
console.log('\n--- Testing tournament library ---');
try {
    // Create a single elimination tournament
    const tourney = tournament.singleElimination([
        'Player 1',
        'Player 2',
        'Player 3', 
        'Player 4'
    ]);

    console.log('Tournament structure:', tourney);
    console.log('Available tournament types:', Object.keys(tournament));
    console.log('Tournament methods:', Object.getOwnPropertyNames(tourney));

    // Test match progression
    console.log('\nTesting match progression:');
    const match = tourney.matches[0];
    console.log('First match:', match);
    
    if (match) {
        const result = tourney.score(match.id, [1, 0]); // Player 1 wins
        console.log('After scoring:', result);
    }

} catch (error) {
    console.error('Error testing tournament library:', error);
}

console.log('\n=== Comparison with current implementation ===');

// Import current implementation
const { generateBracket } = require('./functions/bracketGenerator');

try {
    const currentParticipants = [
        { id: 'player1', name: 'Player 1' },
        { id: 'player2', name: 'Player 2' },
        { id: 'player3', name: 'Player 3' },
        { id: 'player4', name: 'Player 4' },
        { id: 'player5', name: 'Player 5' },
        { id: 'player6', name: 'Player 6' },
        { id: 'player7', name: 'Player 7' },
        { id: 'player8', name: 'Player 8' }
    ];

    console.log('\n--- Current implementation analysis ---');
    console.log('Current participants:', currentParticipants.length);
    
    // Test single elimination
    const currentSingleBracket = generateBracket(currentParticipants, 'single-elimination');
    console.log('Current single elimination:');
    console.log('- Format:', currentSingleBracket.format);
    console.log('- Rounds:', currentSingleBracket.rounds.length);
    console.log('- Total matches:', Object.keys(currentSingleBracket.matchesById).length);
    console.log('- Participants:', currentSingleBracket.participants.length);

    // Test double elimination
    const currentDoubleBracket = generateBracket(currentParticipants, 'double-elimination');
    console.log('\nCurrent double elimination:');
    console.log('- Format:', currentDoubleBracket.format);
    console.log('- Rounds:', currentDoubleBracket.rounds.length);
    console.log('- Total matches:', Object.keys(currentDoubleBracket.matchesById).length);
    console.log('- Participants:', currentDoubleBracket.participants.length);

    // Analyze match structure
    console.log('\n--- Match structure analysis ---');
    const sampleMatch = Object.values(currentSingleBracket.matchesById)[0];
    console.log('Sample match structure:', {
        id: sampleMatch.id,
        participant1Id: sampleMatch.participant1Id,
        participant2Id: sampleMatch.participant2Id,
        status: sampleMatch.status,
        roundIndex: sampleMatch.roundIndex,
        matchIndexInRound: sampleMatch.matchIndexInRound
    });

} catch (error) {
    console.error('Error testing current implementation:', error);
}

console.log('\n=== Feature comparison ===');
console.log('Current implementation features:');
console.log('- Single elimination ✓');
console.log('- Double elimination ✓');
console.log('- Custom participant IDs ✓');
console.log('- Match status tracking ✓');
console.log('- Round structure ✓');
console.log('- Team support (planned) ✓');
console.log('- Sub-bracket support (planned) ✓');

console.log('\nbrackets-manager features:');
console.log('- Single elimination ✓');
console.log('- Double elimination ✓');
console.log('- Round-robin ✓');
console.log('- Swiss system ✓');
console.log('- Database integration ✓');
console.log('- Match progression ✓');
console.log('- Participant management ✓');

console.log('\ntournament library features:');
console.log('- Single elimination ✓');
console.log('- Double elimination ✓');
console.log('- Round-robin ✓');
console.log('- Swiss system ✓');
console.log('- Match scoring ✓');
console.log('- Tournament progression ✓');
console.log('- Simple API ✓'); 