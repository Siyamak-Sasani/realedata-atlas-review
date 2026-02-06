import toast from 'react-hot-toast';

interface ExportData {
  [key: string]: any;
}

/**
 * Export data to CSV format
 */
export const exportToCSV = (data: ExportData[], filename: string = 'export') => {
  if (data.length === 0) {
    toast.error('No data to export');
    return;
  }

  try {
    // Get headers from first object
    const headers = Object.keys(data[0]);
    
    // Create CSV content
    const csvContent = [
      headers.join(','), // Header row
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          // Handle values that might contain commas or quotes
          if (value === null || value === undefined) return '';
          const stringValue = String(value);
          if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return `"${stringValue.replace(/"/g, '""')}"`;
          }
          return stringValue;
        }).join(',')
      )
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast.success(`✅ Exported ${data.length} rows to CSV`);
  } catch (error) {
    console.error('Export to CSV failed:', error);
    toast.error('Failed to export CSV');
  }
};

/**
 * Export data to Excel format (using HTML table method)
 * Note: For better Excel support, consider adding xlsx library
 */
export const exportToExcel = (data: ExportData[], filename: string = 'export') => {
  if (data.length === 0) {
    toast.error('No data to export');
    return;
  }

  try {
    // Get headers from first object
    const headers = Object.keys(data[0]);
    
    // Create HTML table
    let html = '<html><head><meta charset="utf-8"></head><body><table>';
    
    // Add header row
    html += '<thead><tr>';
    headers.forEach(header => {
      html += `<th style="background-color: #f3f4f6; font-weight: bold; padding: 8px; border: 1px solid #d1d5db;">${header}</th>`;
    });
    html += '</tr></thead>';
    
    // Add data rows
    html += '<tbody>';
    data.forEach(row => {
      html += '<tr>';
      headers.forEach(header => {
        const value = row[header] === null || row[header] === undefined ? '' : row[header];
        html += `<td style="padding: 8px; border: 1px solid #d1d5db;">${value}</td>`;
      });
      html += '</tr>';
    });
    html += '</tbody></table></body></html>';

    // Create blob and download
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast.success(`✅ Exported ${data.length} rows to Excel`);
  } catch (error) {
    console.error('Export to Excel failed:', error);
    toast.error('Failed to export Excel');
  }
};

/**
 * Format property data for export
 */
export const formatPropertiesForExport = (properties: any[]) => {
  return properties.map(prop => ({
    'ID': prop.id,
    'Unit Code': prop.unit_code || '',
    'Developer': prop.developer || prop.developer_name || '',
    'Project': prop.project || prop.project_name || '',
    'Building': prop.building || prop.building_name || '',
    'Floor': prop.floor || '',
    'Bedrooms': prop.bedrooms || '',
    'Bathrooms': prop.bathrooms || '',
    'Unit Type': prop.unit_type || '',
    'Net Area (sqft)': prop.net_area || '',
    'Total Area (sqft)': prop.total_area || prop.area_sqft || '',
    'Price (AED)': prop.asking_price || prop.price_aed || '',
    'Price per sqft': prop.price_per_sqft || '',
    'View': prop.view || '',
    'Status': prop.status || '',
    'Payment Plan': prop.payment_plan || '',
    'Furnishing': prop.furnishing || '',
    'Location': prop.location || '',
    'Created': prop.created_at ? new Date(prop.created_at).toLocaleDateString() : ''
  }));
};



