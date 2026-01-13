
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://jnpciyqmqjcqxkoutrxq.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpucGNpeXFtcWpjcXhrb3V0cnhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgyNzc4OTgsImV4cCI6MjA4Mzg1Mzg5OH0.j-8w7rHe-A_JvHaJcUnJx0mIILifW_Zg73eJCiQyAYc';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
