const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();
const { Web3 } = require('web3');

// Replace with your actual Ronin node URL
const roninProviderUrl = 'YOUR_RONIN_NODE_URL';
const web3 = new Web3(roninProviderUrl);

exports.verifyPayment = functions.https.onCall(async (data, context) => {
    // Check if the user is authenticated
    if (!context.auth) {
        return { status: 'failed', message: 'Authentication required.' };
    }

    const userId = context.auth.uid;
    const transactionHash = data.transactionHash;
    const tournamentId = data.tournamentId;

    if (!transactionHash || !tournamentId) {
        return { status: 'failed', message: 'Missing transactionHash or tournamentId.' };
    }

    try {
        // 1. Fetch tournament details from Firestore
        const tournamentRef = admin.firestore().collection('tournaments').doc(tournamentId);
        const tournamentDoc = await tournamentRef.get();

        if (!tournamentDoc.exists) {
            return { status: 'failed', message: 'Tournament not found.' };
        }

        const tournamentData = tournamentDoc.data();
        const requiredConfirmations = 3; // Or whatever number of confirmations you deem sufficient

        // 2. Get transaction details from the blockchain
        const transaction = await web3.eth.getTransaction(transactionHash);

        if (!transaction) {
            return { status: 'failed', message: 'Transaction not found on the blockchain.' };
        }

        // 3. Verify transaction details
        const entryFee = tournamentData.entryFee; // Assuming entryFee is stored as 'amount tokenSymbol' string
        const [feeAmountStr, feeTokenSymbol] = entryFee.split(' ');
        const feeAmount = parseFloat(feeAmountStr);

        if (feeTokenSymbol === 'RON') {
            // For RON, compare transaction value (in wei) with the entry fee amount
            const expectedWei = web3.utils.toWei(feeAmount.toString(), 'ether'); // RON uses 'ether' denomination in web3.js
            if (BigInt(transaction.value) < BigInt(expectedWei)) {
                 return { status: 'failed', message: `Transaction value (${transaction.value}) is less than required entry fee (${expectedWei} wei).` };
            }

             if (transaction.to.toLowerCase() !== tournamentData.creatorAddress.toLowerCase()) {
                return { status: 'failed', message: `Transaction recipient (${transaction.to}) does not match tournament creator address (${tournamentData.creatorAddress}).` };
            }

        } else {
             // TODO: Implement ERC20 token verification logic here
             // This would involve checking the transaction's 'to' address (should be the token contract)
             // and decoding the transaction data to ensure it's a transfer to the creator's address
             // with the correct amount.
             return { status: 'failed', message: `ERC20 token verification is not yet implemented.` };
        }


        // 4. Check for block confirmations
        if (!transaction.blockNumber) {
             return { status: 'failed', message: 'Transaction is pending and has not been mined yet.' };
        }

        const latestBlock = await web3.eth.getBlockNumber();
        const confirmations = latestBlock - BigInt(transaction.blockNumber) + BigInt(1);

        if (confirmations < requiredConfirmations) {
            return {
                status: 'processing',
                message: `Transaction has ${confirmations} confirmations, but ${requiredConfirmations} are required.`,
                confirmations: Number(confirmations),
                requiredConfirmations: requiredConfirmations
            };
        }

        // 5. Check if user is already a participant
         if (tournamentData.participants && tournamentData.participants.includes(userId)) {
             return { status: 'failed', message: 'User is already a participant in this tournament.' };
         }


        // 6. Update Firestore
        await tournamentRef.update({
            participants: admin.firestore.FieldValue.arrayUnion(userId),
            participantCount: admin.firestore.FieldValue.increment(1)
        });

        return { status: 'success', message: 'Payment verified and user added to tournament.' };

    } catch (error) {
        console.error('Error verifying payment:', error);
        return { status: 'error', message: `An error occurred: ${error.message}` };
    }
});