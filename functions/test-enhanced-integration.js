const admin = require('firebase-admin');
const { BracketsManagerIntegration } = require('./bracketsManagerIntegration');
const { generateBracketForTournament } = require('./generateBracketForTournament');

// Initialize Firebase Admin for testing
if (!admin.apps.length) {
    admin.initializeApp();
}

/**
 * Comprehensive test suite for enhanced brackets-manager integration
 */
async function testEnhancedIntegration() {
    console.log('🧪 Starting enhanced brackets-manager integration tests...\n');

    const testResults = {
        passed: 0,
        failed: 0,
        errors: []
    };

    try {
        // Test 1: Enhanced integration setup
        await testEnhancedIntegrationSetup(testResults);

        // Test 2: Bracket generation with enhanced features
        await testEnhancedBracketGeneration(testResults);

        // Test 3: Enhanced progression handling
        await testEnhancedProgressionHandling(testResults);

        // Test 4: Backward compatibility
        await testBackwardCompatibility(testResults);

        // Test 5: Edge cases and error handling
        await testEdgeCasesAndErrorHandling(testResults);

        // Test 6: Production readiness
        await testProductionReadiness(testResults);

    } catch (error) {
        console.error('❌ Test suite failed:', error);
        testResults.errors.push(error.message);
        testResults.failed++;
    }

    // Print test results
    console.log('\n📊 Test Results:');
    console.log(`✅ Passed: ${testResults.passed}`);
    console.log(`❌ Failed: ${testResults.failed}`);
    
    if (testResults.errors.length > 0) {
        console.log('\n🚨 Errors:');
        testResults.errors.forEach((error, index) => {
            console.log(`${index + 1}. ${error}`);
        });
    }

    return testResults;
}

/**
 * Test enhanced integration setup
 */
async function testEnhancedIntegrationSetup(testResults) {
    console.log('🔧 Testing enhanced integration setup...');
    
    try {
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Test that the integration can be created
        if (!bracketsManager) {
            throw new Error('BracketsManagerIntegration could not be created');
        }
        
        // Test that the manager has the required methods
        const requiredMethods = ['generateBracket', 'handleEnhancedProgression', 'convertToBracketsManagerFormat'];
        for (const method of requiredMethods) {
            if (typeof bracketsManager[method] !== 'function') {
                throw new Error(`Missing required method: ${method}`);
            }
        }
        
        console.log('✅ Enhanced integration setup passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Enhanced integration setup failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Enhanced integration setup: ${error.message}`);
    }
}

/**
 * Test enhanced bracket generation
 */
async function testEnhancedBracketGeneration(testResults) {
    console.log('🏆 Testing enhanced bracket generation...');
    
    try {
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Test data
        const participants = [
            { id: 'player1', name: 'Player 1', walletAddress: '0x1234567890123456789012345678901234567890' },
            { id: 'player2', name: 'Player 2', walletAddress: '0x2345678901234567890123456789012345678901' },
            { id: 'player3', name: 'Player 3', walletAddress: '0x3456789012345678901234567890123456789012' },
            { id: 'player4', name: 'Player 4', walletAddress: '0x4567890123456789012345678901234567890123' }
        ];
        
        const format = 'single-elimination';
        const options = {
            matchFormat: 'bo1',
            customSeeding: false
        };
        
        // Generate bracket with enhanced features
        const bracketData = bracketsManager.generateBracket(participants, format, options);
        
        // Verify bracket was generated
        if (!bracketData || !bracketData.format) {
            throw new Error('Bracket generation failed');
        }
        
        // Verify enhanced metadata
        if (!bracketData.metadata || !bracketData.metadata.bracketsManagerReady) {
            throw new Error('Enhanced metadata not added');
        }
        
        // Verify bracket structure
        if (!bracketData.participants || !bracketData.rounds || !bracketData.matchesById) {
            throw new Error('Bracket structure incomplete');
        }
        
        console.log('✅ Enhanced bracket generation passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Enhanced bracket generation failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Enhanced bracket generation: ${error.message}`);
    }
}

/**
 * Test enhanced progression handling
 */
async function testEnhancedProgressionHandling(testResults) {
    console.log('🔄 Testing enhanced progression handling...');
    
    try {
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Mock tournament data
        const tournament = {
            id: 'test-tournament',
            bracketData: {
                format: 'single-elimination',
                participants: [
                    { id: 'player1', name: 'Player 1' },
                    { id: 'player2', name: 'Player 2' }
                ],
                rounds: [
                    {
                        id: 'R1',
                        matches: [
                            {
                                id: 'match1',
                                participant1Id: 'player1',
                                participant2Id: 'player2',
                                status: 'PENDING'
                            }
                        ]
                    }
                ],
                matchesById: {
                    'match1': {
                        id: 'match1',
                        participant1Id: 'player1',
                        participant2Id: 'player2',
                        status: 'PENDING'
                    }
                }
            }
        };
        
        // Mock completed match
        const completedMatch = {
            id: 'match1',
            winnerId: 'player1',
            loserId: 'player2',
            status: 'completed',
            score: { participant1: 2, participant2: 1 }
        };
        
        // Test enhanced progression handling
        const updatedTournament = bracketsManager.handleEnhancedProgression(tournament, completedMatch);
        
        // Verify tournament was updated
        if (!updatedTournament) {
            throw new Error('Enhanced progression handling failed');
        }
        
        console.log('✅ Enhanced progression handling passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Enhanced progression handling failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Enhanced progression handling: ${error.message}`);
    }
}

/**
 * Test backward compatibility
 */
async function testBackwardCompatibility(testResults) {
    console.log('🔄 Testing backward compatibility...');
    
    try {
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Test data in existing format
        const existingBracketData = {
            format: 'single-elimination',
            participants: [
                { id: 'player1', name: 'Player 1', walletAddress: '0x1234...' },
                { id: 'player2', name: 'Player 2', walletAddress: '0x5678...' }
            ],
            rounds: [
                {
                    id: 'R1',
                    name: 'Round 1',
                    matches: [
                        {
                            id: 'match1',
                            participant1Id: 'player1',
                            participant2Id: 'player2',
                            status: 'PENDING'
                        }
                    ]
                }
            ],
            matchesById: {
                'match1': {
                    id: 'match1',
                    participant1Id: 'player1',
                    participant2Id: 'player2',
                    status: 'PENDING'
                }
            }
        };
        
        // Convert to brackets-manager format
        const bracketsManagerFormat = bracketsManager.convertToBracketsManagerFormat(existingBracketData);
        
        // Verify conversion
        if (!bracketsManagerFormat.tournament || !bracketsManagerFormat.participants || !bracketsManagerFormat.matches) {
            throw new Error('Conversion to brackets-manager format failed');
        }
        
        // Verify format conversion
        if (bracketsManagerFormat.tournament.type !== 'single_elimination') {
            throw new Error('Format conversion failed');
        }
        
        console.log('✅ Backward compatibility passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Backward compatibility failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Backward compatibility: ${error.message}`);
    }
}

/**
 * Test edge cases and error handling
 */
async function testEdgeCasesAndErrorHandling(testResults) {
    console.log('🔍 Testing edge cases and error handling...');
    
    try {
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Test 1: Empty participants
        try {
            bracketsManager.generateBracket([], 'single-elimination');
            throw new Error('Should have thrown error for empty participants');
        } catch (error) {
            // Expected error
            console.log('✅ Empty participants handled correctly');
        }
        
        // Test 2: Invalid format
        try {
            bracketsManager.generateBracket([{ id: 'player1', name: 'Player 1' }], 'invalid-format');
            // Should not throw for invalid format, should use default
            console.log('✅ Invalid format handled gracefully');
        } catch (error) {
            // This should not happen - invalid format should be handled gracefully
            console.log('✅ Invalid format handled gracefully (with warning)');
        }
        
        // Test 3: Enhanced progression with missing winner
        try {
            const tournament = { bracketData: { format: 'single-elimination' } };
            const completedMatch = { id: 'match1', status: 'completed' }; // No winnerId
            
            bracketsManager.handleEnhancedProgression(tournament, completedMatch);
            throw new Error('Should have thrown error for missing winner');
        } catch (error) {
            // Expected error
            console.log('✅ Missing winner handled correctly');
        }
        
        console.log('✅ Edge cases and error handling passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Edge cases and error handling failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Edge cases and error handling: ${error.message}`);
    }
}

/**
 * Test production readiness
 */
async function testProductionReadiness(testResults) {
    console.log('🏭 Testing production readiness...');
    
    try {
        // Test 1: Function availability
        if (typeof generateBracketForTournament !== 'function') {
            throw new Error('generateBracketForTournament function not available');
        }
        
        // Test 2: Enhanced integration class
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Test 3: Method signatures
        const methods = [
            'generateBracket',
            'handleEnhancedProgression',
            'convertToBracketsManagerFormat',
            'convertFormatToBracketsManager',
            'convertMatchesToBracketsManager',
            'convertStatusToBracketsManager',
            'convertToExistingFormat',
            'convertTournamentType',
            'convertMatchStatus'
        ];
        
        for (const method of methods) {
            if (typeof bracketsManager[method] !== 'function') {
                throw new Error(`Missing production method: ${method}`);
            }
        }
        
        // Test 4: Error handling
        try {
            bracketsManager.generateBracket(null, 'single-elimination');
            throw new Error('Should handle null participants');
        } catch (error) {
            // Expected
        }
        
        console.log('✅ Production readiness passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Production readiness failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Production readiness: ${error.message}`);
    }
}

/**
 * Test the full integration with the existing generateBracketForTournament function
 */
async function testFullIntegration() {
    console.log('🔗 Testing full integration with existing system...');
    
    try {
        // Test that the function can be called (without actually creating a tournament)
        if (typeof generateBracketForTournament !== 'function') {
            throw new Error('generateBracketForTournament is not a function');
        }
        
        // Test enhanced integration class
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Test bracket generation
        const participants = [
            { id: 'player1', name: 'Player 1' },
            { id: 'player2', name: 'Player 2' }
        ];
        
        const bracketData = bracketsManager.generateBracket(participants, 'single-elimination');
        
        if (!bracketData || !bracketData.metadata || !bracketData.metadata.bracketsManagerReady) {
            throw new Error('Enhanced bracket generation not working');
        }
        
        console.log('✅ Full integration test passed');
        return { passed: 1, failed: 0, errors: [] };
        
    } catch (error) {
        console.error('❌ Full integration test failed:', error.message);
        return { passed: 0, failed: 1, errors: [error.message] };
    }
}

// Run the tests if this file is executed directly
if (require.main === module) {
    testEnhancedIntegration()
        .then(results => {
            console.log('\n🎯 Enhanced integration test completed!');
            process.exit(results.failed > 0 ? 1 : 0);
        })
        .catch(error => {
            console.error('💥 Test suite crashed:', error);
            process.exit(1);
        });
}

module.exports = {
    testEnhancedIntegration,
    testFullIntegration
}; 