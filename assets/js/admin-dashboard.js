
document.querySelector(".logout").addEventListener("click", logoutAdmin);

let adminUserId = null;

async function bukaDashboard() {
    const berhasil = await periksaAdmin();

    if (berhasil) {
        document.getElementById("status").hidden = true;
        document.getElementById("dashboard").hidden = false;

        const { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            console.error("Gagal mengambil akun admin:", error);
            return;
        }

        adminUserId = data.user.id;

        await perbaruiNotifikasiChat();

        // Periksa pesan baru setiap 10 detik
        setInterval(perbaruiNotifikasiChat, 10000);
    }
}

async function perbaruiNotifikasiChat() {
    const badge = document.getElementById("chatUnreadCount");
    const teks = document.getElementById("chatUnreadText");

    try {
        // Ambil seluruh percakapan pelanggan
        const { data: conversations, error: conversationError } =
            await supabaseClient
                .from("chat_conversations")
                .select("id, admin_last_read_at");

        if (conversationError) throw conversationError;

        // Ambil pesan yang ada di percakapan
        const { data: messages, error: messageError } =
            await supabaseClient
                .from("chat_messages")
                .select("conversation_id, created_at, sender_id");

        if (messageError) throw messageError;

        let jumlahBelumDibaca = 0;

        conversations.forEach(conversation => {
            const waktuDibaca = conversation.admin_last_read_at
                ? new Date(conversation.admin_last_read_at).getTime()
                : 0;

            const adaPesanBaru = messages.some(message => {
                return (
                    message.conversation_id === conversation.id &&
                    message.sender_id !== adminUserId &&
                    new Date(message.created_at).getTime() > waktuDibaca
                );
            });

            if (adaPesanBaru) {
                jumlahBelumDibaca++;
            }
        });

        badge.textContent = jumlahBelumDibaca;
        badge.classList.toggle("zero", jumlahBelumDibaca === 0);

        if (jumlahBelumDibaca > 0) {
            teks.textContent =
                `Ada ${jumlahBelumDibaca} percakapan dengan pesan belum dibaca.`;
        } else {
            teks.textContent = "Tidak ada pesan baru.";
        }

    } catch (error) {
        console.error("Gagal memuat notifikasi chat:", error);
        teks.textContent = "Notifikasi chat gagal dimuat.";
    }
}

bukaDashboard();
