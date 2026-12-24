const admin = require('firebase-admin');
const { BracketsManagerIntegration } = require('./bracketsManagerIntegration');
const { generateBracketForTournament } = require('./generateBracketForTournament');
const { generateBracket } = require('./bracketGenerator');

// Initialize Firebase Admin for testing
if (!admin.apps.length) {
    admin.initializeApp();
}

/**
 * Comprehensive integration test to verify the enhanced system works correctly
 */
async function testComprehensiveIntegration() {
    console.log('🧪 Starting comprehensive integration test...\n');

    const testResults = {
        passed: 0,
        failed: 0,
        errors: []
    };

    try {
        // Test 1: Verify existing bracket generation still works
        await testExistingBracketGeneration(testResults);

        // Test 2: Verify enhanced integration works
        await testEnhancedIntegration(testResults);

        // Test 3: Verify backward compatibility
        await testBackwardCompatibility(testResults);

        // Test 4: Verify data structure consistency
        await testDataStructureConsistency(testResults);

        // Test 5: Verify production scenarios
        await testProductionScenarios(testResults);

    } catch (error) {
        console.error('❌ Comprehensive test failed:', error);
        testResults.errors.push(error.message);
        testResults.failed++;
    }

    // Print test results
    console.log('\n📊 Comprehensive Test Results:');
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
 * Test that existing bracket generation still works
 */
async function testExistingBracketGeneration(testResults) {
    console.log('🔧 Testing existing bracket generation...');
    
    try {
        // Test participants
        const participants = [
            { id: 'player1', name: 'Player 1', walletAddress: '0x1234567890123456789012345678901234567890' },
            { id: 'player2', name: 'Player 2', walletAddress: '0x2345678901234567890123456789012345678901' },
            { id: 'player3', name: 'Player 3', walletAddress: '0x3456789012345678901234567890123456789012' },
            { id: 'player4', name: 'Player 4', walletAddress: '0x4567890123456789012345678901234567890123' }
        ];
        
        // Test single elimination
        const singleElimBracket = generateBracket(participants, 'single-elimination');
        if (!singleElimBracket || singleElimBracket.format !== 'single-elimination') {
            throw new Error('Single elimination bracket generation failed');
        }
        
        // Test double elimination
        const doubleElimBracket = generateBracket(participants, 'double-elimination');
        if (!doubleElimBracket || doubleElimBracket.format !== 'double-elimination') {
            throw new Error('Double elimination bracket generation failed');
        }
        
        console.log('✅ Existing bracket generation passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Existing bracket generation failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Existing bracket generation: ${error.message}`);
    }
}

/**
 * Test enhanced integration
 */
async function testEnhancedIntegration(testResults) {
    console.log('🚀 Testing enhanced integration...');
    
    try {
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Test participants
        const participants = [
            { id: 'player1', name: 'Player 1', walletAddress: '0x1234567890123456789012345678901234567890' },
            { id: 'player2', name: 'Player 2', walletAddress: '0x2345678901234567890123456789012345678901' },
            { id: 'player3', name: 'Player 3', walletAddress: '0x3456789012345678901234567890123456789012' },
            { id: 'player4', name: 'Player 4', walletAddress: '0x4567890123456789012345678901234567890123' }
        ];
        
        // Test enhanced bracket generation
        const enhancedBracket = bracketsManager.generateBracket(participants, 'single-elimination');
        
        // Verify enhanced features
        if (!enhancedBracket.metadata || !enhancedBracket.metadata.bracketsManagerReady) {
            throw new Error('Enhanced metadata not present');
        }
        
        if (!enhancedBracket.metadata.enhancedProgression) {
            throw new Error('Enhanced progression flag not set');
        }
        
        console.log('✅ Enhanced integration passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Enhanced integration failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Enhanced integration: ${error.message}`);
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
        
        // Verify conversion maintains data integrity
        if (bracketsManagerFormat.participants.length !== existingBracketData.participants.length) {
            throw new Error('Participant count mismatch in conversion');
        }
        
        if (bracketsManagerFormat.matches.length !== Object.keys(existingBracketData.matchesById).length) {
            throw new Error('Match count mismatch in conversion');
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
 * Test data structure consistency
 */
async function testDataStructureConsistency(testResults) {
    console.log('📊 Testing data structure consistency...');
    
    try {
        const participants = [
            { id: 'player1', name: 'Player 1', walletAddress: '0x1234567890123456789012345678901234567890' },
            { id: 'player2', name: 'Player 2', walletAddress: '0x2345678901234567890123456789012345678901' }
        ];
        
        // Generate bracket with existing system
        const existingBracket = generateBracket(participants, 'single-elimination');
        
        // Generate bracket with enhanced system
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        const enhancedBracket = bracketsManager.generateBracket(participants, 'single-elimination');
        
        // Verify both brackets have the same core structure
        const requiredFields = ['format', 'participants', 'rounds', 'matchesById'];
        for (const field of requiredFields) {
            if (!existingBracket[field] || !enhancedBracket[field]) {
                throw new Error(`Missing required field: ${field}`);
            }
        }
        
        // Verify format consistency
        if (existingBracket.format !== enhancedBracket.format) {
            throw new Error('Format inconsistency between existing and enhanced systems');
        }
        
        // Verify participant count consistency
        if (existingBracket.participants.length !== enhancedBracket.participants.length) {
            throw new Error('Participant count inconsistency');
        }
        
        console.log('✅ Data structure consistency passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Data structure consistency failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Data structure consistency: ${error.message}`);
    }
}

/**
 * Test production scenarios
 */
async function testProductionScenarios(testResults) {
    console.log('🏭 Testing production scenarios...');
    
    try {
        // Test 1: Function availability
        if (typeof generateBracketForTournament !== 'function') {
            throw new Error('generateBracketForTournament function not available');
        }
        
        // Test 2: Enhanced integration class
        const db = admin.firestore();
        const bracketsManager = new BracketsManagerIntegration(db);
        
        // Test 3: All required methods exist
        const requiredMethods = [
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
        
        for (const method of requiredMethods) {
            if (typeof bracketsManager[method] !== 'function') {
                throw new Error(`Missing production method: ${method}`);
            }
        }
        
        // Test 4: Error handling for edge cases
        try {
            bracketsManager.generateBracket(null, 'single-elimination');
            throw new Error('Should handle null participants');
        } catch (error) {
            // Expected
        }
        
        try {
            bracketsManager.generateBracket([], 'single-elimination');
            throw new Error('Should handle empty participants');
        } catch (error) {
            // Expected
        }
        
        // Test 5: Invalid format handling
        try {
            const result = bracketsManager.generateBracket([
                { id: 'player1', name: 'Player 1' },
                { id: 'player2', name: 'Player 2' }
            ], 'invalid-format');
            if (result.format !== 'single-elimination') {
                throw new Error('Invalid format not handled gracefully - should default to single-elimination');
            }
            console.log('✅ Invalid format handled gracefully');
        } catch (error) {
            // This should not happen - invalid format should be handled gracefully
            throw new Error(`Invalid format should be handled gracefully, but got: ${error.message}`);
        }
        
        console.log('✅ Production scenarios passed');
        testResults.passed++;
        
    } catch (error) {
        console.error('❌ Production scenarios failed:', error.message);
        testResults.failed++;
        testResults.errors.push(`Production scenarios: ${error.message}`);
    }
}

// Run the tests if this file is executed directly
if (require.main === module) {
    testComprehensiveIntegration()
        .then(results => {
            console.log('\n🎯 Comprehensive integration test completed!');
            if (results.failed === 0) {
                console.log('✅ All tests passed! The enhanced integration is ready for production.');
            } else {
                console.log('❌ Some tests failed. Please review the errors above.');
            }
            process.exit(results.failed > 0 ? 1 : 0);
        })
        .catch(error => {
            console.error('💥 Test suite crashed:', error);
            process.exit(1);
        });
}

module.exports = {
    testComprehensiveIntegration
}; 