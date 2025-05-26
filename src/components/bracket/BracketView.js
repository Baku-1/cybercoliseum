import React, { useEffect, useState } from 'react';
import { getDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import SingleEliminationBracket from './SingleEliminationBracket';
import DoubleEliminationBracket from './DoubleEliminationBracket';
import RoundRobinBracket from './RoundRobinBracket';
import './BracketView.css';

const BracketView = ({ tournamentId, currentUserAddress }) => {
    const [bracketData, setBracketData] = useState(null);
    const [tournamentData, setTournamentData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const tournamentDoc = await getDoc(doc(db, 'tournaments', tournamentId));
                if (tournamentDoc.exists()) {
                    const data = tournamentDoc.data();
                    setTournamentData(data);
                    setBracketData(data.bracketData);
                } else {
                    setError('Tournament not found');
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [tournamentId]);

    if (loading) {
        return <div className="bracket-loading">Loading bracket...</div>;
    }

    if (error) {
        return <div className="bracket-error">Error: {error}</div>;
    }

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