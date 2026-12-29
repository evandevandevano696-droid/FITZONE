window.buatPenyimpananHapusPribadiChat = function (userId) {
    const storageKey = `fitzone-chat-hidden-messages-${userId}`;
    let hiddenMessageIds = null;

    function muatIdTersembunyi() {
        if (hiddenMessageIds !== null) return;

        let tersimpan;
        try {
            tersimpan = localStorage.getItem(storageKey);
        } catch (error) {
            throw new Error("Gagal membaca daftar pesan tersembunyi.");
        }

        if (tersimpan === null) {
            hiddenMessageIds = new Set();
            return;
        }

        let ids;
        try {
            ids = JSON.parse(tersimpan);
        } catch (error) {
            throw new Error("Data pesan tersembunyi tidak valid.");
        }

        if (!Array.isArray(ids) || ids.some(id => typeof id !== "string")) {
            throw new Error("Data pesan tersembunyi tidak valid.");
        }

        hiddenMessageIds = new Set(ids);
    }

    return {
        load: muatIdTersembunyi,
        has: id => {
            muatIdTersembunyi();
            return hiddenMessageIds.has(String(id));
        },
        hide: id => {
            muatIdTersembunyi();

            const idPesan = String(id);
            const sebelumnyaAda = hiddenMessageIds.has(idPesan);
            hiddenMessageIds.add(idPesan);

            try {
                localStorage.setItem(
                    storageKey,
                    JSON.stringify(Array.from(hiddenMessageIds))
                );
            } catch (error) {
                if (!sebelumnyaAda) hiddenMessageIds.delete(idPesan);
                throw new Error("Gagal menyimpan penghapusan pribadi pesan.");
            }
        }
    };
};

window.aktifkanMenuAksiPesan = function ({
    container,
    getMessage,
    canModify,
    canDelete = canModify,
    canHide = () => true,
    onEdit,
    onHide,
    onDelete
}) {
    const menu = document.createElement("div");
    menu.className = "chat-message-actions";
    menu.hidden = true;
    menu.setAttribute("role", "menu");

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Salin";
    copyButton.setAttribute("role", "menuitem");

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.setAttribute("role", "menuitem");

    const hideButton = document.createElement("button");
    hideButton.type = "button";
    hideButton.textContent = "Hapus untuk saya";
    hideButton.setAttribute("role", "menuitem");

    const deleteAllButton = document.createElement("button");
    deleteAllButton.type = "button";
    deleteAllButton.className = "delete";
    deleteAllButton.textContent = "Hapus untuk semua orang";
    deleteAllButton.setAttribute("role", "menuitem");

    menu.append(copyButton, editButton, hideButton, deleteAllButton);
    document.body.appendChild(menu);

    let selectedMessageId = null;
    let longPressTimer = null;
    let longPressTarget = null;
    let longPressX = 0;
    let longPressY = 0;

    function tutupMenu() {
        menu.hidden = true;
        selectedMessageId = null;
    }

    function tampilkanMenu(bubble, x, y) {
        const messageId = bubble.dataset.messageId;
        const message = getMessage(messageId);

        if (!message) return;

        selectedMessageId = messageId;
        const bolehMengubah = canModify(message);
        const bolehMenghapus = canDelete(message);
        const bolehHapusPribadi = canHide(message);
        editButton.hidden = !bolehMengubah;
        hideButton.hidden = !bolehHapusPribadi;
        deleteAllButton.hidden = !bolehMenghapus;

        menu.hidden = false;
        menu.style.left = "0px";
        menu.style.top = "0px";

        const batas = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(
            8,
            Math.min(x, window.innerWidth - batas.width - 8)
        )}px`;
        menu.style.top = `${Math.max(
            8,
            Math.min(y, window.innerHeight - batas.height - 8)
        )}px`;
    }

    function bubbleDariTarget(target) {
        return target instanceof Element
            ? target.closest(".message[data-message-id]")
            : null;
    }

    async function salinKeClipboard(teks) {
        if (navigator.clipboard) {
            try {
                await navigator.clipboard.writeText(teks);
                return;
            } catch (error) {
                console.warn("Clipboard API gagal, mencoba metode cadangan:", error);
            }
        }

        const inputSementara = document.createElement("textarea");
        inputSementara.value = teks;
        inputSementara.style.position = "fixed";
        inputSementara.style.opacity = "0";
        document.body.appendChild(inputSementara);
        inputSementara.select();

        let berhasil = false;

        try {
            berhasil = document.execCommand("copy");
        } finally {
            inputSementara.remove();
        }

        if (!berhasil) {
            throw new Error("Fitur salin tidak tersedia di browser ini.");
        }
    }

    container.addEventListener("contextmenu", event => {
        const bubble = bubbleDariTarget(event.target);
        if (!bubble) return;

        event.preventDefault();
        tampilkanMenu(bubble, event.clientX, event.clientY);
    });

    container.addEventListener("pointerdown", event => {
        if (event.pointerType !== "touch") return;

        const bubble = bubbleDariTarget(event.target);
        if (!bubble) return;

        longPressTarget = bubble;
        longPressX = event.clientX;
        longPressY = event.clientY;
        longPressTimer = window.setTimeout(() => {
            tampilkanMenu(longPressTarget, longPressX, longPressY);
            longPressTimer = null;
        }, 550);
    });

    function batalkanTekanLama() {
        if (longPressTimer !== null) {
            window.clearTimeout(longPressTimer);
        }

        longPressTimer = null;
        longPressTarget = null;
    }

    document.addEventListener("pointerup", batalkanTekanLama);
    document.addEventListener("pointercancel", batalkanTekanLama);
    document.addEventListener("pointermove", event => {
        if (
            longPressTimer !== null &&
            (
                Math.abs(event.clientX - longPressX) > 10 ||
                Math.abs(event.clientY - longPressY) > 10
            )
        ) {
            batalkanTekanLama();
        }
    });

    copyButton.addEventListener("click", async () => {
        const message = getMessage(selectedMessageId);
        tutupMenu();

        if (!message) return;

        try {
            await salinKeClipboard(message.message);
            alert("Pesan berhasil disalin.");
        } catch (error) {
            console.error("Gagal menyalin pesan:", error);
            alert("Gagal menyalin pesan: " + error.message);
        }
    });

    editButton.addEventListener("click", async () => {
        const message = getMessage(selectedMessageId);
        tutupMenu();

        if (!message) return;

        const isiBaru = window.prompt("Edit pesan:", message.message);
        if (isiBaru === null) return;

        const teksBaru = isiBaru.trim();

        if (!teksBaru) {
            alert("Pesan tidak boleh kosong.");
            return;
        }

        try {
            await onEdit(message, teksBaru);
        } catch (error) {
            console.error("Gagal mengedit pesan:", error);
            alert("Gagal mengedit pesan: " + error.message);
        }
    });

    hideButton.addEventListener("click", async () => {
        const message = getMessage(selectedMessageId);
        tutupMenu();

        if (!message) return;
        if (!confirm("Hapus pesan ini hanya dari tampilan Anda?")) return;

        try {
            await onHide(message);
        } catch (error) {
            console.error("Gagal menghapus pesan secara pribadi:", error);
            alert("Gagal menghapus pesan secara pribadi: " + error.message);
        }
    });

    deleteAllButton.addEventListener("click", async () => {
        const message = getMessage(selectedMessageId);
        tutupMenu();

        if (!message) return;
        if (!confirm("Hapus pesan ini untuk semua orang?")) return;

        try {
            await onDelete(message);
        } catch (error) {
            console.error("Gagal menghapus pesan:", error);
            alert("Gagal menghapus pesan: " + error.message);
        }
    });

    document.addEventListener("click", event => {
        if (!menu.contains(event.target)) tutupMenu();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") tutupMenu();
    });
};
