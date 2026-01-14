import React, { useEffect, useState } from "react";
import {
  Typography,
  Card,
  CardHeader,
  CardBody,
  Chip,
} from "@material-tailwind/react";
import ReactApexChart from "react-apexcharts"; 
import { supabase } from "@/lib/supabase";

export function Home() {
  const [loading, setLoading] = useState(true);
  
  // State Data
  const [activeTasks, setActiveTasks] = useState([]);
  const [clientStats, setClientStats] = useState({ labels: [], series: [] });
  const [userStats, setUserStats] = useState({ labels: [], series: [] });
  
  // Debug Info
  const [loadedCount, setLoadedCount] = useState(0);
  const [serverCount, setServerCount] = useState(0);

  // --- HELPER: FUNGSI PENYATU NAMA PROJECT ---
  // Fungsi ini dipake di Chart & Tabel biar namanya konsisten
  const cleanProjectName = (rawName) => {
    if (!rawName) return "GENERAL";
    const name = rawName.toUpperCase();
    
    // LOGIC MERGING:
    // Kalau mengandung kata "GELATO", paksa jadi "GELATO"
    if (name.includes("GELATO")) return "GELATO";
    
    // Bisa tambah logic lain disini kalau ada lagi
    
    return name;
  };

  useEffect(() => {
    async function fetchAllData() {
      let allRows = [];
      let page = 0;
      const pageSize = 100; // Tarik data per 100 baris
      let keepFetching = true;

      try {
        // 1. Cek Total Data di Server (Head Request)
        const countQuery = await supabase
          .from('time_logs')
          .select('*', { count: 'exact', head: true });
        
        setServerCount(countQuery.count || 0);

        // 2. Loop Fetching Data
        while (keepFetching) {
          const from = page * pageSize;
          const to = (page + 1) * pageSize - 1;

          const { data, error } = await supabase
            .from('time_logs') 
            .select('*')
            .order('created_at', { ascending: false })
            .range(from, to);

          if (error) throw error;

          if (data && data.length > 0) {
            allRows = [...allRows, ...data];
            
            // Stop kalau data yang ditarik kurang dari jatah per halaman
            if (data.length < pageSize) keepFetching = false;
            else page++; 
          } else {
            keepFetching = false; 
          }
        }
        
        setLoadedCount(allRows.length);
        processData(allRows);

      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchAllData();
  }, []);

  const processData = (rows) => {
    // A. Filter Active Tasks (Belum Selesai)
    const active = rows.filter(log => log.end_time === null);
    setActiveTasks(active);

    // B. Olah Bar Chart (Total Durasi - DIJUMLAHKAN)
    const clientMap = {};
    rows.forEach(log => {
      // Pastikan project ada & punya durasi (task selesai)
      if (log.project_name && log.duration_minutes) {
        
        // 1. Bersihkan Nama (Gabung Gelato dll)
        const name = cleanProjectName(log.project_name);
        
        // 2. Konversi Menit ke Jam
        const hours = parseFloat(log.duration_minutes) / 60;
        
        // 3. AKUMULASI (PENJUMLAHAN)
        // Rumus: Total Saat Ini + Jam Baru
        clientMap[name] = (clientMap[name] || 0) + hours;
      }
    });
    
    // Sort dari durasi terpanjang
    const sortedClients = Object.entries(clientMap).sort((a, b) => b[1] - a[1]);
    
    setClientStats({
      labels: sortedClients.map(i => i[0]),
      series: [{ 
        name: "Total Durasi", 
        data: sortedClients.map(i => parseFloat(i[1].toFixed(1))) // Ambil 1 desimal
      }]
    });

    // C. Olah Pie Chart (Distribusi User)
    const userMap = {};
    rows.forEach(log => {
      if (log.user_name) {
        const name = log.user_name.toUpperCase();
        userMap[name] = (userMap[name] || 0) + 1;
      }
    });
    setUserStats({ labels: Object.keys(userMap), series: Object.values(userMap) });
  };

  // --- CONFIG CHART ---
  const barChartConfig = {
    chart: { toolbar: { show: false }, background: 'transparent' },
    colors: ["#FBEF76"], // Warna Kuning Ideola
    plotOptions: { bar: { borderRadius: 4, horizontal: false, columnWidth: '55%' } },
    dataLabels: { enabled: false },
    xaxis: { 
      categories: clientStats.labels, 
      labels: { style: { colors: "#616161", fontSize: '11px', fontWeight: 700 } } 
    },
    grid: { show: true, borderColor: "#eeeeee", strokeDashArray: 4 },
    tooltip: { 
      theme: "dark", 
      y: { 
        formatter: (val) => `${Math.round(val * 60)} Menit -> ${val} Jam` 
      } 
    }
  };

  const pieChartConfig = {
    labels: userStats.labels,
    colors: ["#FBEF76", "#FDD835", "#FBC02D", "#F9A825", "#F57F17", "#212121"], 
    legend: { position: 'bottom' },
    dataLabels: { enabled: true, style: { colors: ['#000'] }, dropShadow: { enabled: false } },
    stroke: { show: false },
    tooltip: { theme: "dark" }
  };

  return (
    <div className="mt-12">
      {/* STATUS INDICATOR */}
      <div className="mb-4 px-1 flex items-center gap-2">
        <div className={`w-3 h-3 rounded-full ${loading ? 'bg-yellow-500 animate-pulse' : (loadedCount === serverCount ? 'bg-green-500' : 'bg-orange-500')}`}></div>
        <Typography variant="small" className="text-gray-700 font-mono font-bold">
          {loading 
            ? "Sedang mengaudit data..." 
            : `Data Tampil: ${loadedCount} | Total Server: ${serverCount}`}
        </Typography>
      </div>

      <div className="mb-12 grid gap-y-10 gap-x-6 md:grid-cols-2 xl:grid-cols-2">
        {/* CHART 1 */}
        <Card className="border border-blue-gray-100 shadow-sm h-full">
          <CardHeader variant="gradient" className="mb-4 p-6 shadow-none bg-[#1a1b1e]">
            <Typography variant="h6" color="white" className="font-bold">Total Waktu per Client</Typography>
            <Typography variant="small" className="text-gray-400 font-normal">Sudah digabung (Merged & Summed)</Typography>
          </CardHeader>
          <CardBody className="px-2 pb-0 pt-0">
            <ReactApexChart type="bar" height={240} series={clientStats.series} options={barChartConfig} />
          </CardBody>
        </Card>

        {/* CHART 2 */}
        <Card className="border border-blue-gray-100 shadow-sm h-full">
          <CardHeader variant="gradient" className="mb-4 p-6 shadow-none bg-[#1a1b1e]">
            <Typography variant="h6" color="white" className="font-bold">Distribusi Task Team</Typography>
            <Typography variant="small" className="text-gray-400 font-normal">Aktifitas per orang</Typography>
          </CardHeader>
          <CardBody className="px-2 pb-0 pt-0 flex justify-center items-center min-h-[240px]">
            <ReactApexChart type="pie" width={350} series={userStats.series} options={pieChartConfig} />
          </CardBody>
        </Card>
      </div>

      {/* TABLE */}
      <Card className="overflow-hidden border border-blue-gray-100 shadow-sm">
        <CardHeader floated={false} shadow={false} color="transparent" className="m-0 flex items-center justify-between p-6">
          <div>
            <Typography variant="h6" color="blue-gray" className="mb-1">Sedang Dikerjakan (Live)</Typography>
            <Typography variant="small" className="flex items-center gap-1 font-normal text-blue-gray-600">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" /> Realtime update
            </Typography>
          </div>
        </CardHeader>
        <CardBody className="overflow-x-scroll px-0 pt-0 pb-2">
          <table className="w-full min-w-[640px] table-auto text-left">
            <thead>
              <tr className="bg-blue-gray-50/50">
                {["User", "Project", "Task Name", "Started At", "Status"].map((el) => (
                  <th key={el} className="border-b border-blue-gray-50 py-3 px-5 text-left">
                    <Typography variant="small" className="text-[11px] font-bold uppercase text-blue-gray-400">{el}</Typography>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeTasks.length > 0 ? activeTasks.map((task, key) => (
                <tr key={key} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-5 border-b border-blue-gray-50 font-bold text-blue-gray-900">{task.user_name ? task.user_name.toUpperCase() : "-"}</td>
                  
                  {/* PENGGUNAAN CLEAN PROJECT NAME DI SINI JUGA */}
                  <td className="py-3 px-5 border-b border-blue-gray-50">
                    <Chip 
                        variant="ghost" 
                        value={cleanProjectName(task.project_name)} 
                        className="rounded-full w-fit text-[10px] font-bold bg-[#FBEF76] text-black"
                    />
                  </td>
                  
                  <td className="py-3 px-5 border-b border-blue-gray-50 text-sm font-medium">{task.task_name}</td>
                  <td className="py-3 px-5 border-b border-blue-gray-50 text-xs text-blue-gray-500">
                    {new Date(task.start_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="py-3 px-5 border-b border-blue-gray-50">
                    <div className="flex items-center gap-1 text-green-600 font-bold text-xs">
                      <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                      WORKING
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="py-6 text-center text-gray-500 italic">Belum ada yang aktif ngerjain task nih.</td></tr>
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}

export default Home;