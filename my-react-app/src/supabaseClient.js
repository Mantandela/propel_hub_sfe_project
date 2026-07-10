import { createClient } from '@supabase/supabase-js';

// URL extracted from your active dashboard workspace
const supabaseUrl = 'https://cqupzdkwyplhpbvqiooz.supabase.co';
// Find your unique anon public key in your Supabase Settings -> API tab
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxdXB6ZGt3eXBsaHBidnFpb296Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM1MTU5NjQsImV4cCI6MjA5OTA5MTk2NH0.HTzGGTGYrgH7duxxq-pgt-bKcfD-gxnAlh0id0wsqcc'; 

export const supabase = createClient(supabaseUrl, supabaseAnonKey);