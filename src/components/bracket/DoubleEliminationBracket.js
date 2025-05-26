import React, { useState } from 'react';
import './BracketStyles.css';
import MatchResultSubmission from './MatchResultSubmission';

const DoubleEliminationBracket = ({ data, tournamentId, currentUserAddress, isAdmin }) => {
    const { rounds, matchesById, participants } = data;
    const [selectedMatch, setSelectedMatch] = useState(null);

    const renderMatch = (match) => {
        const participant1 = participants.find(p => p.id === match.participant1Id);
        const participant2 = participants.find(p => p.id === match.participant2Id);
        const winner = participants.find(p => p.id === match.winnerId);
        const isParticipant = currentUserAddress && 
            (match.participant1Id === currentUserAddress || match.participant2Id === currentUserAddress);

        const canSubmitResult = isParticipant && 
            match.status === 'pending' && 
            !match.resultSubmissions?.some(sub => sub.submittedBy === currentUserAddress);

        return (
            <div 
                className={`match-container ${match.status.toLowerCase()} ${match.isUpperBracket ? 'upper-bracket' : 'lower-bracket'} ${selectedMatch?.id === match.id ? 'selected' : ''}`} 
                key={match.id}
                onClick={() => setSelectedMatch(match)}
            >
                <div className="match-header">
                    <span className="match-id">{match.identifier || match.id}</span>
                    {match.status === 'disputed' && (
                        <span className="dispute-badge">Disputed</span>
                    )}
                </div>
                <div className="match-content">
                    <div className={`participant ${match.winnerId === match.participant1Id ? 'winner' : ''}`}>
                        <span className="participant-name">
                            {participant1 ? participant1.name : 'TBD'}
                        </span>
                        {match.score && <span className="score">{match.score.participant1}</span>}
                    </div>
                    <div className={`participant ${match.winnerId === match.participant2Id ? 'winner' : ''}`}>
                        <span className="participant-name">
                            {participant2 ? participant2.name : 'TBD'}
                        </span>
                        {match.score && <span className="score">{match.score.participant2}</span>}
                    </div>
                </div>
                {canSubmitResult && (
                    <div className="match-actions">
                        <button 
                            className="btn btn-cyber-secondary text-sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                setSelectedMatch(match);
                            }}
                        >
                            Submit Result
                        </button>
                    </div>
                )}
            </div>
        );
    };

    // Separate rounds into upper and lower bracket
    const upperBracketRounds = rounds.filter(round => 
        round.matches.some(match => match.isUpperBracket)
    );
    const lowerBracketRounds = rounds.filter(round => 
        round.matches.some(match => !match.isUpperBracket)
    );

    return (
        <div className="bracket-container double-elimination">
            <div className="bracket-content">
                <div className="bracket-section upper-bracket">
                    <h2>Winners Bracket</h2>
                    {upperBracketRounds.map((round, roundIndex) => (
                        <div className="round" key={round.id}>
                            <div className="round-header">
                                <h3>{round.name}</h3>
                            </div>
                            <div className="round-matches">
                                {round.matches.map(match => renderMatch(match))}
                            </div>
                        </div>
                    ))}
                </div>
                
                <div className="bracket-section lower-bracket">
                    <h2>Losers Bracket</h2>
                    {lowerBracketRounds.map((round, roundIndex) => (
                        <div className="round" key={round.id}>
                            <div className="round-header">
                                <h3>{round.name}</h3>
                            </div>
                            <div className="round-matches">
                                {round.matches.map(match => renderMatch(match))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
            {selectedMatch && (
                <div className="match-details-panel">
                    <button 
                        className="close-panel-btn"
                        onClick={() => setSelectedMatch(null)}
                    >
                        ×
                    </button>
                    <MatchResultSubmission
                        match={selectedMatch}
                        tournamentId={tournamentId}
                        currentUserAddress={currentUserAddress}
                        isAdmin={isAdmin}
                    />
                </div>
            )}
        </div>
    );
};

export default DoubleEliminationBracket; 