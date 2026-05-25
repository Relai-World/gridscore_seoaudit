import { supabase } from '../supabase';

export async function getRawPropertyData(id: string) {
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq('id', id)
    .single();
    
  if (error) throw error;
  return data;
}