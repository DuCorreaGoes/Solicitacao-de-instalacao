
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

const SUPABASE_URL = 'https://bskjlqlbgqcuzrkzefku.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_NLfnHEXcgBdLZoF7hjF_BA_4pFJHXc6';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
