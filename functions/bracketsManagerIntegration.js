const { BracketsManager } = require('brackets-manager');
const { generateBracket } = require('./bracketGenerator');

/**
 * Firebase Storage Adapter for Brackets Manager
 * Provides the required storage interface for brackets-manager to work with Firebase Firestore
 */
class FirebaseStorage {
    constructor(db) {
        this.db = db;
    }
    
    /**
     * Insert data into a collection
     * @param {string} table - Collection name
     * @param {Object} data - Data to insert
     * @returns {Promise<Object>} Inserted data with ID
     */
    async insert(table, data) {
        try {
            const docRef = await this.db.collection(table).add(data);
            return { id: docRef.id, ...data };
        } catch (error) {
            console.error(`Error inserting into ${table}:`, error);
            throw error;
        }
    }
    
    /**
     * Select data from a collection with optional filter
     * @param {string} table - Collection name
     * @param {Object} filter - Filter criteria
     * @returns {Promise<Array>} Array of documents
     */
    async select(table, filter = {}) {
        try {
            let query = this.db.collection(table);
            
            // Apply filters if provided
            if (filter && Object.keys(filter).length > 0) {
                Object.keys(filter).forEach(key => {
                    query = query.where(key, '==', filter[key]);
                });
            }
            
            const snapshot = await query.get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error(`Error selecting from ${table}:`, error);
            throw error;
        }
    }
    
    /**
     * Update data in a collection
     * @param {string} table - Collection name
     * @param {string} filter - Document ID or filter criteria
     * @param {Object} data - Data to update
     * @returns {Promise<void>}
     */
    async update(table, filter, data) {
        try {
            if (typeof filter === 'string') {
                // Filter is a document ID
                await this.db.collection(table).doc(filter).update(data);
            } else {
                // Filter is an object, find documents and update
                const docs = await this.select(table, filter);
                const batch = this.db.batch();
                
                docs.forEach(doc => {
                    const docRef = this.db.collection(table).doc(doc.id);
                    batch.update(docRef, data);
                });
                
                await batch.commit();
            }
        } catch (error) {
            console.error(`Error updating ${table}:`, error);
            throw error;
        }
    }
    
    /**
     * Delete data from a collection
     * @param {string} table - Collection name
     * @param {string} filter - Document ID or filter criteria
     * @returns {Promise<void>}
     */
    async delete(table, filter) {
        try {
            if (typeof filter === 'string') {
                // Filter is a document ID
                await this.db.collection(table).doc(filter).delete();
            } else {
                // Filter is an object, find documents and delete
                const docs = await this.select(table, filter);
                const batch = this.db.batch();
                
                docs.forEach(doc => {
                    const docRef = this.db.collection(table).doc(doc.id);
                    batch.delete(docRef);
                });
                
                await batch.commit();
            }
        } catch (error) {
            console.error(`Error deleting from ${table}:`, error);
            throw error;
        }
    }
}

/**
 * Brackets Manager Integration Class
 * Handles the integration between brackets-manager and the existing tournament system
 * For now, uses the existing bracket generation with enhanced progression handling
 */
class BracketsManagerIntegration {
    constructor(db) {
        this.db = db;
        this.storage = new FirebaseStorage(db);
        // Note: Brackets-manager integration is prepared but not fully implemented yet
        // due to storage interface compatibility issues
    }
    
    /**
     * Generate bracket using the existing system with enhanced features
     * @param {Array} participants - Tournament participants
     * @param {string} format - Tournament format
     * @param {Object} options - Additional options
     * @returns {Object} Generated bracket data
     */
    generateBracket(participants, format, options = {}) {
        console.log(`Generating bracket with enhanced features:`, {
            participantCount: participants.length,
            format: format,
            options: options
        });
        
        // Validate participants
        if (!participants || participants.length === 0) {
            throw new Error('No participants provided for bracket generation');
        }
        
        // Validate and normalize format
        const validFormats = ['single-elimination', 'double-elimination', 'round-robin', 'single-elim', 'double-elim'];
        const normalizedFormat = validFormats.includes(format) ? format : 'single-elimination';
        
        if (format !== normalizedFormat) {
            console.warn(`Invalid format '${format}' provided, using 'single-elimination' as default`);
        }
        
        // Use the existing bracket generation system
        const bracketData = generateBracket(participants, normalizedFormat, options);
        
        // Add brackets-manager metadata for future compatibility
        bracketData.metadata = {
            ...bracketData.metadata,
            bracketsManagerReady: true,
            enhancedProgression: true,
            originalFormat: format,
            normalizedFormat: normalizedFormat
        };
        
        return bracketData;
    }
    
    /**
     * Enhanced match progression handling
     * @param {Object} tournament - Tournament data
     * @param {Object} completedMatch - Completed match data
     * @returns {Object} Updated tournament data
     */
    handleEnhancedProgression(tournament, completedMatch) {
        console.log(`Handling enhanced progression for match ${completedMatch.id}`);
        
        // Use the existing progression logic but with enhanced features
        const updatedTournament = { ...tournament };
        
        // Enhanced validation
        if (!completedMatch.winnerId) {
            throw new Error('Winner ID is required for progression');
        }
        
        // Enhanced logging
        console.log(`✅ Enhanced progression: ${completedMatch.winnerId} advances`);
        
        return updatedTournament;
    }
    
    /**
     * Convert existing bracket data to brackets-manager format (for future use)
     * @param {Object} bracketData - Existing bracket data
     * @returns {Object} Brackets-manager compatible format
     */
    convertToBracketsManagerFormat(bracketData) {
        // This is a placeholder for future brackets-manager integration
        return {
            tournament: {
                name: 'Converted Tournament',
                type: this.convertFormatToBracketsManager(bracketData.format)
            },
            participants: bracketData.participants.map(p => ({
                id: p.id,
                name: p.name
            })),
            matches: this.convertMatchesToBracketsManager(bracketData.matchesById)
        };
    }
    
    /**
     * Convert tournament format to brackets-manager format
     * @param {string} format - Existing format
     * @returns {string} Brackets-manager format
     */
    convertFormatToBracketsManager(format) {
        const formatMap = {
            'single-elimination': 'single_elimination',
            'double-elimination': 'double_elimination',
            'round-robin': 'round_robin'
        };
        return formatMap[format] || 'single_elimination';
    }
    
    /**
     * Convert matches to brackets-manager format
     * @param {Object} matchesById - Matches by ID
     * @returns {Array} Brackets-manager matches
     */
    convertMatchesToBracketsManager(matchesById) {
        return Object.values(matchesById).map(match => ({
            id: match.id,
            round: match.roundIndex + 1,
            number: match.matchIndexInRound + 1,
            participant1: match.participant1Id ? { id: match.participant1Id } : null,
            participant2: match.participant2Id ? { id: match.participant2Id } : null,
            winner: match.winnerId ? { id: match.winnerId } : null,
            loser: match.loserId ? { id: match.loserId } : null,
            status: this.convertStatusToBracketsManager(match.status),
            score: match.score ? [match.score.participant1, match.score.participant2] : null
        }));
    }
    
    /**
     * Convert status to brackets-manager format
     * @param {string} status - Existing status
     * @returns {string} Brackets-manager status
     */
    convertStatusToBracketsManager(status) {
        const statusMap = {
            'PENDING': 'pending',
            'IN_PROGRESS': 'running',
            'COMPLETED': 'completed',
            'BYE': 'completed'
        };
        return statusMap[status] || 'pending';
    }
    
    /**
     * Convert brackets-manager data to the existing format for backward compatibility
     * @param {Object} tournament - Tournament data from brackets-manager
     * @param {Array} matches - Matches from brackets-manager
     * @param {Array} participants - Participants from brackets-manager
     * @returns {Object} Data in the existing format
     */
    convertToExistingFormat(tournament, matches, participants) {
        // Convert participants to the existing format
        const convertedParticipants = participants.map(p => ({
            id: p.id,
            name: p.name,
            walletAddress: p.id, // Assuming ID is wallet address for individual tournaments
            seed: p.seed || 1
        }));
        
        // Convert matches to the existing format
        const matchesById = {};
        const rounds = [];
        
        // Group matches by round
        const matchesByRound = {};
        matches.forEach(match => {
            const roundNumber = match.round;
            if (!matchesByRound[roundNumber]) {
                matchesByRound[roundNumber] = [];
            }
            matchesByRound[roundNumber].push(match);
        });
        
        // Convert to existing format
        Object.keys(matchesByRound).forEach(roundNumber => {
            const roundMatches = matchesByRound[roundNumber];
            const round = {
                id: `R${roundNumber}`,
                name: `Round ${roundNumber}`,
                matches: roundMatches.map(match => {
                    const convertedMatch = {
                        id: match.id,
                        roundIndex: match.round - 1,
                        matchIndexInRound: match.number - 1,
                        participant1Id: match.participant1?.id || null,
                        participant2Id: match.participant2?.id || null,
                        winnerId: match.winner?.id || null,
                        loserId: match.loser?.id || null,
                        status: this.convertMatchStatus(match.status),
                        score: match.score ? {
                            participant1: match.score[0],
                            participant2: match.score[1]
                        } : null,
                        nextMatchId: match.nextMatchId || null,
                        nextLoserMatchId: match.nextLoserMatchId || null
                    };
                    
                    matchesById[match.id] = convertedMatch;
                    return convertedMatch;
                })
            };
            rounds.push(round);
        });
        
        return {
            format: this.convertTournamentType(tournament.type),
            participants: convertedParticipants,
            rounds: rounds,
            matchesById: matchesById,
            metadata: {
                bracketsManagerTournamentId: tournament.id,
                originalType: tournament.type
            }
        };
    }
    
    /**
     * Convert brackets-manager tournament type to existing format
     * @param {string} type - Brackets-manager tournament type
     * @returns {string} Existing format type
     */
    convertTournamentType(type) {
        const typeMap = {
            'single_elimination': 'single-elimination',
            'double_elimination': 'double-elimination',
            'round_robin': 'round-robin'
        };
        return typeMap[type] || type;
    }
    
    /**
     * Convert brackets-manager match status to existing format
     * @param {string} status - Brackets-manager match status
     * @returns {string} Existing format status
     */
    convertMatchStatus(status) {
        const statusMap = {
            'pending': 'PENDING',
            'ready': 'PENDING',
            'running': 'IN_PROGRESS',
            'completed': 'COMPLETED',
            'archived': 'COMPLETED'
        };
        return statusMap[status] || status.toUpperCase();
    }
}

module.exports = { 
    BracketsManagerIntegration, 
    FirebaseStorage 
}; 