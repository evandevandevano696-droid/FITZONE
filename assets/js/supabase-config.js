
const SUPABASE_URL = "https://tsdscvvajymhiyjrgnzw.supabase.co";
const SUPABASE_KEY = "sb_publishable_y5dN0bSGDUKSO5HoPx3nHg_cM_wD_ls";

const isCustomerPage = window.location.pathname
    .split("/")
    .some(segment => segment.toLowerCase() === "customer");

const supabaseOptions = isCustomerPage
    ? { auth: { storageKey: "fitzone_customer_auth" } }
    : {};

// Membuat Supabase Client secara global
window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    supabaseOptions
);

var supabaseClient = window.supabaseClient;
