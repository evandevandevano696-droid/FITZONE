
const chatMessages = document.getElementById("chatMessages");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

let currentUser = null;
let conversationId = null;
let chatChannel = null;
let pesanPribadiChat = null;

const pesanDitampilkan = new Map();
const elemenPesan = new Map();

// =====================================
// MEMULAI CHAT
// =====================================

async function mulaiChat() {
    try {
        const {
            data: { user },
            error
        } = await supabaseClient.auth.getUser();

        if (error || !user) {
            window.location.href = "login.html";
            return;
        }

        const {
            data: isAdmin,
            error: adminError
        } = await supabaseClient.rpc("is_admin");

        if (adminError) throw adminError;

        if (isAdmin === true) {
            await supabaseClient.auth.signOut();
            window.location.href = "login.html";
            return;
        }

        currentUser = user;
        pesanPribadiChat =
            window.buatPenyimpananHapusPribadiChat(currentUser.id);
        pesanPribadiChat.load();

        await cariAtauBuatPercakapan();
        await muatPesan();

        aktifkanRealtime();
        aktifkanPollingChat();

        console.log("Chat pelanggan berhasil dibuka.");
        console.log("User ID:", currentUser.id);
        console.log("Conversation ID:", conversationId);

    } catch (error) {
        console.error("Gagal membuka chat:", error);

        chatMessages.textContent =
            "Gagal memuat chat: " + error.message;
    }
}

// =====================================
// MENCARI ATAU MEMBUAT PERCAKAPAN
// =====================================

async function cariAtauBuatPercakapan() {
    const { data, error } = await supabaseClient
        .from("chat_conversations")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(1);

    if (error) throw error;

    if (data && data.length > 0) {
        conversationId = data[0].id;

        if (data[0].status === "closed") {
            throw new Error(
                "Percakapan ini sudah ditutup. Silakan hubungi admin melalui WhatsApp."
            );
        }

        return;
    }

    const {
        data: conversation,
        error: insertError
    } = await supabaseClient
        .from("chat_conversations")
        .insert({
            user_id: currentUser.id,
            customer_name:
                currentUser.user_metadata?.full_name || "Pelanggan",
            customer_email: currentUser.email,
            customer_phone:
                currentUser.user_metadata?.phone || "-"
        })
        .select()
        .single();

    if (insertError) throw insertError;

    conversationId = conversation.id;
}

// =====================================
// MEMUAT PESAN LAMA
// =====================================

async function muatPesan() {
    const { data, error } = await supabaseClient
        .from("chat_messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

    if (error) throw error;

    chatMessages.innerHTML = "";
    pesanDitampilkan.clear();
    elemenPesan.clear();

    if (!data || data.length === 0) {
        chatMessages.innerHTML =
            '<p class="empty-message">Belum ada pesan. Mulai percakapan sekarang!</p>';

        return;
    }

    data.forEach(pesan => tampilkanPesan(pesan));

    if (pesanDitampilkan.size === 0) {
        chatMessages.innerHTML =
            '<p class="empty-message">Belum ada pesan. Mulai percakapan sekarang!</p>';
        return;
    }

    scrollKeBawah();
}

// =====================================
// CADANGAN PEMUATAN PESAN TANPA REFRESH
// =====================================

let pollingChat = null;

async function muatPesanTanpaMuatUlang() {
    if (!conversationId) return;

    try {
        const { data, error } = await supabaseClient
            .from("chat_messages")
            .select("*")
            .eq("conversation_id", conversationId)
            .order("created_at", { ascending: true });

        if (error) throw error;

        const pesanTerambil = data || [];
        const idPesanTerambil = new Set(
            pesanTerambil.map(pesan => String(pesan.id))
        );

        pesanTerambil.forEach(pesan => tampilkanPesan(pesan));

        Array.from(pesanDitampilkan.keys()).forEach(id => {
            if (!idPesanTerambil.has(id)) {
                hapusPesanDariTampilan(id);
            }
        });
    } catch (error) {
        console.error("Gagal memeriksa pesan baru:", error);
    }
}

function aktifkanPollingChat() {
    if (pollingChat) clearInterval(pollingChat);

    pollingChat = setInterval(muatPesanTanpaMuatUlang, 3000);
}

// =====================================
// MENAMPILKAN PESAN
// =====================================

function tampilkanPesan(pesan) {
    const id = String(pesan.id);
    if (pesanPribadiChat.has(id)) return;

    const isPesanBaru = !pesanDitampilkan.has(id);

    const emptyMessage =
        chatMessages.querySelector(".empty-message");

    if (emptyMessage) {
        emptyMessage.remove();
    }

    const bubble =
        elemenPesan.get(id) || document.createElement("div");

    bubble.className =
        "message " +
        (
            pesan.sender_id === currentUser.id
                ? "customer"
                : "admin"
        );
    bubble.dataset.messageId = id;

    const isi = document.createElement("div");
    isi.textContent = pesan.message;

    const waktu = document.createElement("span");
    waktu.className = "message-time";

    waktu.textContent = new Date(
        pesan.created_at
    ).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit"
    });

    bubble.replaceChildren(isi, waktu);

    if (isPesanBaru) {
        chatMessages.appendChild(bubble);
        elemenPesan.set(id, bubble);
        scrollKeBawah();
    }

    pesanDitampilkan.set(id, pesan);
}

function hapusPesanDariTampilan(idPesan) {
    const id = String(idPesan);
    const bubble = elemenPesan.get(id);

    if (bubble) bubble.remove();

    elemenPesan.delete(id);
    pesanDitampilkan.delete(id);

    if (pesanDitampilkan.size === 0) {
        chatMessages.innerHTML =
            '<p class="empty-message">Belum ada pesan. Mulai percakapan sekarang!</p>';
    }
}

async function editPesanChat(pesan, isiBaru) {
    const { data, error } = await supabaseClient
        .from("chat_messages")
        .update({ message: isiBaru })
        .eq("id", pesan.id)
        .select()
        .single();

    if (error) throw error;

    tampilkanPesan(data);
}

async function hapusPesanChat(pesan) {
    const { data, error } = await supabaseClient
        .from("chat_messages")
        .delete()
        .eq("id", pesan.id)
        .select("id")
        .maybeSingle();

    if (error) throw error;

    if (!data) {
        throw new Error("Pesan tidak ditemukan atau tidak diizinkan dihapus.");
    }

    hapusPesanDariTampilan(pesan.id);
}

async function hapusPesanPribadiChat(pesan) {
    pesanPribadiChat.hide(pesan.id);
    hapusPesanDariTampilan(pesan.id);
}

window.aktifkanMenuAksiPesan({
    container: chatMessages,
    getMessage: id => pesanDitampilkan.get(id),
    canModify: pesan => pesan.sender_id === currentUser.id,
    onEdit: editPesanChat,
    onHide: hapusPesanPribadiChat,
    onDelete: hapusPesanChat
});

// =====================================
// SCROLL KE PESAN TERAKHIR
// =====================================

function scrollKeBawah() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// =====================================
// REALTIME CHAT
// =====================================

function aktifkanRealtime() {
    chatChannel = supabaseClient
        .channel("customer-chat-" + conversationId)
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "chat_messages",
                filter: "conversation_id=eq." + conversationId
            },
            payload => {
                tampilkanPesan(payload.new);
            }
        )
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "chat_messages",
                filter: "conversation_id=eq." + conversationId
            },
            payload => {
                tampilkanPesan(payload.new);
            }
        )
        .on(
            "postgres_changes",
            {
                event: "DELETE",
                schema: "public",
                table: "chat_messages"
            },
            payload => {
                const idPesan = payload.old && payload.old.id;
                if (
                    idPesan !== undefined &&
                    pesanDitampilkan.has(String(idPesan))
                ) {
                    hapusPesanDariTampilan(idPesan);
                }
            }
        )
        .subscribe(status => {
            console.log("Status Realtime Pelanggan:", status);
        });
}

// =====================================
// MENGIRIM PESAN
// =====================================

chatForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const isiPesan = messageInput.value.trim();

    if (!isiPesan || !conversationId || !currentUser) {
        return;
    }

    sendButton.disabled = true;

    try {
        const {
            data: { user: authenticatedUser },
            error: authError
        } = await supabaseClient.auth.getUser();

        if (authError) throw authError;

        if (!authenticatedUser || authenticatedUser.id !== currentUser.id) {
            throw new Error(
                "Sesi akun pelanggan berubah. Silakan login kembali sebagai pelanggan."
            );
        }

        // PERIKSA KEPEMILIKAN PERCAKAPAN
        const {
            data: cekPercakapan,
            error: cekError
        } = await supabaseClient
            .from("chat_conversations")
            .select("id, user_id, status")
            .eq("id", conversationId)
            .maybeSingle();

        if (cekError) throw cekError;

        console.log("=== CEK PENGIRIMAN CHAT ===");
        console.log("User ID:", currentUser.id);
        console.log("Conversation ID:", conversationId);
        console.log("Data Percakapan:", cekPercakapan);

        if (!cekPercakapan) {
            throw new Error(
                "Percakapan tidak ditemukan atau tidak dapat diakses."
            );
        }

        if (cekPercakapan.user_id !== currentUser.id) {
            throw new Error(
                "Percakapan ini bukan milik akun yang sedang login."
            );
        }

        if (cekPercakapan.status === "closed") {
            throw new Error(
                "Percakapan sudah ditutup oleh admin."
            );
        }

        // KIRIM PESAN
        const {
            data,
            error
        } = await supabaseClient
            .from("chat_messages")
            .insert({
                conversation_id: conversationId,
                sender_id: currentUser.id,
                message: isiPesan
            })
            .select()
            .single();

        if (error) throw error;

        // TAMPILKAN PESAN LANGSUNG
        tampilkanPesan(data);

        messageInput.value = "";
        scrollKeBawah();

    } catch (error) {
        console.error("Gagal mengirim pesan:", error);

        alert(
            "Pesan gagal dikirim: " + error.message
        );

    } finally {
        sendButton.disabled = false;
        messageInput.focus();
    }
});

// =====================================
// JALANKAN CHAT
// =====================================

mulaiChat();
