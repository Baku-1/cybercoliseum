import React, { useState } from 'react';
import { updateMatchResult, resolveDisputedMatch } from '../../services/matchManager';
import './BracketStyles.css';

const MatchResultSubmission = ({ match, tournamentId, currentUserAddress, isAdmin }) => {
    const [selectedWinner, setSelectedWinner] = useState(null);
    const [scores, setScores] = useState({
        participant1: '',
        participant2: ''
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const handleScoreChange = (participant, value) => {
        setScores(prev => ({
            ...prev,
            [participant]: value
        }));
    };

    const handleSubmit = async () => {
        try {
            setSubmitting(true);
            setError(null);

            if (!selectedWinner) {
                throw new Error('Please select a winner');
            }

            if (!scores.participant1 || !scores.participant2) {
                throw new Error('Please enter scores for both participants');
            }

            const result = {
                winnerId: selectedWinner,
                score: {
                    participant1: parseInt(scores.participant1),
                    participant2: parseInt(scores.participant2)
                }
            };

            await updateMatchResult(tournamentId, match.id, result);
        } catch (error) {
            setError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleAdminResolve = async () => {
        try {
            setSubmitting(true);
            setError(null);

            if (!selectedWinner) {
                throw new Error('Please select a winner');
            }

            if (!scores.participant1 || !scores.participant2) {
                throw new Error('Please enter scores for both participants');
            }

            const resolution = {
                winnerId: selectedWinner,
                participant1Id: match.participant1Id,
                participant2Id: match.participant2Id,
                score: {
                    participant1: parseInt(scores.participant1),
                    participant2: parseInt(scores.participant2)
                },
                resolvedBy: currentUserAddress,
                tournamentFormat: match.tournamentFormat
            };

            await resolveDisputedMatch(tournamentId, match.id, resolution);
        } catch (error) {
            setError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="match-result-submission">
            <h3>Submit Match Result</h3>
            
            <div className="score-inputs">
                <div className="score-input">
                    <label>Score for {match.participant1Name || 'Participant 1'}</label>
                    <input
                        type="number"
                        min="0"
                        value={scores.participant1}
                        onChange={(e) => handleScoreChange('participant1', e.target.value)}
                        disabled={submitting}
                    />
                </div>
                <div className="score-input">
                    <label>Score for {match.participant2Name || 'Participant 2'}</label>
                    <input
                        type="number"
                        min="0"
                        value={scores.participant2}
                        onChange={(e) => handleScoreChange('participant2', e.target.value)}
                        disabled={submitting}
                    />
                </div>
            </div>

            <div className="winner-selection">
                <h4>Select Winner</h4>
                <div className="winner-buttons">
                    <button
                        className={`btn ${selectedWinner === match.participant1Id ? 'btn-cyber-primary' : 'btn-cyber-secondary'}`}
                        onClick={() => setSelectedWinner(match.participant1Id)}
                        disabled={submitting}
                    >
                        {match.participant1Name || 'Participant 1'}
                    </button>
                    <button
                        className={`btn ${selectedWinner === match.participant2Id ? 'btn-cyber-primary' : 'btn-cyber-secondary'}`}
                        onClick={() => setSelectedWinner(match.participant2Id)}
                        disabled={submitting}
                    >
                        {match.participant2Name || 'Participant 2'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            {match.status === 'disputed' && isAdmin ? (
                <div className="admin-resolve">
                    <h4>Admin Resolution</h4>
                    <button
                        className="btn btn-cyber-primary"
                        onClick={handleAdminResolve}
                        disabled={submitting}
                    >
                        {submitting ? 'Resolving...' : 'Resolve Dispute'}
                    </button>
                </div>
            ) : (
                <button
                    className="btn btn-cyber-primary"
                    onClick={handleSubmit}
                    disabled={submitting}
                >
                    {submitting ? 'Submitting...' : 'Submit Result'}
                </button>
            )}
        </div>
    );
};

export default MatchResultSubmission; 