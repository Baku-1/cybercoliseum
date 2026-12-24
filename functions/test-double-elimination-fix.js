const admin = require('firebase-admin');
const { generateBracket } = require('./bracketGenerator');
const { handleDoubleEliminationProgression } = require('./manualProgressionHandlers');

// Initialize Firebase Admin for testing
if (!admin.apps.length) {
    admin.initializeApp();
}

/**
 * Test to verify double elimination tournaments don't complete prematurely
 */
async function testDoubleEliminationFix() {
    console.log('🧪 Testing double elimination completion fix...\n');

    try {
        // Test participants
        const participants = [
            { id: 'player1', name: 'Player 1', walletAddress: '0x1234567890123456789012345678901234567890' },
            { id: 'player2', name: 'Player 2', walletAddress: '0x2345678901234567890123456789012345678901' },
            { id: 'player3', name: 'Player 3', walletAddress: '0x3456789012345678901234567890123456789012' },
            { id: 'player4', name: 'Player 4', walletAddress: '0x4567890123456789012345678901234567890123' },
            { id: 'player5', name: 'Player 5', walletAddress: '0x5678901234567890123456789012345678901234' },
            { id: 'player6', name: 'Player 6', walletAddress: '0x6789012345678901234567890123456789012345' },
            { id: 'player7', name: 'Player 7', walletAddress: '0x7890123456789012345678901234567890123456' },
            { id: 'player8', name: 'Player 8', walletAddress: '0x8901234567890123456789012345678901234567' }
        ];
        
        // Generate double elimination bracket
        const bracketData = generateBracket(participants, 'double-elimination');
        
        console.log('✅ Double elimination bracket generated successfully');
        console.log(`📊 Bracket stats:`, {
            format: bracketData.format,
            rounds: bracketData.rounds.length,
            totalMatches: Object.keys(bracketData.matchesById).length,
            winnersBracketMatches: Object.values(bracketData.matchesById).filter(m => m.isUpperBracket).length,
            losersBracketMatches: Object.values(bracketData.matchesById).filter(m => !m.isUpperBracket).length
        });
        
        // Test first match completion
        const firstMatch = Object.values(bracketData.matchesById).find(m => m.isUpperBracket && m.status === 'PENDING');
        if (!firstMatch) {
            throw new Error('No pending winners bracket match found');
        }
        
        console.log(`\n🏆 Testing first match completion: ${firstMatch.id}`);
        
        // Complete the first match
        const completedMatch = {
            ...firstMatch,
            status: 'completed',
            winnerId: firstMatch.participant1Id,
            loserId: firstMatch.participant2Id,
            score: { participant1: 1, participant2: 0 }
        };
        
        // Check if nextMatchId and nextLoserMatchId are set
        if (!completedMatch.nextMatchId && !completedMatch.nextLoserMatchId) {
            throw new Error('First match has no next match IDs - progression will fail!');
        }
        
        console.log(`✅ First match has proper progression:`, {
            nextMatchId: completedMatch.nextMatchId,
            nextLoserMatchId: completedMatch.nextLoserMatchId
        });
        
        // Test progression logic
        const mockTransaction = {
            update: (ref, data) => {
                console.log('❌ Tournament should NOT be marked as completed after first match!');
                throw new Error('Tournament incorrectly marked as completed after first match');
            }
        };
        
        const mockTournamentRef = {};
        
        // This should NOT mark the tournament as completed
        await handleDoubleEliminationProgression(
            mockTransaction, 
            { bracketData }, 
            completedMatch, 
            mockTournamentRef
        );
        
        console.log('✅ Progression handled correctly - tournament not marked as completed');
        
        // Test grand final completion
        const grandFinal = Object.values(bracketData.matchesById).find(m => m.identifier === "Grand Final");
        if (!grandFinal) {
            throw new Error('Grand Final match not found');
        }
        
        console.log(`\n🏆 Testing Grand Final completion: ${grandFinal.id}`);
        
        const completedGrandFinal = {
            ...grandFinal,
            status: 'completed',
            winnerId: grandFinal.participant1Id,
            loserId: grandFinal.participant2Id,
            score: { participant1: 1, participant2: 0 }
        };
        
        let tournamentCompleted = false;
        const mockTransactionForFinal = {
            update: (ref, data) => {
                if (data.status === 'completed') {
                    tournamentCompleted = true;
                    console.log('✅ Tournament correctly marked as completed after Grand Final');
                }
            }
        };
        
        // This SHOULD mark the tournament as completed
        await handleDoubleEliminationProgression(
            mockTransactionForFinal, 
            { bracketData }, 
            completedGrandFinal, 
            mockTournamentRef
        );
        
        if (!tournamentCompleted) {
            throw new Error('Tournament should be marked as completed after Grand Final');
        }
        
        console.log('\n🎯 Double elimination fix test completed successfully!');
        console.log('✅ Tournaments will no longer be marked as completed prematurely');
        
    } catch (error) {
        console.error('❌ Double elimination fix test failed:', error.message);
        throw error;
    }
}

// Run the test if this file is executed directly
if (require.main === module) {
    testDoubleEliminationFix()
        .then(() => {
            console.log('\n✅ All tests passed! Double elimination bug is fixed.');
            process.exit(0);
        })
        .catch(error => {
            console.error('💥 Test failed:', error);
            process.exit(1);
        });
}

module.exports = {
    testDoubleEliminationFix
}; 