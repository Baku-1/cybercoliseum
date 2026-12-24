// test-production-tournament.js
// Test the actual production tournament bracket generation and match submission logic

const { generateBracketForTournament } = require('./functions/generateBracketForTournament');
const { updateMatchResultWithBracketsManager } = require('./functions/updateMatchResultWithBracketsManager');

console.log('🏆 Production Tournament Test: 17 Participants\n');

// Mock Firebase Admin for testing
const admin = require('firebase-admin');
if (!admin.apps.length) {
    admin.initializeApp({
        projectId: 'test-project'
    });
}

// Mock tournament data
const mockTournamentData = {
    tournamentId: 'test-tournament-17',
    tournamentName: 'Test Tournament 17 Players',
    tournamentFormat: '1v1',
    status: 'live',
    participants: [
        '0x1111111111111111111111111111111111111111',
        '0x2222222222222222222222222222222222222222',
        '0x3333333333333333333333333333333333333333',
        '0x4444444444444444444444444444444444444444',
        '0x5555555555555555555555555555555555555555',
        '0x6666666666666666666666666666666666666666',
        '0x7777777777777777777777777777777777777777',
        '0x8888888888888888888888888888888888888888',
        '0x9999999999999999999999999999999999999999',
        '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
        '0xcccccccccccccccccccccccccccccccccccccccc',
        '0xdddddddddddddddddddddddddddddddddddddddd',
        '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
        '0xffffffffffffffffffffffffffffffffffffffff',
        '0x1234567890123456789012345678901234567890',
        '0x0987654321098765432109876543210987654321'
    ]
};

// Mock context for authentication
const mockContext = {
    auth: {
        uid: 'test-user',
        token: {
            wallet_address: '0x1111111111111111111111111111111111111111'
        }
    }
};

async function testProductionTournament() {
    try {
        console.log('📋 Step 1: Testing Bracket Generation');
        
        // Mock Firestore for bracket generation
        const mockFirestore = {
            collection: (name) => ({
                doc: (id) => ({
                    get: async () => ({
                        data: () => mockTournamentData
                    }),
                    set: async (data) => console.log('Mock set:', data),
                    update: async (data) => console.log('Mock update:', data)
                })
            }),
            runTransaction: async (callback) => {
                const mockTransaction = {
                    get: async (ref) => ({
                        exists: true,
                        data: () => mockTournamentData
                    }),
                    update: async (ref, data) => console.log('Mock transaction update:', data),
                    set: async (ref, data) => console.log('Mock transaction set:', data)
                };
                return await callback(mockTransaction);
            }
        };

        // Override admin.firestore for testing
        const originalFirestore = admin.firestore;
        admin.firestore = () => mockFirestore;

        console.log('✅ Mock Firestore initialized');

        // Test bracket generation
        console.log('\n🔍 Generating bracket for 17 participants...');
        const bracketData = await generateBracketForTournament('test-tournament-17');
        
        console.log('✅ Bracket generated successfully!');
        console.log(`📊 Bracket Statistics:`);
        console.log(`  Format: ${bracketData.format}`);
        console.log(`  Participants: ${bracketData.participants.length}`);
        console.log(`  Rounds: ${bracketData.rounds.length}`);
        console.log(`  Total Matches: ${Object.keys(bracketData.matchesById).length}`);

        // Analyze Round 1
        const round1Matches = Object.values(bracketData.matchesById).filter(match => 
            match.id.startsWith('WBR1') && match.isUpperBracket
        );
        
        console.log(`\n📋 Round 1 Analysis:`);
        console.log(`  Matches in Round 1: ${round1Matches.length}`);
        
        // Count participants in Round 1
        const round1Participants = new Set();
        round1Matches.forEach(match => {
            if (match.participant1Id && !match.participant1Id.startsWith('TBD_')) {
                round1Participants.add(match.participant1Id);
            }
            if (match.participant2Id && !match.participant2Id.startsWith('TBD_')) {
                round1Participants.add(match.participant2Id);
            }
        });
        
        console.log(`  Participants in Round 1: ${round1Participants.size}`);
        console.log(`  Expected participants: 17`);
        
        if (round1Participants.size === 17) {
            console.log('✅ All 17 participants are in Round 1!');
        } else {
            console.log(`❌ Missing participants: ${17 - round1Participants.size} participants not in Round 1`);
        }

        // Show Round 1 matches
        console.log('\n🔍 Round 1 Match Details:');
        round1Matches.forEach((match, index) => {
            const p1 = match.participant1Id ? match.participant1Id.substring(0, 10) + '...' : 'TBD';
            const p2 = match.participant2Id ? match.participant2Id.substring(0, 10) + '...' : 'TBD';
            console.log(`  ${match.id}: ${p1} vs ${p2}`);
        });

        // Test match submission
        console.log('\n📋 Step 2: Testing Match Submission');
        
        // Find first match to test
        const firstMatch = round1Matches[0];
        if (firstMatch) {
            console.log(`Testing match submission for: ${firstMatch.id}`);
            
            const matchResult = {
                tournamentId: 'test-tournament-17',
                matchId: firstMatch.id,
                result: {
                    winnerId: firstMatch.participant1Id,
                    loserId: firstMatch.participant2Id,
                    score: { participant1: 2, participant2: 0 }
                },
                userWalletAddress: '0x1111111111111111111111111111111111111111'
            };

            try {
                const result = await updateMatchResultWithBracketsManager(matchResult, mockContext);
                console.log('✅ Match submission successful!');
                console.log('Result:', result);
            } catch (error) {
                console.log('❌ Match submission failed:', error.message);
            }
        }

        // Test Redemption Match detection
        console.log('\n📋 Step 3: Testing Redemption Match Detection');
        
        // Simulate completing all Round 1 matches
        const completedMatches = round1Matches.map(match => ({
            ...match,
            status: 'completed',
            winnerId: match.participant1Id,
            loserId: match.participant2Id
        }));
        
        const { detectRedemptionMatchNeeded } = require('./functions/bracketGenerator');
        const redemptionCheck = detectRedemptionMatchNeeded(completedMatches);
        
        console.log(`Losers from Round 1: ${redemptionCheck.loserCount}`);
        console.log(`Redemption Match needed: ${redemptionCheck.needsRedemption ? 'Yes' : 'No'}`);
        
        if (redemptionCheck.needsRedemption) {
            console.log('🔄 Redemption Match would be triggered!');
            console.log(`Loser pool: ${redemptionCheck.loserPool.map(id => id.substring(0, 10) + '...').join(', ')}`);
        } else {
            console.log('✅ No redemption match needed (even number of losers)');
        }

        console.log('\n🎉 Production tournament test completed successfully!');
        
    } catch (error) {
        console.error('❌ Error during production test:', error);
        console.error('Stack trace:', error.stack);
    }
}

// Run the test
testProductionTournament(); 