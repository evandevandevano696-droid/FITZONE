// MENGAMBIL ELEMEN DAFTAR JADWAL
const scheduleList = document.getElementById('scheduleList');

// MEMUAT JADWAL FITNESS DARI SUPABASE
async function muatJadwal() {
    if (!scheduleList) return;

    scheduleList.innerHTML = '<p class="loading">Memuat jadwal fitness...</p>';

    try {
        const { data, error } = await supabaseClient
            .from('class_schedules')
            .select(`
                id,
                schedule_date,
                start_time,
                end_time,
                fitness_classes ( name ),
                trainers ( name )
            `)
            .order('schedule_date', { ascending: true });

        if (error) throw error;

        scheduleList.innerHTML = '';

        if (!data || data.length === 0) {
            scheduleList.innerHTML =
                '<p class="empty-message">Belum ada jadwal fitness tersedia.</p>';
            return;
        }

        data.forEach(function (jadwal) {
            const kartu = document.createElement('div');
            kartu.className = 'schedule-card';

            const namaKelas = document.createElement('h3');
            namaKelas.textContent =
                jadwal.fitness_classes?.name || 'Kelas Fitness';

            const namaPelatih = document.createElement('p');
            namaPelatih.textContent =
                'Pelatih: ' + (jadwal.trainers?.name || 'Belum ditentukan');

            const tanggal = document.createElement('p');

            const bagianTanggal = jadwal.schedule_date.split('-');
            const tanggalObj = new Date(
                Number(bagianTanggal[0]),
                Number(bagianTanggal[1]) - 1,
                Number(bagianTanggal[2])
            );

            tanggal.textContent = 'Tanggal: ' +
                tanggalObj.toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                });

            const waktu = document.createElement('p');
            waktu.textContent =
                'Waktu: ' +
                jadwal.start_time.substring(0, 5) +
                ' - ' +
                jadwal.end_time.substring(0, 5);

            kartu.appendChild(namaKelas);
            kartu.appendChild(namaPelatih);
            kartu.appendChild(tanggal);
            kartu.appendChild(waktu);

            scheduleList.appendChild(kartu);
        });

        console.log('Jadwal fitness berhasil dimuat:', data);

    } catch (error) {
        console.error('Gagal memuat jadwal:', error);

        scheduleList.innerHTML =
            '<p class="error-message">Gagal memuat jadwal fitness: ' +
            error.message + '</p>';
    }
}

muatJadwal();