import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode harus POST.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse(
      { error: 'Konfigurasi internal Supabase Edge Function belum lengkap.' },
      500
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Header Authorization diperlukan.' }, 401);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Sesi tidak valid atau telah berakhir.' }, 401);
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);

  try {
    // Delete all private audio recordings owned by this user in batches of 100.
    while (true) {
      const { data: files, error: listError } = await adminClient.storage
        .from('recordings')
        .list(user.id, { limit: 100 });

      if (listError) {
        throw new Error('Gagal membaca file rekaman: ' + listError.message);
      }

      if (!files || files.length === 0) {
        break;
      }

      const paths = files
        .map((file) => file.name)
        .filter((name): name is string => Boolean(name))
        .map((name) => `${user.id}/${name}`);

      if (paths.length === 0) {
        break;
      }

      const { error: removeError } = await adminClient.storage
        .from('recordings')
        .remove(paths);

      if (removeError) {
        throw new Error('Gagal menghapus file rekaman: ' + removeError.message);
      }

      if (files.length < 100) {
        break;
      }
    }

    // Delete the auth user; database ON DELETE CASCADE cleans up all user rows.
    const { error: deleteUserError } =
      await adminClient.auth.admin.deleteUser(user.id);

    if (deleteUserError) {
      throw new Error('Gagal menghapus akun: ' + deleteUserError.message);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Gagal menghapus akun secara permanen.';
    return jsonResponse({ error: message }, 500);
  }
});
