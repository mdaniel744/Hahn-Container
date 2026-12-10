export function readEnquiry() {
  try {
    const rows=JSON.parse(localStorage.getItem('hahn-enquiry')||'[]');
    return Array.isArray(rows)?rows.filter(r=>Number.isInteger(r.id)&&r.qty>0):[];
  } catch {return [];}
}
export function saveEnquiry(rows) {
  localStorage.setItem('hahn-enquiry',JSON.stringify(rows));
  window.dispatchEvent(new Event('hahn-enquiry'));
}
