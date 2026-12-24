const bracketGenerator = require('bracket-generator');
const bracketData = require('bracket-data');

console.log('=== Testing bracket-generator and bracket-data libraries ===\n');

// Test bracket-generator
console.log('bracket-generator version:', require('bracket-generator/package.json').version);
console.log('Available functions:', Object.keys(bracketGenerator));

// Test bracket-data
console.log('\nbracket-data version:', require('bracket-data/package.json').version);
console.log('Available data:', Object.keys(bracketData));

// Test generating a simple bracket
console.log('\n=== Testing bracket generation ===');

try {
    // Create sample participants
    const participants = [
        { id: 'player1', name: 'Player 1' },
        { id: 'player2', name: 'Player 2' },
        { id: 'player3', name: 'Player 3' },
        { id: 'player4', name: 'Player 4' },
        { id: 'player5', name: 'Player 5' },
        { id: 'player6', name: 'Player 6' },
        { id: 'player7', name: 'Player 7' },
        { id: 'player8', name: 'Player 8' }
    ];

    console.log('Participants:', participants.map(p => p.name));

    // Test bracket-generator
    console.log('\n--- Testing bracket-generator ---');
    const generatedBracket = bracketGenerator({
        size: participants.length,
        winners: 'single'
    });
    
    console.log('Generated bracket structure:');
    console.log(JSON.stringify(generatedBracket, null, 2));

    // Test bracket-data
    console.log('\n--- Testing bracket-data ---');
    const data = bracketData.get({
        year: '2024',
        sport: 'ncaab'
    });
    
    console.log('Available regions:', Object.keys(data));
    console.log('Sample region data:', data[Object.keys(data)[0]]);

} catch (error) {
    console.error('Error testing libraries:', error);
}

console.log('\n=== Comparison with current implementation ===');

// Import current implementation
const { generateBracket } = require('./functions/bracketGenerator');

try {
    const currentParticipants = [
        { id: 'player1', name: 'Player 1' },
        { id: 'player2', name: 'Player 2' },
        { id: 'player3', name: 'Player 3' },
        { id: 'player4', name: 'Player 4' }
    ];

    console.log('\n--- Current implementation (single elimination) ---');
    const currentBracket = generateBracket(currentParticipants, 'single-elimination');
    console.log('Current bracket format:', currentBracket.format);
    console.log('Current bracket rounds:', currentBracket.rounds.length);
    console.log('Current bracket matches:', Object.keys(currentBracket.matchesById).length);

    console.log('\n--- Current implementation (double elimination) ---');
    const currentDoubleBracket = generateBracket(currentParticipants, 'double-elimination');
    console.log('Current double bracket format:', currentDoubleBracket.format);
    console.log('Current double bracket rounds:', currentDoubleBracket.rounds.length);
    console.log('Current double bracket matches:', Object.keys(currentDoubleBracket.matchesById).length);

} catch (error) {
    console.error('Error testing current implementation:', error);
} 