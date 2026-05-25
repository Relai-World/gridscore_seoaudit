const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ihraowxbduhlichzszgk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlocmFvd3hiZHVobGljaHpzemdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDk5MDU5OTEsImV4cCI6MjA2NTQ4MTk5MX0.9SGeXWpk4_OI2qMPyfCfVtUqar6q62-ZFifaA3lc3BE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function listTables() {
  const { data, error } = await supabase.rpc('get_tables'); // This might not work if RPC is not set up
  
  if (error) {
    // Fallback: try to query information_schema if allowed
    const { data: tables, error: tableError } = await supabase
      .from('pg_tables') // Usually not accessible via anon key
      .select('tablename');
    
    if (tableError) {
      console.error('Could not list tables:', tableError);
      // Try a simpler approach: just check some known names
      const knownTables = ['blogposts', 'posts', 'articles', 'blogs', 'blog_posts'];
      for (const table of knownTables) {
        const { count, error: countError } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });
        if (!countError) {
          console.log(`Table ${table} exists and has ${count} rows`);
        }
      }
    } else {
      console.log('Tables:', tables);
    }
  } else {
    console.log('Tables:', data);
  }
}

listTables();
