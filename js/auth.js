import supabase from './supabase.js';

export const auth = {
    async signUp(email, password) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        return data;
    },
    async signIn(email, password) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.href = 'index.html';
    },
    async logout() {
        await supabase.auth.signOut();
        window.location.href = 'login.html';
    },
    async getUser() {
        const { data: { user } } = await supabase.auth.getUser();
        return user;
    }
};