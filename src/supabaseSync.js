import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(supabaseUrl, supabasePublishableKey);

export async function loadUserData(email) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;

  const { data, error } = await supabase
    .from('peakdiary_data')
    .select('data')
    .eq('user_email', cleanEmail)
    .maybeSingle();

  if (error) {
    console.error('Greška pri čitanju iz Supabasea:', error);
    return null;
  }

  return data?.data ?? null;
}

export async function saveUserData(email, payload) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return;

  const { error } = await supabase
    .from('peakdiary_data')
    .upsert(
      {
        user_email: cleanEmail,
        data: payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_email' }
    );

  if (error) {
    console.error('Greška pri upisu u Supabase:', error);
  }
}