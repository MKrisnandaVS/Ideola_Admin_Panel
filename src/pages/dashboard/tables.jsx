import React, { useEffect, useState } from "react";
import {
  Card,
  CardHeader,
  CardBody,
  Typography,
  Chip,
  Avatar,
} from "@material-tailwind/react";
import { supabase } from "@/lib/supabase";

export function Tables() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalData, setTotalData] = useState(0); // Buat indikator jumlah data

  useEffect(() => {
    fetchLogs();
  }, []);

  async function fetchLogs() {
    try {
      // UPGRADE 1: Tambah .limit(2000) biar data lama juga ke-load
      const { data, error } = await supabase
        .from('time_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(2000); // <-- INI KUNCINYA

      if (error) throw error;
      if (data) {
        setLogs(data);
        setTotalData(data.length);
      }
    } catch (error) {
      console.error("Error fetching logs:", error.message);
    } finally {
      setLoading(false);
    }
  }

  // Helper function buat format status
  const getStatusColor = (endTime) => {
    return endTime === null ? "green" : "blue-gray";
  };

  const getStatusLabel = (endTime) => {
    return endTime === null ? "WORKING" : "COMPLETED";
  };

  return (
    <div className="mt-12 mb-8 flex flex-col gap-12">
      <Card>
        <CardHeader variant="gradient" color="yellow" className="mb-8 p-6 flex justify-between items-center">
          <div>
            <Typography variant="h6" color="blue-gray" className="font-bold text-gray-900">
              Riwayat Aktifitas Tim (Time Logs)
            </Typography>
            <Typography variant="small" className="text-gray-700 font-normal mt-1">
              Menampilkan {totalData} data terakhir
            </Typography>
          </div>
        </CardHeader>
        <CardBody className="overflow-x-scroll px-0 pt-0 pb-2">
          <table className="w-full min-w-[640px] table-auto text-left">
            <thead>
              <tr>
                {["User", "Project", "Task", "Status", "Duration", "Date"].map((el) => (
                  <th
                    key={el}
                    className="border-b border-blue-gray-50 py-3 px-5 text-left"
                  >
                    <Typography
                      variant="small"
                      className="text-[11px] font-bold uppercase text-blue-gray-400"
                    >
                      {el}
                    </Typography>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-gray-500">
                    Sedang memuat data... 🚀
                  </td>
                </tr>
              ) : logs.map((log, key) => {
                const className = `py-3 px-5 ${
                  key === logs.length - 1 ? "" : "border-b border-blue-gray-50"
                }`;

                return (
                  <tr key={log.id || key} className="hover:bg-gray-50 transition-colors">
                    {/* 1. USER (UPPERCASE) */}
                    <td className={className}>
                      <div className="flex items-center gap-4">
                        <Avatar
                          src={`https://ui-avatars.com/api/?name=${log.user_name}&background=random`}
                          alt={log.user_name}
                          size="sm"
                          variant="rounded"
                        />
                        <div>
                          <Typography variant="small" color="blue-gray" className="font-bold">
                            {log.user_name.toUpperCase()}
                          </Typography>
                        </div>
                      </div>
                    </td>

                    {/* 2. PROJECT (UPPERCASE) */}
                    <td className={className}>
                      <Typography className="text-xs font-bold text-blue-gray-600">
                        {log.project_name.toUpperCase()}
                      </Typography>
                    </td>

                    {/* 3. TASK NAME */}
                    <td className={className}>
                      <Typography className="text-xs font-normal text-blue-gray-600 max-w-[250px] truncate" title={log.task_name}>
                        {log.task_name}
                      </Typography>
                    </td>

                    {/* 4. STATUS */}
                    <td className={className}>
                      <Chip
                        variant="ghost"
                        color={getStatusColor(log.end_time)}
                        value={getStatusLabel(log.end_time)}
                        className="py-0.5 px-2 text-[10px] font-extrabold w-fit"
                      />
                    </td>

                    {/* 5. DURATION */}
                    <td className={className}>
                      <Typography className="text-xs font-semibold text-blue-gray-600">
                        {log.duration_minutes 
                          ? `${parseFloat(log.duration_minutes).toFixed(0)} min` 
                          : "-"}
                      </Typography>
                    </td>

                    {/* 6. DATE */}
                    <td className={className}>
                      <Typography className="text-xs font-normal text-blue-gray-500">
                         {new Date(log.created_at).toLocaleDateString('id-ID', {
                           day: '2-digit', month: 'short', hour: '2-digit', minute:'2-digit'
                         })}
                      </Typography>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}

export default Tables;