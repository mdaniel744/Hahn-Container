export function readEnquiry() {
  try {
    const rows=JSON.parse(localStorage.getItem('hahn-enquiry')||'[]');
    return Array.isArray(rows)?rows.filter(r=>typeof r.id==='string'&&Number.isInteger(r.qty)&&r.qty>0).map(({id,qty})=>({id,qty})):[];
  } catch {return [];}
}
export function saveEnquiry(rows) {
  localStorage.setItem('hahn-enquiry',JSON.stringify(rows.map(({id,qty})=>({id,qty}))));
  window.dispatchEvent(new Event('hahn-enquiry'));
}
