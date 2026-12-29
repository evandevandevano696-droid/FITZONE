const form = document.getElementById("membershipForm");
const daftar = document.getElementById("daftarPaket");
const pesan = document.getElementById("pesan");
const simpanBtn = document.getElementById("simpanBtn");
const batalBtn = document.getElementById("batalBtn");

let paketData = [];

function rupiah(angka) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(angka);
}

function tampilPesan(teks, berhasil) {
    pesan.style.color = berhasil ? "green" : "red";
    pesan.textContent = teks;
}

async function muatPaket() {
    const { data, error } = await supabaseClient
        .from("membership_plans")
        .select("id, name, description, price, duration_days, is_active")
        .order("created_at", { ascending: false });

    if (error) {
        daftar.innerHTML = "";
        const row = daftar.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 5;
        cell.textContent = "Gagal memuat: " + error.message;
        return;
    }

    paketData = data || [];
    daftar.innerHTML = "";

    if (paketData.length === 0) {
        const row = daftar.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 5;
        cell.textContent = "Belum ada paket membership.";
        return;
    }

    paketData.forEach(paket => {
        const baris = document.createElement("tr");

        const nama = document.createElement("td");
        nama.textContent = paket.name;

        const harga = document.createElement("td");
        harga.textContent = rupiah(paket.price);

        const durasi = document.createElement("td");
        durasi.textContent = paket.duration_days + " hari";

        const status = document.createElement("td");
        const labelStatus = document.createElement("span");
        labelStatus.className = paket.is_active
            ? "membership-status active"
            : "membership-status inactive";
        labelStatus.textContent = paket.is_active ? "Aktif" : "Nonaktif";
        status.appendChild(labelStatus);

        const aksi = document.createElement("td");
        const tombol = document.createElement("div");
        tombol.className = "actions";

        const edit = document.createElement("button");
        edit.className = "secondary";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => editPaket(paket.id));

        const toggle = document.createElement("button");
        toggle.className = paket.is_active ? "danger" : "success";
        toggle.textContent = paket.is_active ? "Nonaktifkan" : "Aktifkan";
        toggle.addEventListener("click", () => {
            ubahStatus(paket.id, paket.is_active);
        });

        const hapus = document.createElement("button");
        hapus.className = "danger";
        hapus.textContent = "Hapus";
        hapus.addEventListener("click", () => hapusPaket(paket.id));

        tombol.append(edit, toggle, hapus);
        aksi.appendChild(tombol);
        baris.append(nama, harga, durasi, status, aksi);
        daftar.appendChild(baris);
    });
}

form.addEventListener("submit", async function(event) {
    event.preventDefault();
    simpanBtn.disabled = true;

    const id = document.getElementById("editId").value;
    const paket = {
        name: document.getElementById("nama").value.trim(),
        price: Number(document.getElementById("harga").value),
        duration_days: Number(document.getElementById("durasi").value),
        description: document.getElementById("deskripsi").value.trim()
    };

    try {
        const hasil = id
            ? await supabaseClient
                .from("membership_plans")
                .update(paket)
                .eq("id", id)
            : await supabaseClient
                .from("membership_plans")
                .insert({ ...paket, is_active: true });

        if (hasil.error) throw hasil.error;

        tampilPesan(
            id ? "Paket berhasil diperbarui!" : "Paket berhasil ditambahkan!",
            true
        );

        resetForm();
        await muatPaket();
    } catch (error) {
        tampilPesan("Gagal menyimpan: " + error.message, false);
    } finally {
        simpanBtn.disabled = false;
    }
});

function editPaket(id) {
    const paket = paketData.find(
        item => String(item.id) === String(id)
    );

    if (!paket) return;

    document.getElementById("editId").value = paket.id;
    document.getElementById("nama").value = paket.name;
    document.getElementById("harga").value = paket.price;
    document.getElementById("durasi").value = paket.duration_days;
    document.getElementById("deskripsi").value = paket.description || "";

    simpanBtn.textContent = "Simpan Perubahan";
    batalBtn.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

async function ubahStatus(id, statusSekarang) {
    const { error } = await supabaseClient
        .from("membership_plans")
        .update({ is_active: !statusSekarang })
        .eq("id", id);

    if (error) {
        alert("Gagal mengubah status: " + error.message);
        return;
    }

    await muatPaket();
}

async function hapusPaket(id) {
    if (!confirm("Yakin ingin menghapus paket ini?")) return;

    const { error } = await supabaseClient
        .from("membership_plans")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Gagal menghapus: " + error.message);
        return;
    }

    tampilPesan("Paket berhasil dihapus.", true);
    await muatPaket();
}

function resetForm() {
    form.reset();
    document.getElementById("editId").value = "";
    simpanBtn.textContent = "Simpan Paket";
    batalBtn.hidden = true;
}

batalBtn.addEventListener("click", resetForm);

async function mulaiHalaman() {
    try {
        const berhasil = await periksaAdmin();

        if (!berhasil) return;

        await muatPaket();
    } catch (error) {
        tampilPesan("Gagal membuka halaman: " + error.message, false);
    }
}

mulaiHalaman();
