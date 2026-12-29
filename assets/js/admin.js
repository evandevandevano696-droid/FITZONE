
const adminLoginUrl = new URL("../../admin.html", document.currentScript.src).href;
const adminLogoutMarker = "fitzone_admin_logged_out";
const adminActivityKey = "fitzone_admin_last_activity";
const adminInactivityLimit = 7 * 24 * 60 * 60 * 1000;

let adminActivityMonitorStarted = false;
let adminSessionEnding = false;

function catatAktivitasAdmin() {
    localStorage.setItem(adminActivityKey, Date.now().toString());
}

function sesiAdminMasihAktif() {
    const nilaiAktivitas = localStorage.getItem(adminActivityKey);

    if (nilaiAktivitas === null) {
        catatAktivitasAdmin();
        return true;
    }

    const aktivitasTerakhir = Number(nilaiAktivitas);
    const waktuTidakAktif = Date.now() - aktivitasTerakhir;

    return Number.isFinite(aktivitasTerakhir) &&
        aktivitasTerakhir > 0 &&
        waktuTidakAktif >= 0 &&
        waktuTidakAktif < adminInactivityLimit;
}

async function akhiriSesiAdminTidakAktif() {
    if (adminSessionEnding) return;
    adminSessionEnding = true;

    sessionStorage.setItem(adminLogoutMarker, "true");
    localStorage.removeItem(adminActivityKey);

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        console.error("Gagal mengakhiri sesi admin yang tidak aktif:", error);
    }

    window.location.replace(adminLoginUrl);
}

function aktifkanPemantauanAktivitasAdmin() {
    if (adminActivityMonitorStarted) return;
    adminActivityMonitorStarted = true;

    ["click", "keydown", "touchstart", "scroll"].forEach(eventName => {
        document.addEventListener(eventName, catatAktivitasAdmin, {
            passive: true
        });
    });

    document.addEventListener("visibilitychange", async () => {
        if (document.hidden) return;

        if (!sesiAdminMasihAktif()) {
            await akhiriSesiAdminTidakAktif();
            return;
        }

        catatAktivitasAdmin();
    });

    setInterval(async () => {
        if (!sesiAdminMasihAktif()) {
            await akhiriSesiAdminTidakAktif();
        }
    }, 60 * 1000);
}

async function periksaAdmin() {
    if (sessionStorage.getItem(adminLogoutMarker) === "true") {
        await supabaseClient.auth.signOut();
        window.location.replace(adminLoginUrl);
        return false;
    }

    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.replace(adminLoginUrl);
        return false;
    }

    if (!sesiAdminMasihAktif()) {
        await akhiriSesiAdminTidakAktif();
        return false;
    }

    const { data: isAdmin, error: adminError } =
        await supabaseClient.rpc("is_admin");

    if (adminError) {
        console.error("Gagal memverifikasi akses admin:", adminError);
        return false;
    }

    if (isAdmin !== true) {
        localStorage.removeItem(adminActivityKey);
        await supabaseClient.auth.signOut();
        window.location.replace(adminLoginUrl);
        return false;
    }

    catatAktivitasAdmin();
    aktifkanPemantauanAktivitasAdmin();

    return true;
}

async function logoutAdmin() {
    sessionStorage.setItem(adminLogoutMarker, "true");

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Gagal logout: " + error.message);
        return;
    }

    localStorage.removeItem(adminActivityKey);
    window.location.replace(adminLoginUrl);
}

async function periksaAdminSaatHalamanKembali() {
    if (sessionStorage.getItem(adminLogoutMarker) === "true") {
        await supabaseClient.auth.signOut();
        window.location.replace(adminLoginUrl);
        return;
    }

    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.replace(adminLoginUrl);
        return;
    }

    if (!sesiAdminMasihAktif()) {
        await akhiriSesiAdminTidakAktif();
        return;
    }

    catatAktivitasAdmin();
}

window.addEventListener("pageshow", periksaAdminSaatHalamanKembali);

window.addEventListener("popstate", periksaAdminSaatHalamanKembali);

supabaseClient.auth.onAuthStateChange(function(event) {
    if (event === "SIGNED_OUT") {
        sessionStorage.setItem(adminLogoutMarker, "true");

        if (!window.location.pathname.endsWith("/admin.html")) {
            window.location.replace(adminLoginUrl);
        }
    }
});
