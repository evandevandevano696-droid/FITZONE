
// ===================================
// MENU NAVIGASI MOBILE
// ===================================

const menuToggle = document.getElementById('menuToggle');
const navMenu = document.getElementById('navMenu');

if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', function () {
        navMenu.classList.toggle('active');
    });

    navMenu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
            navMenu.classList.remove('active');
        });
    });
}


// ===================================
// MEMUAT PAKET MEMBERSHIP DARI SUPABASE
// ===================================

const membershipList = document.getElementById('membershipList');

async function muatMembership() {
    if (!membershipList) return;

    membershipList.textContent = 'Memuat paket membership...';

    try {
        const { data, error } = await supabaseClient
            .from('membership_plans')
            .select('id, name, description, price, duration_days')
            .eq('is_active', true)
            .order('price', { ascending: true });

        if (error) throw error;

        membershipList.innerHTML = '';

        if (!data || data.length === 0) {
            membershipList.textContent =
                'Belum ada paket membership yang tersedia.';
            return;
        }

        data.forEach(function (paket) {
            const kartu = document.createElement('div');
            kartu.className = 'membership-card';

            const nama = document.createElement('h3');
            nama.textContent = paket.name;

            const deskripsi = document.createElement('p');
            deskripsi.textContent =
                paket.description || 'Paket membership FITZONE.';

            const harga = document.createElement('div');
            harga.className = 'price';

            harga.textContent = Number(paket.price).toLocaleString(
                'id-ID',
                {
                    style: 'currency',
                    currency: 'IDR',
                    maximumFractionDigits: 0
                }
            );

            const durasi = document.createElement('p');
            durasi.textContent =
                'Durasi: ' + paket.duration_days + ' hari';

            kartu.appendChild(nama);
            kartu.appendChild(deskripsi);
            kartu.appendChild(harga);
            kartu.appendChild(durasi);

            const tombol = document.createElement('a');
            tombol.href = '#contact';
            tombol.className = 'btn-primary';
            tombol.textContent = 'PILIH PAKET';

            kartu.appendChild(tombol);
            membershipList.appendChild(kartu);
        });

        console.log('Paket Membership berhasil dimuat:', data);

    } catch (error) {
        console.error('Gagal memuat Membership:', error);

        membershipList.textContent =
            'Gagal memuat paket membership: ' + error.message;
    }
}


// ===================================
// JALANKAN PEMUATAN PAKET
// ===================================

muatMembership();
