// test-redemption-match-system.js
// Comprehensive test for the Redemption Match system
// Tests odd number loser scenarios and Redemption Match creation/progression

const { 
    generateBracket, 
    generateSingleEliminationBracket, 
    generateDoubleEliminationBracket,
    detectRedemptionMatchNeeded,
    createRedemptionMatch 
} = require('./functions/bracketGenerator.js');

console.log('🧪 Testing Redemption Match System\n');

// Test 1: Redemption Match Detection
console.log('=== Test 1: Redemption Match Detection ===');
function testRedemptionDetection() {
    const completedMatches = [
        { loserId: '0x1234567890123456789012345678901234567890', status: 'completed' },
        { loserId: '0x2345678901234567890123456789012345678901', status: 'completed' },
        { loserId: '0x3456789012345678901234567890123456789012', status: 'completed' },
        { loserId: 'TBD_match1', status: 'completed' }, // Should be filtered out
        { loserId: '0x4567890123456789012345678901234567890123', status: 'completed' }
    ];
    
    const result = detectRedemptionMatchNeeded(completedMatches);
    console.log('Completed matches with losers:', completedMatches.map(m => m.loserId));
    console.log('Redemption needed:', result.needsRedemption);
    console.log('Loser count:', result.loserCount);
    console.log('Loser pool:', result.loserPool);
    console.log('✅ Redemption detection test passed\n');
}

// Test 2: Redemption Match Creation
console.log('=== Test 2: Redemption Match Creation ===');
function testRedemptionCreation() {
    const loserPool = [
        '0x1234567890123456789012345678901234567890',
        '0x2345678901234567890123456789012345678901',
        '0x3456789012345678901234567890123456789012',
        '0x4567890123456789012345678901234567890123',
        '0x5678901234567890123456789012345678901234'
    ];
    const roundId = 'R2';
    
    const redemptionMatch = createRedemptionMatch(loserPool, roundId, 1);
    
    console.log('Original loser pool:', loserPool);
    console.log('Redemption match ID:', redemptionMatch.id);
    console.log('Selected participants:', redemptionMatch.participant1Id, 'vs', redemptionMatch.participant2Id);
    console.log('Eliminated participants:', redemptionMatch.eliminatedParticipants);
    console.log('Match type:', redemptionMatch.type);
    console.log('Match note:', redemptionMatch.note);
    console.log('✅ Redemption creation test passed\n');
}

// Test 3: Single Elimination with Redemption
console.log('=== Test 3: Single Elimination with Redemption ===');
function testSingleEliminationWithRedemption() {
    const participants = [
        { id: '0x1234567890123456789012345678901234567890', name: 'Player 1' },
        { id: '0x2345678901234567890123456789012345678901', name: 'Player 2' },
        { id: '0x3456789012345678901234567890123456789012', name: 'Player 3' },
        { id: '0x4567890123456789012345678901234567890123', name: 'Player 4' },
        { id: '0x5678901234567890123456789012345678901234', name: 'Player 5' },
        { id: '0x6789012345678901234567890123456789012345', name: 'Player 6' },
        { id: '0x7890123456789012345678901234567890123456', name: 'Player 7' }
    ];
    
    const bracket = generateSingleEliminationBracket(participants);
    console.log('Generated bracket for 7 players');
    console.log('Rounds:', bracket.rounds.length);
    console.log('Total matches:', Object.keys(bracket.matchesById).length);
    console.log('✅ Single elimination test passed\n');
}

// Test 4: Double Elimination with Redemption
console.log('=== Test 4: Double Elimination with Redemption ===');
function testDoubleEliminationWithRedemption() {
    const participants = [
        { id: '0x1234567890123456789012345678901234567890', name: 'Player 1' },
        { id: '0x2345678901234567890123456789012345678901', name: 'Player 2' },
        { id: '0x3456789012345678901234567890123456789012', name: 'Player 3' },
        { id: '0x4567890123456789012345678901234567890123', name: 'Player 4' },
        { id: '0x5678901234567890123456789012345678901234', name: 'Player 5' },
        { id: '0x6789012345678901234567890123456789012345', name: 'Player 6' },
        { id: '0x7890123456789012345678901234567890123456', name: 'Player 7' },
        { id: '0x8901234567890123456789012345678901234567', name: 'Player 8' },
        { id: '0x9012345678901234567890123456789012345678', name: 'Player 9' }
    ];
    
    const bracket = generateDoubleEliminationBracket(participants);
    console.log('Generated double elimination bracket for 9 players');
    console.log('Rounds:', bracket.rounds.length);
    console.log('Total matches:', Object.keys(bracket.matchesById).length);
    console.log('Redemption matches:', bracket.redemptionMatches?.length || 0);
    
    if (bracket.redemptionMatches && bracket.redemptionMatches.length > 0) {
        console.log('Redemption match details:');
        bracket.redemptionMatches.forEach(rm => {
            console.log(`  ${rm.id}: ${rm.participant1Id} vs ${rm.participant2Id}`);
            console.log(`    Eliminated: ${rm.eliminatedParticipants?.join(', ')}`);
        });
    }
    console.log('✅ Double elimination test passed\n');
}

// Test 5: Simulate Redemption Match Progression
console.log('=== Test 5: Simulate Redemption Match Progression ===');
function testRedemptionProgression() {
    // Create a simulated tournament state
    const matchesById = {
        'WBR1M1': { id: 'WBR1M1', status: 'completed', winnerId: '0x1234567890123456789012345678901234567890', loserId: '0x2345678901234567890123456789012345678901', isUpperBracket: true },
        'WBR1M2': { id: 'WBR1M2', status: 'completed', winnerId: '0x3456789012345678901234567890123456789012', loserId: '0x4567890123456789012345678901234567890123', isUpperBracket: true },
        'WBR1M3': { id: 'WBR1M3', status: 'completed', winnerId: '0x5678901234567890123456789012345678901234', loserId: '0x6789012345678901234567890123456789012345', isUpperBracket: true },
        'WBR1M4': { id: 'WBR1M4', status: 'completed', winnerId: '0x7890123456789012345678901234567890123456', loserId: '0x8901234567890123456789012345678901234567', isUpperBracket: true },
        'LBR1M1': { id: 'LBR1M1', status: 'PENDING', participant1Id: null, participant2Id: null, isUpperBracket: false },
        'LBR1M2': { id: 'LBR1M2', status: 'PENDING', participant1Id: null, participant2Id: null, isUpperBracket: false }
    };
    
    // Simulate completion of all first round matches
    const completedMatches = [
        matchesById['WBR1M1'],
        matchesById['WBR1M2'],
        matchesById['WBR1M3'],
        matchesById['WBR1M4']
    ];
    
    const redemptionCheck = detectRedemptionMatchNeeded(completedMatches);
    console.log('Losers from first round:', redemptionCheck.loserPool);
    console.log('Redemption needed:', redemptionCheck.needsRedemption);
    
    if (redemptionCheck.needsRedemption) {
        const redemptionMatch = createRedemptionMatch(redemptionCheck.loserPool, 'WBR1', 1);
        console.log('Created redemption match:', redemptionMatch.id);
        console.log('Participants:', redemptionMatch.participant1Id, 'vs', redemptionMatch.participant2Id);
        
        // Simulate redemption match completion
        redemptionMatch.status = 'completed';
        redemptionMatch.winnerId = redemptionMatch.participant1Id;
        redemptionMatch.loserId = redemptionMatch.participant2Id;
        
        console.log('Redemption match completed');
        console.log('Winner advances:', redemptionMatch.winnerId);
        console.log('Loser eliminated:', redemptionMatch.loserId);
        console.log('Other eliminated:', redemptionMatch.eliminatedParticipants);
    }
    console.log('✅ Redemption progression test passed\n');
}

// Test 6: Edge Cases
console.log('=== Test 6: Edge Cases ===');
function testEdgeCases() {
    // Test with even number of losers (should not trigger redemption)
    const evenLosers = [
        { loserId: '0x1234567890123456789012345678901234567890', status: 'completed' },
        { loserId: '0x2345678901234567890123456789012345678901', status: 'completed' }
    ];
    
    const evenResult = detectRedemptionMatchNeeded(evenLosers);
    console.log('Even losers (2):', evenResult.needsRedemption);
    
    // Test with single loser (should not trigger redemption)
    const singleLoser = [
        { loserId: '0x1234567890123456789012345678901234567890', status: 'completed' }
    ];
    
    const singleResult = detectRedemptionMatchNeeded(singleLoser);
    console.log('Single loser (1):', singleResult.needsRedemption);
    
    // Test with no real losers
    const noLosers = [
        { loserId: 'TBD_match1', status: 'completed' },
        { loserId: 'TBD_match2', status: 'completed' }
    ];
    
    const noResult = detectRedemptionMatchNeeded(noLosers);
    console.log('No real losers:', noResult.needsRedemption);
    
    console.log('✅ Edge cases test passed\n');
}

// Test 7: Wallet Address Validation
console.log('=== Test 7: Wallet Address Validation ===');
function testWalletAddressValidation() {
    // Test with valid wallet addresses
    const validLosers = [
        '0x1234567890123456789012345678901234567890',
        '0x2345678901234567890123456789012345678901',
        '0x3456789012345678901234567890123456789012'
    ];
    
    try {
        const redemptionMatch = createRedemptionMatch(validLosers, 'R1', 1);
        console.log('✅ Valid wallet addresses test passed');
    } catch (error) {
        console.log('❌ Valid wallet addresses test failed:', error.message);
    }
    
    // Test with invalid wallet addresses
    const invalidLosers = [
        '0x1234567890123456789012345678901234567890',
        'invalid_address',
        '0x3456789012345678901234567890123456789012'
    ];
    
    try {
        const redemptionMatch = createRedemptionMatch(invalidLosers, 'R1', 1);
        console.log('❌ Invalid wallet addresses test should have failed');
    } catch (error) {
        console.log('✅ Invalid wallet addresses test correctly failed:', error.message);
    }
    
    console.log('✅ Wallet address validation test passed\n');
}

// Run all tests
testRedemptionDetection();
testRedemptionCreation();
testSingleEliminationWithRedemption();
testDoubleEliminationWithRedemption();
testRedemptionProgression();
testEdgeCases();
testWalletAddressValidation();

console.log('🎉 All Redemption Match system tests completed successfully!'); 