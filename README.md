# Cartwise · E-Commerce Intelligence

[![Lihat Notebook Kaggle](https://img.shields.io/badge/Lihat%20Notebook%20Kaggle-152844?style=for-the-badge&logo=kaggle&logoColor=40C4FF)](https://www.kaggle.com/code/rasyasamrid/olist-can-a-weekly-baseline-beat-prophet)

[**Buka dashboard**](https://cartwise-vert.vercel.app) · [Analisis Python](analysis/run.py) · [Data Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) · [GitHub Notebook](analysis-check.ipynb) · [CI](https://github.com/rrasa/cartwise/actions/workflows/check-results.yml)

**Apakah Prophet lebih akurat daripada pola mingguan untuk penjualan 30 hari?**

Pola tujuh hari menghasilkan WAPE 18,75%, lebih rendah daripada Prophet 24,93%. Perbandingan memakai satu periode uji 30 hari. Uji beberapa periode sebelum memilih model.

<details>
<summary>Periksa angka di atas</summary>

Dari folder utama repo, jalankan `python verify_results.py` (Python 3.10+). Pemeriksaan memakai data olahan di repo. Skor tersimpan dibaca dari ekspor model. Skrip ini tidak melatih ulang model atau memvalidasi sumber mentah.

</details>

Bagaimana penjualan berubah, siapa yang kembali berbelanja, dan produk mana yang sering dibeli bersama? Cartwise mengeksplorasi 96.220 pesanan Olist di Brasil dari 15 September 2016 sampai 24 Agustus 2018. Pilih kartu metrik untuk mengubah grafik, bandingkan periode 30, 90 atau 180 hari, lalu ekspor hasil ke CSV.

![Ringkasan Cartwise](dashboard.jpg)

## Temuan

- Dalam 90 hari terakhir, 18.789 pembeli menghasilkan 19.012 pesanan senilai sekitar R$ 2,64 juta. Penjualan turun 9,66% dibanding periode sebelumnya.
- Prophet memproyeksikan R$ 915.007 untuk 25 Agustus sampai 23 September 2018. Pada uji 30 hari terakhir, pengulangan pola tujuh hari lebih akurat (WAPE 18,75%) daripada Prophet (24,93%). Perlu validasi bergulir sebelum memilih model operasional.
- Hanya 0,85% pembeli validasi kembali dalam 90 hari. ROC AUC XGBoost 0,579 dan average precision 1,83% untuk pembelian ulang. Gunakan hasil sebagai eksplorasi, karena daya pembeda terbatas.
- Apriori menemukan 21 pasangan produk dengan setidaknya lima pesanan bersama. Dua aksesori komputer 36F60D4 dan E53E557 muncul bersama 34 kali. Lift tinggi pada produk langka perlu ditinjau bersama volume.

## Metode

| Tampilan | Perhitungan |
| --- | --- |
| Ringkasan | Pesanan delivered berdasarkan tanggal pembelian. Jumlah harga item tanpa ongkir. Pembeli unik menggunakan customer_unique_id. |
| Prediksi | Prophet harian sejak Januari 2017, musiman mingguan, rentang prediksi 80%. WAPE membagi jumlah galat absolut dengan total aktual. |
| Segmen | Hari sejak transaksi terakhir, jumlah pesanan, total belanja. Transformasi log1p, StandardScaler dan K-Means dengan empat kelompok. Label deskriptif sesuai profil hasil. |
| Churn | XGBoost pada RFM pelanggan aktif 90 hari. Latih 1 Februari 2018, uji 15 Mei 2018. Risiko adalah satu dikurangi probabilitas transaksi dalam 90 hari berikutnya. |
| Keranjang | Apriori per kategori (support minimum 0,015%) dan per produk anonim (minimum lima pesanan). Tiap produk dihitung sekali per pesanan. |

Simulasi retrospektif memakai status pengiriman akhir. Keterlambatan pengiriman dan potongan akhir dataset dapat membiasakan hasil, terutama di akhir periode. Tidak ada data real-time.

## Jalankan lokal

Dengan Node.js 22 dan npm, jalankan perintah berikut dari direktori proyek.

```sh
npm ci
node analysis/check.mjs
npm run dev
```

Vite membangun situs statis dengan `npm run build` ke folder `dist`. Antarmuka memakai ECharts, Lucide dan Inter. Laporan agregat sudah disertakan sehingga Python hanya diperlukan untuk menghitung ulang.

## Hitung ulang

Unduh arsip ZIP asli dari Kaggle. Gunakan Python 3.13 dalam virtual environment aktif.

```sh
python -m pip install -r analysis/requirements.txt
python analysis/run.py ../olist.zip
node analysis/check.mjs
```

Pada Windows jika CmdStan gagal dengan kode 3221225781, salin tbb.dll bawaan Prophet dari subfolder cmdstan di dalam prophet/stan_model ke samping prophet_model.bin dalam virtual environment. Periksa kembali label segmen jika dataset atau parameter diubah.

## Atribusi

[Olist, Brazilian E-Commerce Public Dataset by Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) · [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Data diolah, difilter, diterjemahkan per kategori dan diagregasi untuk portofolio nonkomersial ini. Hasil olahan data dibagikan dengan lisensi yang sama. Arsip mentah dan ID pelanggan tidak diterbitkan.

Dibuat oleh [Muhammad Rasya Samrid Pratama](https://github.com/rrasa).
