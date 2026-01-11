export function payWithPaystack(email, amount, movieId, callback) {
    const handler = PaystackPop.setup({
        key: 'pk_test_YOUR_PAYSTACK_KEY', // Replace with Test Key
        email: email,
        amount: amount * 100, // Paystack works in kobo/cents
        currency: 'NGN',
        ref: 'BINGE_' + Math.floor((Math.random() * 1000000000) + 1),
        callback: async function(response) {
            // In a production app, verify this on the backend via Edge Function
            // For MVP, we record it in the DB directly
            callback(response.reference);
        },
        onClose: function() {
            alert('Transaction cancelled');
        }
    });
    handler.openIframe();
}