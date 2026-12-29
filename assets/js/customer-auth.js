
// ======================================
// REGISTER PELANGGAN FITZONE
// ======================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const phone = document.getElementById("phone").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const message = document.getElementById("message");
        const button = document.getElementById("registerButton");

        // Validasi data
        if (!fullName || !email || !phone || !password) {
            message.style.color = "red";
            message.textContent = "Semua kolom wajib diisi.";
            return;
        }

        if (password.length < 6) {
            message.style.color = "red";
            message.textContent = "Password minimal 6 karakter.";
            return;
        }

        if (password !== confirmPassword) {
            message.style.color = "red";
            message.textContent = "Konfirmasi password tidak sama.";
            return;
        }

        button.disabled = true;
        button.textContent = "Sedang mendaftar...";
        message.textContent = "";

        try {
            const { data, error } = await supabaseClient.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        full_name: fullName,
                        phone: phone
                    }
                }
            });

            if (error) {
                throw error;
            }

            message.style.color = "green";

            if (data.session) {
                message.textContent =
                    "Pendaftaran berhasil! Silakan login menggunakan akun kamu.";
            } else {
                message.textContent =
                    "Pendaftaran berhasil! Silakan cek email untuk verifikasi akun sebelum login.";
            }

            registerForm.reset();

        } catch (error) {
            console.error("Detail error register:", error);

            message.style.color = "red";
            message.textContent =
                "Pendaftaran gagal: " +
                error.message +
                (error.code ? " (Kode: " + error.code + ")" : "");

        } finally {
            button.disabled = false;
            button.textContent = "Daftar Sekarang";
        }
    });
}


// ======================================
// LOGIN PELANGGAN FITZONE
// ======================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    async function bukaChatJikaSudahLogin() {
        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error || !user) return;

        const { data: isAdmin, error: adminError } =
            await supabaseClient.rpc("is_admin");

        if (!adminError && isAdmin === false) {
            window.location.href = "chat.html";
        }
    }

    bukaChatJikaSudahLogin();

    loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;

        const message = document.getElementById("message");
        const button = document.getElementById("loginButton");

        button.disabled = true;
        button.textContent = "Sedang login...";
        message.textContent = "";

        try {
            const { data, error } =
                await supabaseClient.auth.signInWithPassword({
                    email: email,
                    password: password
                });

            if (error) {
                throw error;
            }

            // Memastikan akun bukan akun admin
            const { data: isAdmin, error: adminError } =
                await supabaseClient.rpc("is_admin");

            if (adminError) {
                throw adminError;
            }

            if (isAdmin === true) {
                await supabaseClient.auth.signOut();

                throw new Error(
                    "Akun admin tidak dapat digunakan untuk Live Chat pelanggan."
                );
            }

            // Login berhasil, masuk ke halaman chat
            window.location.href = "chat.html";

        } catch (error) {
            console.error("Detail error login:", error);

            message.style.color = "red";
            message.textContent =
                "Login gagal: " +
                error.message +
                (error.code ? " (Kode: " + error.code + ")" : "");

        } finally {
            button.disabled = false;
            button.textContent = "Login";
        }
    });
}
