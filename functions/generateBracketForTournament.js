const admin = require('firebase-admin');
const { generateBracket } = require('./bracketGenerator');

async function generateBracketForTournament(tournamentId) {
    const db = admin.firestore();
    const tournamentRef = db.collection('tournaments').doc(tournamentId);
    const tournament = await tournamentRef.get();
    const data = tournament.data();

    if (!data) {
        throw new Error('Tournament not found');
    }

    if (!data.participants || data.participants.length === 0) {
        throw new Error('No participants in tournament');
    }

    const participants = data.participants.map((address, index) => ({
        id: address,
        name: `Player ${index + 1}`,
        seed: index + 1
    }));

    const bracketData = generateBracket(
        participants,
        data.tournamentFormat || 'single-elim'
    );

    await tournamentRef.update({ bracketData: bracketData });
    return bracketData;
}

module.exports = { generateBracketForTournament }; 