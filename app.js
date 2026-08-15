document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('pipeline-form');
    const tableBody = document.getElementById('table-body');
    const emptyState = document.getElementById('empty-state');
    const filterKp = document.getElementById('filter-kp');
    const filterSubsegmen = document.getElementById('filter-subsegmen');
    const filterActivity = document.getElementById('filter-activity');
    const filterDateFrom = document.getElementById('filter-date-from');
    const filterDateTo = document.getElementById('filter-date-to');
    const btnPrint = document.getElementById('btn-print');
    const btnExport = document.getElementById('btn-export');
    const mapSubsegmenFilter = document.getElementById('map-subsegmen-filter');
    const mapContainer = document.getElementById('map-container');

    const API_URL = 'http://localhost:3000/api/reports';

    // Colors mapping (matching CSS variables)
    const statusColors = {
        'Site Clearing': '#84cc16',
        'Stringing': '#facc15',
        'Welding': '#38bdf8',
        'NDT': '#f43f5e',
        'FJC': '#8b5cf6',
        'Holiday Test': '#ec4899',
        'Trenching': '#fb923c',
        'Lowering': '#c084fc',
        'Backfilling': '#4ade80',
        'TLB': '#2dd4bf'
    };

    const trackStatuses = ['Site Clearing', 'Stringing', 'Welding', 'NDT', 'FJC', 'Holiday Test', 'Trenching', 'Lowering', 'Backfilling', 'TLB'];

    let pipelineData = [];
    let editingId = null;

    // Helper: Parse KP string to meters (e.g., "01+250" -> 1250)
    function parseKP(kpString) {
        if (!kpString) return 0;
        const parts = kpString.replace(/\s/g, '').split('+');
        if (parts.length === 2) {
            const km = parseInt(parts[0]) || 0;
            const m = parseInt(parts[1]) || 0;
            return (km * 1000) + m;
        }
        return parseInt(kpString) || 0;
    }

    // Helper: Format Date
    function formatDate(dateString) {
        if (!dateString) return '-';
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('id-ID', options);
    }

    // Fetch data from API
    async function loadData() {
        try {
            const res = await fetch(API_URL + '?t=' + new Date().getTime());
            if (!res.ok) throw new Error("Failed to load data");
            pipelineData = await res.json();
            renderTable();
            renderMap();
        } catch (error) {
            console.error(error);
            tableBody.innerHTML = `<tr><td colspan="9" style="text-align: center; color: red;">Gagal memuat data dari server. Pastikan server (Node.js) menyala.</td></tr>`;
        }
    }

    // Render Table
    function renderTable() {
        tableBody.innerHTML = '';
        
        let filteredData = [...pipelineData];
        
        const subsegmenQuery = filterSubsegmen.value;
        if (subsegmenQuery) {
            filteredData = filteredData.filter(entry => entry.subsegmen === subsegmenQuery);
        }
        
        const activityQuery = filterActivity ? filterActivity.value : "";
        if (activityQuery) {
            filteredData = filteredData.filter(entry => entry.activity === activityQuery);
        }

        const kpQuery = filterKp.value.trim().toLowerCase();
        if (kpQuery) {
            filteredData = filteredData.filter(entry => 
                (entry.kp_from && entry.kp_from.toLowerCase().includes(kpQuery)) || 
                (entry.kp_to && entry.kp_to.toLowerCase().includes(kpQuery))
            );
        }

        const dateFrom = filterDateFrom ? filterDateFrom.value : "";
        const dateTo = filterDateTo ? filterDateTo.value : "";
        if (dateFrom) {
            filteredData = filteredData.filter(entry => entry.tanggal_laporan >= dateFrom);
        }
        if (dateTo) {
            filteredData = filteredData.filter(entry => entry.tanggal_laporan <= dateTo);
        }

        // Determine if we need to show Pipe Data columns
        const pipeRequiresActivities = ['Stringing', 'Welding', 'NDT', 'FJC', 'Holiday Test'];
        let showPipeData = false;
        
        if (activityQuery && pipeRequiresActivities.includes(activityQuery)) {
            showPipeData = true;
        } else if (!activityQuery) {
            showPipeData = filteredData.some(entry => pipeRequiresActivities.includes(entry.activity));
        }

        const thPipeNo = document.getElementById('th-pipe-no');
        const thHeatNo = document.getElementById('th-heat-no');
        if (thPipeNo) thPipeNo.style.display = showPipeData ? '' : 'none';
        if (thHeatNo) thHeatNo.style.display = showPipeData ? '' : 'none';

        document.getElementById('data-table').style.display = 'table';
        emptyState.style.display = 'none';

        if (filteredData.length === 0) {
            const tr = document.createElement('tr');
            // Adjust colspan dynamically
            const colspan = showPipeData ? 13 : 11;
            tr.innerHTML = `<td colspan="${colspan}" style="text-align: center; color: var(--text-muted); padding: 3rem;">Belum ada data. Silakan input melalui form.</td>`;
            tableBody.appendChild(tr);
        } else {
            filteredData.forEach(entry => {
                const tr = document.createElement('tr');
                if (entry.is_repair) tr.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
                
                let pipeHtml = '';
                if (showPipeData) {
                    pipeHtml = `
                        <td>${entry.pipe_no || '-'}</td>
                        <td>${entry.heat_no || '-'}</td>
                    `;
                }

                tr.innerHTML = `
                    <td>${formatDate(entry.tanggal_laporan)}</td>
                    <td>${formatDate(entry.tanggal_status || entry.tanggal_laporan)}</td>
                    <td>${entry.no_report || '-'}</td>
                    <td>
                        <span class="status-badge" style="background-color: ${statusColors[entry.activity] || '#ccc'}">
                            ${entry.activity}
                        </span>
                        ${entry.is_repair ? '<span style="color: #ef4444; font-size: 0.75rem; font-weight: bold; margin-left: 0.5rem;">(REPAIR)</span>' : ''}
                    </td>
                    <td><strong>${entry.kp_from}</strong></td>
                    <td><strong>${entry.kp_to}</strong></td>
                    ${pipeHtml}
                    <td>${entry.volume}</td>
                    <td>${entry.satuan}</td>
                    <td>${entry.sub_kontraktor || '-'}</td>
                    <td>${entry.keterangan || '-'}</td>
                    <td>
                        <div class="action-buttons">
                            <button type="button" class="btn-action btn-edit" data-id="${entry.id}">Edit</button>
                            <button type="button" class="btn-action btn-delete" data-id="${entry.id}">Hapus</button>
                        </div>
                    </td>
                `;
                tableBody.appendChild(tr);
            });
        }
    }

    // Render Map
    function renderMap() {
        if (!mapSubsegmenFilter) return;
        const selectedSubsegmen = mapSubsegmenFilter.value;
        
        if (!selectedSubsegmen) {
            mapContainer.innerHTML = `
                <div style="text-align: center; color: var(--text-muted); padding: 3rem;">
                    Silakan pilih Subsegmen pada dropdown di atas untuk melihat Street Map.
                </div>
            `;
            return;
        }

        const mapData = pipelineData.filter(d => d.subsegmen === selectedSubsegmen);
        
        const subsegmenBounds = {
            'Subsegmen 2A': { min: 272514, max: 356846 },
            'Subsegmen 2B': { min: 356846, max: 464548 },
            'Subsegmen 2C': { min: 464548, max: 538334 }
        };

        let minKP = 0;
        let maxKP = 5000;

        if (subsegmenBounds[selectedSubsegmen]) {
            minKP = subsegmenBounds[selectedSubsegmen].min;
            maxKP = subsegmenBounds[selectedSubsegmen].max;
        }

        if (mapData.length > 0) {
            // Re-evaluate min/max based on actual data
            let minDataKP = Math.min(...mapData.map(d => d.kp_from_val || parseKP(d.kp_from)));
            let maxDataKP = Math.max(...mapData.map(d => d.kp_to_val || parseKP(d.kp_to)));
            
            if (minDataKP < minKP) minKP = minDataKP - 500;
            if (maxDataKP > maxKP) maxKP = maxDataKP + 500;
        }

        const totalLength = maxKP - minKP;

        let html = `
            <div class="map-subsegmen-block" style="margin-bottom: 2rem; background: var(--bg-card); padding-bottom: 1.5rem;">
        `;

        trackStatuses.forEach(status => {
            html += `
                <div class="map-track-row">
                    <div class="map-track-label">${status}</div>
                    <div class="pipeline-track">
            `;

            const statusData = mapData.filter(d => d.activity === status);
            statusData.forEach(entry => {
                const startVal = entry.kp_from_val || parseKP(entry.kp_from);
                const endVal = entry.kp_to_val || parseKP(entry.kp_to);
                
                // Avoid drawing outside minKP
                const displayStart = Math.max(startVal, minKP);
                const displayEnd = Math.max(endVal, displayStart + 1); // at least 1 meter to be visible
                
                const startPercent = ((displayStart - minKP) / totalLength) * 100;
                const widthPercent = ((displayEnd - displayStart) / totalLength) * 100;
                const bgColor = statusColors[entry.activity] || '#ccc';

                html += `
                    <div class="pipeline-segment" 
                         style="left: ${startPercent}%; width: calc(${Math.max(0.2, widthPercent)}%); background-color: ${bgColor};" 
                         title="Vol: ${entry.volume}${entry.satuan} | KP: ${entry.kp_from} - ${entry.kp_to} | ${entry.tanggal_laporan}">
                    </div>
                `;
            });

            html += `
                    </div>
                </div>
            `;
        });

        // Markers Container
        html += `
            <div class="map-track-row" style="margin-top: -0.5rem; margin-bottom: 0;">
                <div class="map-track-label"></div>
                <div class="kp-markers" style="position: relative; flex-grow: 1; min-width: 600px; height: 20px;">
        `;

        const markerPoints = [minKP, minKP + (totalLength / 2), maxKP];
        markerPoints.forEach(kp => {
            const km = Math.floor(kp / 1000);
            const m = Math.floor(kp % 1000).toString().padStart(3, '0');
            const percent = ((kp - minKP) / totalLength) * 100;
            html += `<div class="kp-marker" style="left: ${percent}%;">${km}+${m}</div>`;
        });

        html += `
                </div>
            </div>
            </div>
        `;

        mapContainer.innerHTML = html;
    }

    // Handle Form Submit
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(form);
        const newEntry = Object.fromEntries(formData.entries());
        
        // Calculate KP From & To Strings
        const kpFromKm = document.getElementById('kpFromKm').value;
        const kpFromM = document.getElementById('kpFromM').value;
        const kpToKm = document.getElementById('kpToKm').value;
        const kpToM = document.getElementById('kpToM').value;

        const formatKPString = (km, m) => {
            let mStr = parseFloat(m).toString();
            if (mStr.indexOf('.') === -1) {
                 return `${km}+${mStr.padStart(3, '0')}`;
            } else {
                 let parts = mStr.split('.');
                 return `${km}+${parts[0].padStart(3, '0')}.${parts[1]}`;
            }
        };

        newEntry.kp_from = formatKPString(kpFromKm, kpFromM);
        newEntry.kp_to = formatKPString(kpToKm, kpToM);
        
        // Calculate numeric KPs for DB and mapping
        newEntry.kp_from_val = parseKP(newEntry.kp_from);
        newEntry.kp_to_val = parseKP(newEntry.kp_to);
        newEntry.is_repair = document.getElementById('is_repair').checked;

        // Ensure subsegmen is set based on KP
        if (!newEntry.subsegmen) {
             if (newEntry.kp_from_val >= 272514 && newEntry.kp_from_val < 356846) newEntry.subsegmen = 'Subsegmen 2A';
             else if (newEntry.kp_from_val >= 356846 && newEntry.kp_from_val < 464548) newEntry.subsegmen = 'Subsegmen 2B';
             else if (newEntry.kp_from_val >= 464548 && newEntry.kp_from_val <= 538334) newEntry.subsegmen = 'Subsegmen 2C';
             else newEntry.subsegmen = 'Subsegmen 2C'; // Fallback
        }

        try {
            if (editingId) {
                // Update
                const res = await fetch(API_URL + '/' + editingId, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newEntry)
                });
                
                const data = await res.json();
                if (!res.ok) {
                    alert(data.error || "Gagal mengupdate data");
                    return; // Stop execution
                }
                
                editingId = null;
                form.querySelector('.btn-submit').innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
                    Simpan Data
                `;
            } else {
                // Create
                const res = await fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newEntry)
                });
                
                const data = await res.json();
                if (!res.ok) {
                    alert(data.error || "Gagal menyimpan data");
                    return; // Stop execution
                }
            }
            
            form.reset();
            
            // Set dates to today for convenience
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('tanggalLaporan').value = today;
            document.getElementById('tanggal_status').value = today;

            await loadData();
        } catch (error) {
            console.error(error);
            alert("Terjadi kesalahan saat menyimpan data.");
        }
    });

    // Toggle Pipe Data fields based on Activity
    const activitySelect = document.getElementById('activity');
    const pipeDataGroup = document.getElementById('pipeDataGroup');
    const pipeRequiresActivities = ['Stringing', 'Welding', 'NDT', 'FJC', 'Holiday Test'];

    if (activitySelect && pipeDataGroup) {
        activitySelect.addEventListener('change', (e) => {
            if (pipeRequiresActivities.includes(e.target.value)) {
                pipeDataGroup.style.display = 'flex';
            } else {
                pipeDataGroup.style.display = 'none';
                document.getElementById('pipe_no').value = '';
                document.getElementById('heat_no').value = '';
            }
        });
    }

    // Handle Edit & Delete Actions (Event Delegation)
    tableBody.addEventListener('click', async (e) => {
        const btnDelete = e.target.closest('.btn-delete');
        const btnEdit = e.target.closest('.btn-edit');

        if (btnDelete) {
            if (confirm('Apakah Anda yakin ingin menghapus data ini?')) {
                const id = btnDelete.dataset.id;
                try {
                    await fetch(API_URL + '/' + id, { method: 'DELETE' });
                    await loadData();
                } catch(err) {
                    console.error(err);
                    alert("Gagal menghapus data.");
                }
            }
        }

        if (btnEdit) {
            const id = btnEdit.dataset.id;
            const entry = pipelineData.find(d => d.id == id);
            if (entry) {
                for (const key in entry) {
                    const input = form.elements[key];
                    if (input && input.type !== 'checkbox' && key !== 'kp_from' && key !== 'kp_to') input.value = entry[key];
                }
                
                // Parse KP strings back to split inputs
                if (entry.kp_from) {
                    const parts = entry.kp_from.split('+');
                    if (parts.length === 2) {
                        document.getElementById('kpFromKm').value = parts[0];
                        document.getElementById('kpFromM').value = parseFloat(parts[1]);
                    }
                }
                if (entry.kp_to) {
                    const parts = entry.kp_to.split('+');
                    if (parts.length === 2) {
                        document.getElementById('kpToKm').value = parts[0];
                        document.getElementById('kpToM').value = parseFloat(parts[1]);
                    }
                }

                document.getElementById('is_repair').checked = !!entry.is_repair;
                
                editingId = id;
                
                // Trigger change event to show/hide pipe fields
                if (activitySelect) {
                    activitySelect.dispatchEvent(new Event('change'));
                }

                form.querySelector('.btn-submit').innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    Update Data
                `;
                
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }
    });

    // Handle Filter
    filterKp.addEventListener('input', renderTable);
    if (filterSubsegmen) filterSubsegmen.addEventListener('change', renderTable);
    if (filterActivity) filterActivity.addEventListener('change', renderTable);
    if (filterDateFrom) filterDateFrom.addEventListener('change', renderTable);
    if (filterDateTo) filterDateTo.addEventListener('change', renderTable);
    if (mapSubsegmenFilter) mapSubsegmenFilter.addEventListener('change', renderMap);

    // Export to Excel
    if (btnExport) {
        btnExport.addEventListener('click', () => {
            if (filteredData.length === 0) {
                alert('Tidak ada data untuk diexport.');
                return;
            }

            // Determine if Pipe Data is needed based on current filter or data
            const pipeRequiresActivities = ['Stringing', 'Welding', 'NDT', 'FJC', 'Holiday Test'];
            const hasPipeData = filteredData.some(entry => pipeRequiresActivities.includes(entry.activity));

            // Format data for excel
            const excelData = filteredData.map(entry => {
                const row = {
                    'Tanggal Laporan': formatDateIndo(entry.tanggal_laporan),
                    'Tanggal Pelaksanaan': entry.tanggal_status ? formatDateIndo(entry.tanggal_status) : formatDateIndo(entry.tanggal_laporan),
                    'No. Report': entry.no_report || '-',
                    'Subsegmen': entry.subsegmen || '-',
                    'Aktivitas': entry.activity || '-',
                    'KP From': entry.kp_from || '-',
                    'KP To': entry.kp_to || '-'
                };

                if (hasPipeData) {
                    row['Pipe No'] = entry.pipe_no || '-';
                    row['Heat No'] = entry.heat_no || '-';
                }

                row['Volume'] = entry.volume ? Number(entry.volume).toFixed(2) : '-';
                row['Satuan'] = entry.satuan || '-';
                row['Sub-Kontraktor'] = entry.sub_kontraktor || '-';
                row['Keterangan'] = entry.keterangan || '-';

                return row;
            });

            // Create worksheet and workbook
            const worksheet = XLSX.utils.json_to_sheet(excelData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Data Pekerjaan");

            // Save file
            const timestamp = new Date().toISOString().slice(0,10);
            XLSX.writeFile(workbook, `Pipeline_Data_${timestamp}.xlsx`);
        });
    }

    // Auto-select Subsegmen based on KP From
    const kpFromInput = document.getElementById('kpFrom');
    const subsegmenInput = document.getElementById('subsegmen');
    if (kpFromInput && subsegmenInput) {
        kpFromInput.addEventListener('input', (e) => {
            const val = parseKP(e.target.value);
            if (val > 0) {
                if (val >= 272514 && val < 356846) subsegmenInput.value = 'Subsegmen 2A';
                else if (val >= 356846 && val < 464548) subsegmenInput.value = 'Subsegmen 2B';
                else if (val >= 464548 && val <= 538334) subsegmenInput.value = 'Subsegmen 2C';
            }
        });
    }

    // Handle Print
    if (btnPrint) {
        btnPrint.addEventListener('click', () => {
            window.print();
        });
    }

    // Initial setup
    const todayInit = new Date().toISOString().split('T')[0];
    document.getElementById('tanggalLaporan').value = todayInit;
    document.getElementById('tanggal_status').value = todayInit;
    
    // Start data load
    loadData();
});
