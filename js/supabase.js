// js/supabase.js

const SUPABASE_URL = 'https://ocizvkqmlrusbysztpzy.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9jaXp2a3FtbHJ1c2J5c3p0cHp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc2ODU1NTEsImV4cCI6MjA4MzI2MTU1MX0.5XFNPU4nJikJg90uYk4HyKNwXWz2uF5v1-TgYf5qkXs'; 

if (typeof supabase === 'undefined') {
    console.error('CRITICAL: Supabase library not loaded. Check index.html');
} else {
    const { createClient } = supabase;
    // We attach it to 'window' to make sure script.js can see it
    window.sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('Supabase connected successfully!');
}