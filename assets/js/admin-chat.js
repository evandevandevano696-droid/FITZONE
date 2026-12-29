
const customerList = document.getElementById("customerList");
const emptyChat = document.getElementById("emptyChat");
const activeChat = document.getElementById("activeChat");
const customerName = document.getElementById("customerName");
const customerInfo = document.getElementById("customerInfo");
const conversationStatus = document.getElementById("conversationStatus");
const messageList = document.getElementById("messageList");
const replyForm = document.getElementById("replyForm");
const replyMessage = document.getElementById("replyMessage");
const sendButton = document.getElementById("sendButton");

let adminUserId = null;
let activeConversationId = null;
let conversations = [];
let pesanPribadiChat = null;

let inboxChannel = null;
let chatChannel = null;
let pollingInbox = null;
let pollingPercakapan = null;

const pesanDitampilkan = new Map();
const elemenPesan = new Map();

// =====================================
// MEMBUKA DASHBOARD CHAT ADMIN
// =====================================

async function bukaChatAdmin() {
    const berhasil = await periksaAdmin();

    if (!berhasil) return;

    document.getElementById("status").hidden = true;
    document.getElementById("chatDashboard").hidden = false;

    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        customerList.textContent = "Gagal mengambil akun admin.";
        return;
    }

    adminUserId = data.user.id;

    try {
        pesanPribadiChat =
            window.buatPenyimpananHapusPribadiChat(adminUserId);
        pesanPribadiChat.load();
    } catch (error) {
        customerList.textContent = "Gagal memuat pengaturan pesan: " + error.message;
        return;
    }

    await muatDaftarPercakapan();

    aktifkanRealtimeInbox();
    aktifkanPollingAdmin();
}

// =====================================
// CADANGAN PEMUATAN PESAN TANPA REFRESH
// =====================================

async function muatPesanAdminTanpaMuatUlang() {
    if (!activeConversationId) return;

    try {
        const { data, error } = await supabaseClient
            .from("chat_messages")
            .select("*")
            .eq("conversation_id", activeConversationId)
            .order("created_at", { ascending: true });

        if (error) throw error;

        const pesanTerambil = (data || []).filter(
            pesan => pesan.conversation_id === activeConversationId
        );
        const idPesanTerambil = new Set(
            pesanTerambil.map(pesan => String(pesan.id))
        );

        pesanTerambil.forEach(pesan => tampilkanPesan(pesan));

        Array.from(pesanDitampilkan.keys()).forEach(id => {
            if (!idPesanTerambil.has(id)) {
                hapusPesanDariTampilan(id);
            }
        });

        if (pesanTerambil.some(pesan =>
            pesan.sender_id !== adminUserId
        )) {
            await tandaiSudahDibaca(activeConversationId);
            await muatDaftarPercakapan();
        }
    } catch (error) {
        console.error("Gagal memeriksa pesan baru admin:", error);
    }
}

function aktifkanPollingAdmin() {
    if (pollingInbox) clearInterval(pollingInbox);
    if (pollingPercakapan) clearInterval(pollingPercakapan);

    pollingInbox = setInterval(muatDaftarPercakapan, 3000);
    pollingPercakapan = setInterval(
        muatPesanAdminTanpaMuatUlang,
        3000
    );
}

// =====================================
// MEMUAT DAFTAR PERCAKAPAN
// =====================================

async function muatDaftarPercakapan() {
    const { data, error } = await supabaseClient
        .from("chat_conversations")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Gagal memuat percakapan:", error);
        customerList.textContent = "Gagal memuat daftar pelanggan.";
        return;
    }

    conversations = data || [];

    await tampilkanDaftarPercakapan();
}

// =====================================
// MENAMPILKAN DAFTAR PELANGGAN
// =====================================

async function tampilkanDaftarPercakapan() {
    if (conversations.length === 0) {
        customerList.textContent = "Belum ada percakapan pelanggan.";
        return;
    }

    const conversationIds = conversations.map(item => item.id);

    const { data: messages, error } = await supabaseClient
        .from("chat_messages")
        .select("conversation_id, sender_id, created_at, message")
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Gagal memuat status pesan:", error);
        return;
    }

    const semuaPesan = (messages || []).filter(
        pesan => !pesanPribadiChat.has(pesan.id)
    );

    const percakapanDenganPesan = conversations.filter(conversation =>
        semuaPesan.some(pesan =>
            pesan.conversation_id === conversation.id
        )
    );

    customerList.innerHTML = "";

    if (percakapanDenganPesan.length === 0) {
        customerList.textContent = "Belum ada pesan pelanggan.";
        return;
    }

    percakapanDenganPesan.forEach(conversation => {
        const pesanTerakhir = semuaPesan.find(
            pesan => pesan.conversation_id === conversation.id
        );

        const waktuDibaca = conversation.admin_last_read_at
            ? new Date(conversation.admin_last_read_at).getTime()
            : 0;

        const belumDibaca = semuaPesan.filter(pesan =>
            pesan.conversation_id === conversation.id &&
            pesan.sender_id !== adminUserId &&
            new Date(pesan.created_at).getTime() > waktuDibaca
        ).length;

        const item = document.createElement("div");
        item.className = "customer-item";

        if (conversation.id === activeConversationId) {
            item.classList.add("active");
        }

        const nama = document.createElement("h3");
        nama.textContent = conversation.customer_name || "Pelanggan";

        const preview = document.createElement("p");
        preview.textContent = pesanTerakhir
            ? pesanTerakhir.message
            : "Belum ada pesan";

        item.append(nama, preview);

        if (belumDibaca > 0) {
            const badge = document.createElement("span");
            badge.className = "customer-unread";
            badge.textContent = `${belumDibaca} pesan baru`;
            item.appendChild(badge);
        }

        item.addEventListener("click", () => {
            bukaPercakapan(conversation);
        });

        customerList.appendChild(item);
    });
}

// =====================================
// MEMBUKA PERCAKAPAN
// =====================================

async function bukaPercakapan(conversation) {
    activeConversationId = conversation.id;

    pesanDitampilkan.clear();
    elemenPesan.clear();

    emptyChat.hidden = true;
    activeChat.hidden = false;

    customerName.textContent =
        conversation.customer_name || "Pelanggan";

    customerInfo.textContent = "";
    customerInfo.hidden = true;

    conversationStatus.textContent =
        (conversation.status || "open").toUpperCase();

    await muatPesan(conversation.id);

    await tandaiSudahDibaca(conversation.id);

    aktifkanRealtimePercakapan(conversation.id);

    document.querySelectorAll(".customer-item").forEach(item => {
        item.classList.remove("active");
    });

    await tampilkanDaftarPercakapan();
}

// =====================================
// MENANDAI PESAN SUDAH DIBACA
// =====================================

async function tandaiSudahDibaca(conversationId) {
    const sekarang = new Date().toISOString();

    const { error } = await supabaseClient
        .from("chat_conversations")
        .update({ admin_last_read_at: sekarang })
        .eq("id", conversationId);

    if (error) {
        console.error("Gagal menandai pesan dibaca:", error);
        return;
    }

    const conversation = conversations.find(
        item => item.id === conversationId
    );

    if (conversation) {
        conversation.admin_last_read_at = sekarang;
    }
}

// =====================================
// MEMUAT PESAN LAMA
// =====================================

async function muatPesan(conversationId) {
    const { data, error } = await supabaseClient
        .from("chat_messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

    if (error) {
        console.error("Gagal memuat pesan:", error);
        messageList.textContent = "Gagal memuat pesan.";
        return;
    }

    if (conversationId !== activeConversationId) return;

    messageList.innerHTML = "";
    pesanDitampilkan.clear();
    elemenPesan.clear();

    if (!data || data.length === 0) {
        tampilkanPesanKosong();
        return;
    }

    data.forEach(pesan => tampilkanPesan(pesan));

    if (pesanDitampilkan.size === 0) {
        tampilkanPesanKosong();
        return;
    }
}

// =====================================
// MENAMPILKAN SATU PESAN
// =====================================

function tampilkanPesan(pesan) {
    if (pesan.conversation_id !== activeConversationId) return;

    const id = String(pesan.id);
    if (pesanPribadiChat.has(id)) return;

    const isPesanBaru = !pesanDitampilkan.has(id);

    const pesanKosong = messageList.querySelector(".empty-message");

    if (pesanKosong) {
        pesanKosong.remove();
    }

    const bubble =
        elemenPesan.get(id) || document.createElement("div");

    bubble.className =
        pesan.sender_id === adminUserId
            ? "message admin"
            : "message customer";
    bubble.dataset.messageId = id;

    const isi = document.createElement("div");
    isi.textContent = pesan.message;

    const waktu = document.createElement("small");

    waktu.textContent = pesan.created_at
        ? new Date(pesan.created_at).toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit"
        })
        : "";

    bubble.replaceChildren(isi, waktu);

    if (isPesanBaru) {
        messageList.appendChild(bubble);
        elemenPesan.set(id, bubble);
        messageList.scrollTop = messageList.scrollHeight;
    }

    pesanDitampilkan.set(id, pesan);
}

function tampilkanPesanKosong() {
    const pesanKosong = document.createElement("p");
    pesanKosong.className = "empty-message";
    pesanKosong.textContent = "Belum ada pesan.";
    messageList.appendChild(pesanKosong);
}

function hapusPesanDariTampilan(idPesan) {
    const id = String(idPesan);
    const bubble = elemenPesan.get(id);

    if (bubble) bubble.remove();

    elemenPesan.delete(id);
    pesanDitampilkan.delete(id);

    if (pesanDitampilkan.size === 0) {
        messageList.innerHTML = "";
        tampilkanPesanKosong();
    }
}

async function editPesanAdmin(pesan, isiBaru) {
    const { data, error } = await supabaseClient
        .from("chat_messages")
        .update({ message: isiBaru })
        .eq("id", pesan.id)
        .select()
        .single();

    if (error) throw error;

    tampilkanPesan(data);
    await muatDaftarPercakapan();
}

async function hapusPesanAdmin(pesan) {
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
    await muatDaftarPercakapan();
}

async function hapusPesanPribadiAdmin(pesan) {
    pesanPribadiChat.hide(pesan.id);
    hapusPesanDariTampilan(pesan.id);
    await tampilkanDaftarPercakapan();
}

window.aktifkanMenuAksiPesan({
    container: messageList,
    getMessage: id => pesanDitampilkan.get(id),
    canModify: () => true,
    canDelete: pesan => pesan.sender_id === adminUserId,
    onHide: hapusPesanPribadiAdmin,
    onEdit: editPesanAdmin,
    onDelete: hapusPesanAdmin
});

// =====================================
// REALTIME DAFTAR PELANGGAN
// =====================================

function aktifkanRealtimeInbox() {
    if (inboxChannel) {
        supabaseClient.removeChannel(inboxChannel);
    }

    inboxChannel = supabaseClient
        .channel("admin-chat-inbox")
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "chat_conversations"
            },
            async () => {
                await muatDaftarPercakapan();
            }
        )
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "chat_messages"
            },
            async payload => {
                await muatDaftarPercakapan();

                if (
                    payload.new.conversation_id === activeConversationId
                ) {
                    tampilkanPesan(payload.new);

                    if (payload.new.sender_id !== adminUserId) {
                        await tandaiSudahDibaca(activeConversationId);
                        await tampilkanDaftarPercakapan();
                    }
                }
            }
        )
        .on(
            "postgres_changes",
            {
                event: "DELETE",
                schema: "public",
                table: "chat_messages"
            },
            async payload => {
                await muatDaftarPercakapan();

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
            console.log("Status Realtime Inbox Admin:", status);
        });
}

// =====================================
// REALTIME PESAN DALAM PERCAKAPAN
// =====================================

function aktifkanRealtimePercakapan(conversationId) {
    if (chatChannel) {
        supabaseClient.removeChannel(chatChannel);
    }

    chatChannel = supabaseClient
        .channel("admin-chat-" + conversationId)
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
        .subscribe(status => {
            console.log("Status Realtime Percakapan Admin:", status);
        });
}

// =====================================
// ADMIN MENGIRIM PESAN
// =====================================

replyForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const isiPesan = replyMessage.value.trim();

    if (!isiPesan || !activeConversationId) return;

    sendButton.disabled = true;

    try {
        const { data, error } = await supabaseClient
            .from("chat_messages")
            .insert({
                conversation_id: activeConversationId,
                sender_id: adminUserId,
                message: isiPesan
            })
            .select()
            .single();

        if (error) throw error;

        // Langsung tampilkan pesan admin
        tampilkanPesan(data);

        replyMessage.value = "";

        await muatDaftarPercakapan();

    } catch (error) {
        console.error("Gagal mengirim pesan admin:", error);
        alert("Pesan gagal dikirim: " + error.message);

    } finally {
        sendButton.disabled = false;
        replyMessage.focus();
    }
});

// =====================================
// JALANKAN CHAT ADMIN
// =====================================

bukaChatAdmin();
