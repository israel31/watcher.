// supabase/functions/get-movie-access/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  const { movieId } = await req.json()
  
  // 1. Initialize Supabase Admin (needed to create signed URLs)
  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  // 2. Get User from Token
  const authHeader = req.headers.get('Authorization')
  const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''))

  // 3. Check if payment exists in DB
  const { data: payment } = await supabaseAdmin
    .from('payments')
    .select('*')
    .eq('user_id', user.id)
    .eq('movie_id', movieId)
    .eq('status', 'success')
    .single()

  if (!payment) return new Response("Unauthorised", { status: 403 })

  // 4. Get Movie Metadata
  const { data: movie } = await supabaseAdmin.from('movies').select('video_path').eq('id', movieId).single()

  // 5. Generate a Signed URL (valid for 2 hours)
  const { data: signedData } = await supabaseAdmin.storage
    .from('movies')
    .createSignedUrl(movie.video_path, 7200)

  return new Response(JSON.stringify({ signedUrl: signedData.signedUrl }), {
    headers: { "Content-Type": "application/json" },
  })
})