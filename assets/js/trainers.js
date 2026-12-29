
// ===================================
// MEMUAT DATA PELATIH DARI SUPABASE
// ===================================

const trainersList = document.getElementById('trainersList');

async function muatPelatih() {
    if (!trainersList) return;

    trainersList.innerHTML =
        '<p class="loading">Memuat data pelatih...</p>';

    try {
        const { data, error } = await supabaseClient
            .from('trainers')
            .select('id, name, specialization, description, photo_url')
            .eq('is_active', true)
            .order('created_at', { ascending: false });

        if (error) {
            throw error;
        }

        trainersList.innerHTML = '';

        // Jika belum ada data pelatih
        if (!data || data.length === 0) {
            trainersList.innerHTML =
                '<p class="empty-message">Belum ada data pelatih yang tersedia.</p>';
            return;
        }

        // Menampilkan setiap pelatih
        data.forEach(function (pelatih) {

            const kartu = document.createElement('div');
            kartu.className = 'trainer-card';

            // Foto pelatih
            const foto = document.createElement('img');

            foto.src = pelatih.photo_url ||
                'https://placehold.co/600x400?text=FITZONE+Trainer';

            foto.alt = 'Foto ' + pelatih.name;
            foto.loading = 'lazy';

            foto.onerror = function () {
                foto.src = 'https://placehold.co/600x400?text=FITZONE+Trainer';
            };

            // Informasi pelatih
            const informasi = document.createElement('div');
            informasi.className = 'trainer-info';

            // Nama
            const nama = document.createElement('h3');
            nama.textContent = pelatih.name;

            // Spesialisasi
            const spesialisasi = document.createElement('p');
            spesialisasi.className = 'trainer-specialization';
            spesialisasi.textContent =
                pelatih.specialization || 'Fitness Trainer';

            // Deskripsi
            const deskripsi = document.createElement('p');
            deskripsi.className = 'trainer-description';
            deskripsi.textContent =
                pelatih.description || 'Pelatih profesional FITZONE.';

            // Gabungkan elemen
            informasi.appendChild(nama);
            informasi.appendChild(spesialisasi);
            informasi.appendChild(deskripsi);

            kartu.appendChild(foto);
            kartu.appendChild(informasi);

            trainersList.appendChild(kartu);
        });

        console.log('Data pelatih berhasil dimuat:', data);

    } catch (error) {
        console.error('Gagal memuat data pelatih:', error);

        trainersList.innerHTML =
            '<p class="error-message">Gagal memuat data pelatih. ' +
            error.message + '</p>';
    }
}

// Jalankan pemuatan data pelatih
muatPelatih();
