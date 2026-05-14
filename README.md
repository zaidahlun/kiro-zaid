# Network Monitoring System

Sistem monitoring jaringan real-time dengan dashboard web. Dibangun menggunakan Node.js tanpa dependensi eksternal.

## Fitur

- **Ping Monitoring** - Cek status online/offline host dengan response time
- **Port Scanning** - Monitor status port pada setiap host
- **System Info** - Informasi CPU, Memory, Uptime, Load Average
- **Network Interfaces** - Daftar interface jaringan beserta detail
- **Real-time Dashboard** - Tampilan visual dengan auto-refresh setiap 30 detik
- **Host Management** - Tambah/hapus host yang dimonitor via UI
- **History** - Riwayat monitoring untuk analisis trend

## Cara Menjalankan

```bash
node server.js
```

Server akan berjalan di `http://localhost:3000`

## API Endpoints

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/status` | Jalankan monitoring check dan dapatkan hasilnya |
| GET | `/api/history` | Riwayat monitoring |
| GET | `/api/hosts` | Daftar host yang dimonitor |
| POST | `/api/hosts` | Tambah host baru |
| DELETE | `/api/hosts/:host` | Hapus host |
| GET | `/api/system` | Informasi sistem |
| GET | `/api/ping/:host` | Ping host tertentu |

## Struktur Project

```
├── server.js          # HTTP Server & API routes
├── monitor.js         # Network monitoring module
├── public/
│   ├── index.html     # Dashboard HTML
│   ├── style.css      # Dark theme styling
│   └── app.js         # Frontend JavaScript
├── package.json
└── README.md
```

## Teknologi

- **Backend**: Node.js (built-in modules: http, net, os, child_process, fs, path)
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Tanpa dependensi eksternal** - langsung jalankan dengan Node.js

## Screenshot

Dashboard menampilkan:
- Summary cards (Online, Offline, Avg Latency, Open Ports)
- Host status grid dengan detail ping dan port
- Latency bar chart
- System information
- Network interfaces
- Monitoring history
