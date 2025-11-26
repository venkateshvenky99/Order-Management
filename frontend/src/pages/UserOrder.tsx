import { useEffect, useState } from 'react';
import { getJSON, postJSON } from '../api/client';
import { useNavigate } from 'react-router-dom';

type Org = { orgid: string; orgname: string };
type Product = { _id: string; productname: string };

export default function UserOrder() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<string>('');
  const [productId, setProductId] = useState<string>('');
  const [qty, setQty] = useState<number>(1);

  // optional guest user fields
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');

  const [msg, setMsg] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  // tokens: if you later add user auth store token under 'userToken'
  const userToken = localStorage.getItem('userToken');

  useEffect(() => {
    (async () => {
      try {
        const o: Org[] = await getJSON('/api/orgs');
        setOrgs(o);
        if (o.length) setSelectedOrg(o[0].orgid);

        const p: Product[] = await getJSON('/api/products');
        setProducts(p);
        if (p.length) setProductId(p[0]._id);

        // if user belongs to an org stored in localStorage (optional), preselect it
        const userOrg = localStorage.getItem('userOrgId') || localStorage.getItem('orgid');
        if (userOrg) setSelectedOrg(userOrg);
      } catch (err: any) {
        setMsg('Failed to load initial data: ' + (err.message || err));
      }
    })();
  }, []);

  async function submitOrder() {
    setMsg('');
    if (!selectedOrg) { setMsg('Please select an organization'); return; }
    if (!productId) { setMsg('Please select a product'); return; }
    if (!qty || qty < 1) { setMsg('Quantity must be at least 1'); return; }

    const payload: any = {
      orgid: selectedOrg,
      productid: productId,
      quantity: qty,
    };

    // attach guest info if not logged in
    if (!userToken) {
      if (!name || !email) { setMsg('Please provide name and email to place order'); return; }
      payload.user = { name, email };
    }

    setLoading(true);
    try {
      // If you want to send user token, pass it as third argument: postJSON('/api/orders', payload, userToken)
      await postJSON('/api/orders', payload, userToken || undefined);
      setMsg('Order placed successfully');
      // reset form
      setQty(1);
      if (!userToken) { setName(''); setEmail(''); }
    } catch (err: any) {
      // backend may respond with string or JSON error body
      let text = err && err.message ? err.message : String(err);
      setMsg('Create order failed: ' + text);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: 20, maxWidth: 720}}>
      <h2>Place an Order</h2>

      <div style={{ marginBottom: 8 }}>
        <label>Organization</label><br />
        <select value={selectedOrg} onChange={e => setSelectedOrg(e.target.value)}>
          <option value="">-- select organization --</option>
          {orgs.map(o => <option key={o.orgid} value={o.orgid}>{o.orgname}</option>)}
        </select>
      </div>

      <div style={{ marginBottom: 8 }}>
        <label>Product</label><br />
        <select value={productId} onChange={e => setProductId(e.target.value)}>
          <option value="">-- select product --</option>
          {products.map(p => <option key={p._id} value={p._id}>{p.productname}</option>)}
        </select>
      </div>

      <div style={{ marginBottom: 8 }}>
        <label>Quantity</label><br />
        <input type="number" min={1} value={qty} onChange={e => setQty(Math.max(1, Number(e.target.value || '1')))} />
      </div>

      {!userToken && (
        <div style={{ marginTop: 12, padding: 8, border: '1px solid #eee', borderRadius: 6 }}>
          <h4>Your details (required)</h4>
          <div style={{ marginBottom: 8 }}>
            <label>Name</label><br />
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" />
          </div>
          <div style={{ marginBottom: 8 }}>
            <label>Email</label><br />
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <button onClick={submitOrder} disabled={loading}>{loading ? 'Placing...' : 'Place Order'}</button>
        <button onClick={() => nav('/')} style={{ marginLeft: 8 }}>Back</button>
      </div>

      {msg && <div style={{ marginTop: 12, color: msg.startsWith('Order placed') ? 'green' : 'red' }}>{msg}</div>}
    </div>
  );
}
