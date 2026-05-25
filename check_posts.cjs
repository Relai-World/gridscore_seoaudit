const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ihraowxbduhlichzszgk.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlocmFvd3hiZHVobGljaHpzemdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDk5MDU5OTEsImV4cCI6MjA2NTQ4MTk5MX0.9SGeXWpk4_OI2qMPyfCfVtUqar6q62-ZFifaA3lc3BE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkPosts() {
  const { data, error } = await supabase
    .from('blogposts')
    .select('id, title, status');
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Posts found:', data.length);
    console.log(data);
  }
}

checkPosts();
