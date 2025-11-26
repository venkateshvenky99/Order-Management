const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export async function getJSON(path: string, token?: string) {
  const headers: Record<string,string> = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${API_BASE}${path}`, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function postJSON(path: string, body: any, token?: string) {
  const headers: Record<string,string> = { 
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };

  const res = await fetch(`${API_BASE}${path}`, { 
    method: 'POST', 
    headers, 
    body: JSON.stringify(body) 
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
