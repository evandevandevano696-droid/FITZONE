const form = document.getElementById("loginForm");
const pesan = document.getElementById("pesan");
const tombol = document.getElementById("loginButton");
const adminLogoutMarker = "fitzone_admin_logged_out";
const adminActivityKey = "fitzone_admin_last_activity";
const adminInactivityLimit = 7 * 24 * 60 * 60 * 1000;

async function memastikanLogoutAdmin() {
    if (sessionStorage.getItem(adminLogoutMarker) === "true") {
        await supabaseClient.auth.signOut();
        localStorage.removeItem(adminActivityKey);
    } else {
        const aktivitasTerakhir = Number(
            localStorage.getItem(adminActivityKey)
        );

        if (
            aktivitasTerakhir > 0 &&
            Date.now() - aktivitasTerakhir >= adminInactivityLimit
        ) {
            await supabaseClient.auth.signOut();
            localStorage.removeItem(adminActivityKey);
        }
    }

    if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", "admin.html");
    }
}

memastikanLogoutAdmin();

window.addEventListener("pageshow", memastikanLogoutAdmin);

window.addEventListener("popstate", function() {
    if (sessionStorage.getItem(adminLogoutMarker) === "true") {
        window.location.replace("admin.html");
    }
});

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    tombol.disabled = true;
    tombol.textContent = "MEMERIKSA...";
    pesan.textContent = "";

    try {
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) throw error;

        const { data: isAdmin, error: adminError } =
            await supabaseClient.rpc("is_admin");

        if (adminError) throw adminError;

        if (isAdmin !== true) {
            await supabaseClient.auth.signOut();
            throw new Error("Akun ini tidak memiliki akses admin.");
        }

        pesan.style.color = "green";
        pesan.textContent = "Login admin berhasil!";

        localStorage.setItem(adminActivityKey, Date.now().toString());
        sessionStorage.removeItem(adminLogoutMarker);
        window.location.replace("admin/dashboard.html");
    } catch (error) {
        pesan.style.color = "red";
        pesan.textContent = error.message;
    }

    tombol.disabled = false;
    tombol.textContent = "LOGIN ADMIN";
});
