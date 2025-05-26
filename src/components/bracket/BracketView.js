import React from 'react';
import SingleEliminationBracket from './SingleEliminationBracket';
import DoubleEliminationBracket from './DoubleEliminationBracket';
import RoundRobinBracket from './RoundRobinBracket';
import './BracketView.css';

const BracketView = ({ tournamentId, currentUserAddress, bracketData, tournamentData }) => {
    if (!bracketData) {
        return <div className="bracket-error">No bracket data available</div>;
    }

    const isAdmin = currentUserAddress === tournamentData.creatorAddress;

    // Render the appropriate bracket type
    switch (bracketData.format) {
        case 'single-elimination':
            return (
                <SingleEliminationBracket 
                    data={bracketData}
                    tournamentId={tournamentId}
                    currentUserAddress={currentUserAddress}
                    isAdmin={isAdmin}
                />
            );
        case 'double-elimination':
            return (
                <DoubleEliminationBracket 
                    data={bracketData}
                    tournamentId={tournamentId}
                    currentUserAddress={currentUserAddress}
                    isAdmin={isAdmin}
                />
            );
        case 'round-robin':
            return (
                <RoundRobinBracket 
                    data={bracketData}
                    tournamentId={tournamentId}
                    currentUserAddress={currentUserAddress}
                    isAdmin={isAdmin}
                />
            );
        default:
            return <div className="bracket-error">Unsupported bracket format</div>;
    }
};

export default BracketView; 