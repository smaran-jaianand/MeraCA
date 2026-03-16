'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { setStorageUser } from '@/lib/dataService';

export default function UserInitializer() {
  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      setStorageUser(user?.id ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setStorageUser(session?.user?.id ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return null;
}
