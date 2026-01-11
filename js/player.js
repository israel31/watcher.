import supabase from './supabase.js';

export async function loadMoviePlayer(movieId, videoPath) {
    const user = await supabase.auth.getUser();
    if (!user.data.user) return;

    // Check if user has paid for THIS specific movie
    const { data: payment, error } = await supabase
        .from('payments')
        .select('*')
        .eq('user_id', user.data.user.id)
        .eq('movie_id', movieId)
        .single();

    const playerContainer = document.getElementById('player-container');

    if (payment) {
        // Generate a Signed URL for the private video file (valid for 1 hour)
        const { data, error: urlError } = await supabase
            .storage
            .from('movies')
            .createSignedUrl(videoPath, 3600);

        if (data) {
            playerContainer.innerHTML = `
                <video id="main-player" controls controlsList="nodownload" oncontextmenu="return false;">
                    <source src="${data.signedUrl}" type="video/mp4">
                    Your browser does not support the video tag.
                </video>
            `;
        }
    } else {
        playerContainer.innerHTML = `<div class="lock-screen"><h3>Please purchase to watch</h3></div>`;
    }
}