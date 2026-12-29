
const classForm = document.getElementById('classForm');
const classesList = document.getElementById('classesList');

const classId = document.getElementById('classId');
const className = document.getElementById('className');
const classCategory = document.getElementById('classCategory');
const classDescription = document.getElementById('classDescription');
const classPhoto = document.getElementById('classPhoto');
const classStatus = document.getElementById('classStatus');

const formTitle = document.getElementById('formTitle');
const saveButton = document.getElementById('saveButton');
const cancelButton = document.getElementById('cancelButton');

const pageContent = document.getElementById('pageContent');
const statusElement = document.getElementById('status');

// MEMERIKSA LOGIN ADMIN
async function periksaAksesKelas() {
    const berhasil = await periksaAdmin();
    if (!berhasil) return false;

    statusElement.hidden = true;
    pageContent.hidden = false;

    return true;
}

// MEMUAT DAFTAR KELAS
async function muatKelas() {
    classesList.innerHTML =
        '<p class="loading">Memuat data kelas...</p>';

    try {
        const { data, error } = await supabaseClient
            .from('fitness_classes')
            .select('id, name, description, category, photo_url, is_active')
            .order('created_at', { ascending: false });

        if (error) throw error;

        classesList.innerHTML = '';

        if (!data || data.length === 0) {
            classesList.innerHTML =
                '<p class="empty-message">Belum ada kelas fitness.</p>';
            return;
        }

        data.forEach(function (kelas) {
            const card = document.createElement('div');
            card.className = 'class-card';

            if (kelas.photo_url) {
                const image = document.createElement('img');
                image.src = kelas.photo_url;
                image.alt = 'Foto ' + kelas.name;
                image.onerror = function () {
                    image.remove();
                };
                card.appendChild(image);
            }

            const info = document.createElement('div');
            info.className = 'class-info';

            const name = document.createElement('h3');
            name.textContent = kelas.name;

            const category = document.createElement('p');
            category.textContent = 'Kategori: ' + kelas.category;

            const description = document.createElement('p');
            description.textContent =
                kelas.description || 'Tidak ada deskripsi.';

            const status = document.createElement('span');
            status.className = kelas.is_active
                ? 'class-status status-active'
                : 'class-status status-inactive';

            status.textContent = kelas.is_active
                ? 'Aktif'
                : 'Tidak Aktif';

            const actions = document.createElement('div');
            actions.className = 'class-actions';

            const editButton = document.createElement('button');
            editButton.className = 'btn-edit';
            editButton.textContent = 'Edit';
            editButton.addEventListener('click', function () {
                editKelas(kelas);
            });

            const toggleButton = document.createElement('button');
            toggleButton.className = 'btn-toggle';
            toggleButton.textContent = kelas.is_active
                ? 'Nonaktifkan'
                : 'Aktifkan';

            toggleButton.addEventListener('click', function () {
                ubahStatus(kelas.id, !kelas.is_active);
            });

            const deleteButton = document.createElement('button');
            deleteButton.className = 'btn-delete';
            deleteButton.textContent = 'Hapus';
            deleteButton.addEventListener('click', function () {
                hapusKelas(kelas.id, kelas.name);
            });

            actions.appendChild(editButton);
            actions.appendChild(toggleButton);
            actions.appendChild(deleteButton);

            info.appendChild(name);
            info.appendChild(category);
            info.appendChild(description);
            info.appendChild(status);
            info.appendChild(actions);

            card.appendChild(info);
            classesList.appendChild(card);
        });

    } catch (error) {
        console.error('Gagal memuat kelas:', error);

        classesList.innerHTML =
            '<p class="error-message">Gagal memuat kelas: ' +
            error.message + '</p>';
    }
}

// MENAMBAH DAN MENYIMPAN KELAS
classForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const nama = className.value.trim();
    const kategori = classCategory.value;
    const deskripsi = classDescription.value.trim();
    const foto = classPhoto.value.trim();
    const aktif = classStatus.value === 'true';

    if (!nama || !kategori) {
        alert('Nama dan kategori kelas wajib diisi.');
        return;
    }

    const dataKelas = {
        name: nama,
        category: kategori,
        description: deskripsi,
        photo_url: foto || null,
        is_active: aktif
    };

    saveButton.disabled = true;
    saveButton.textContent = 'Menyimpan...';

    try {
        let result;

        if (classId.value) {
            result = await supabaseClient
                .from('fitness_classes')
                .update(dataKelas)
                .eq('id', classId.value);
        } else {
            result = await supabaseClient
                .from('fitness_classes')
                .insert([dataKelas]);
        }

        if (result.error) throw result.error;

        alert(classId.value
            ? 'Kelas berhasil diperbarui!'
            : 'Kelas berhasil ditambahkan!');

        resetForm();
        await muatKelas();

    } catch (error) {
        console.error('Gagal menyimpan kelas:', error);
        alert('Gagal menyimpan kelas: ' + error.message);

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = 'Simpan Kelas';
    }
});

// EDIT KELAS
function editKelas(kelas) {
    classId.value = kelas.id;
    className.value = kelas.name;
    classCategory.value = kelas.category;
    classDescription.value = kelas.description || '';
    classPhoto.value = kelas.photo_url || '';
    classStatus.value = String(kelas.is_active);

    formTitle.textContent = 'Edit Kelas Fitness';
    saveButton.textContent = 'Simpan Perubahan';
    cancelButton.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// MEMBATALKAN EDIT
function resetForm() {
    classForm.reset();
    classId.value = '';

    formTitle.textContent = 'Tambah Kelas Fitness';
    saveButton.textContent = 'Simpan Kelas';
    cancelButton.hidden = true;
}

cancelButton.addEventListener('click', resetForm);

// MENGHAPUS KELAS
async function hapusKelas(id, nama) {
    const yakin = confirm(
        'Apakah kamu yakin ingin menghapus kelas ' + nama + '?'
    );

    if (!yakin) return;

    try {
        const { error } = await supabaseClient
            .from('fitness_classes')
            .delete()
            .eq('id', id);

        if (error) throw error;

        alert('Kelas berhasil dihapus!');
        await muatKelas();

    } catch (error) {
        console.error('Gagal menghapus kelas:', error);
        alert('Gagal menghapus kelas: ' + error.message);
    }
}

// MENGAKTIFKAN / MENONAKTIFKAN KELAS
async function ubahStatus(id, statusBaru) {
    try {
        const { error } = await supabaseClient
            .from('fitness_classes')
            .update({ is_active: statusBaru })
            .eq('id', id);

        if (error) throw error;

        alert('Status kelas berhasil diubah!');
        await muatKelas();

    } catch (error) {
        console.error('Gagal mengubah status:', error);
        alert('Gagal mengubah status: ' + error.message);
    }
}

// JALANKAN HALAMAN
async function mulaiHalamanKelas() {
    try {
        const bolehMasuk = await periksaAksesKelas();

        if (bolehMasuk) {
            await muatKelas();
        }
    } catch (error) {
        console.error('Gagal memeriksa akses:', error);
        statusElement.textContent =
            'Gagal memeriksa akses admin: ' + error.message;
    }
}

mulaiHalamanKelas();
