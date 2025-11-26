import { useEffect, useMemo, useState, useRef } from "react";
import { getJSON } from "../api/client";
import { useNavigate } from "react-router-dom";
import { getSocket } from "../sockets/socket";

type Order = any;

export default function OrdersListWithPagination() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [monthlySums, setMonthlySums] = useState<any[]>([]);

  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(25);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const token = localStorage.getItem("orgToken");
  const orgid = localStorage.getItem("orgid");
  const nav = useNavigate();

  const socketRef = useRef<any>(null);

  const normalizeOrdersResponse = (res: any) => {
    if (Array.isArray(res)) {
      return { data: res, total: res.length, pages: 1 };
    }

    if (res?.data && Array.isArray(res.data)) {
      return {
        data: res.data,
        total: typeof res.total === "number" ? res.total : res.data.length,
        pages: typeof res.pages === "number" ? res.pages : 1,
      };
    }

    if (res?.items && Array.isArray(res.items)) {
      return {
        data: res.items,
        total: typeof res.total === "number" ? res.total : res.items.length,
        pages: typeof res.pages === "number" ? res.pages : 1,
      };
    }

    for (const k of Object.keys(res || {})) {
      if (Array.isArray(res[k])) {
        return {
          data: res[k],
          total: typeof res.total === "number" ? res.total : res[k].length,
          pages: typeof res.pages === "number" ? res.pages : 1,
        };
      }
    }

    return { data: [], total: 0, pages: 1 };
  };

  const fetchOrders = async (p = page, l = limit) => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.append("page", String(p));
      params.append("limit", String(l));
      if (orgid) params.append("orgid", orgid);

      const url = `/api/orders?${params.toString()}`;
      const res = await getJSON(url, token || undefined);
      const normalized = normalizeOrdersResponse(res);

      setOrders(Array.isArray(normalized.data) ? normalized.data : []);
      setTotalCount(typeof normalized.total === "number" ? normalized.total : 0);
      setTotalPages(typeof normalized.pages === "number" ? normalized.pages : Math.max(1, Math.ceil((normalized.total || 0) / l)));
    } catch (err: any) {
      console.error("fetchOrders error", err);
      setError(err?.message || "Failed to fetch orders");
      setOrders([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlySums = async () => {
    try {
      const params = new URLSearchParams();
      if (orgid) params.append("orgid", orgid);
      const url = `/api/orders/monthly-sums?${params.toString()}`;

      const res = await getJSON(url, token || undefined);
      setMonthlySums(Array.isArray(res) ? res : res?.data ?? []);
    } catch (err) {
      console.error("fetchMonthlySums error", err);
      setMonthlySums([]);
    }
  };

  useEffect(() => {
    fetchOrders(page, limit);
  }, [page, limit, orgid, token]);

  useEffect(() => {
    fetchMonthlySums();
  }, [orgid, token]);

  useEffect(() => {
    let mounted = true;
    const socket = getSocket();
    socketRef.current = socket;

    socket.emit("joinOrg", { orgid });

    const onOrderCreated = (payload: any) => {
      const note = `New order #${payload.orderId ?? payload._id ?? ""}`;
      setNotifications((prev) => (prev[0] === note ? prev : [note, ...prev]));
      setTimeout(() => setNotifications((prev) => prev.filter((n) => n !== note)), 4000);

      const incomingOrder = payload.order ?? payload;

      setOrders((prev) => {
        const arr = Array.isArray(prev) ? prev.slice() : [];
        arr.unshift(incomingOrder);
        return arr.slice(0, limit);
      });

      setTotalCount((c) => c + 1);
      setTotalPages((tp) => Math.max(1, Math.ceil((totalCount + 1) / limit)));

    };

    socket.off("orderCreated");
    socket.on("orderCreated", onOrderCreated);

    socket.on("connect", () => console.log("[OrdersList] socket connected id:", socket.id));

    return () => {
      mounted = false;
      if (socketRef.current) {
        socketRef.current.off("orderCreated", onOrderCreated);
      }
    };
  }, [orgid, token, limit, page, totalCount]);

  const canPrev = page > 1;
  const canNext = page < totalPages;

  const goToPage = (p: number) => {
    const next = Math.max(1, Math.min(totalPages, p));
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const windowSize = 5;
    let start = Math.max(1, page - Math.floor(windowSize / 2));
    let end = start + windowSize - 1;
    if (end > totalPages) {
      end = totalPages;
      start = Math.max(1, end - windowSize + 1);
    }
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [page, totalPages]);

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h3 className="m-0">Orders for {orgid}</h3>
          <small className="text-muted">Showing page {page} of {totalPages} — {totalCount} items</small>
        </div>

        <div className="d-flex gap-2">
          <button className="btn btn-secondary" onClick={() => nav("/create")}>
            Create
          </button>

          <button
            className="btn btn-danger"
            onClick={() => {
              localStorage.clear();
              window.location.href = "/";
            }}
          >
            Logout
          </button>
        </div>
      </div>

      <div style={{ position: "fixed", top: "20px", right: "20px", zIndex: 9999, width: "320px" }}>
        {notifications.map((n, i) => (
          <div key={i} className="alert alert-warning alert-dismissible fade show shadow-sm mb-2">
            {n}
            <button type="button" className="btn-close" onClick={() => {
              const arr = [...notifications];
              arr.splice(i, 1);
              setNotifications(arr);
            }}></button>
          </div>
        ))}
      </div>

      <div className="row">
        <div className="col-md-8">
          <h5>Order List</h5>

          <div className="d-flex justify-content-between align-items-center mb-2">
            <div>
              <label className="form-label small mb-0">Page size</label>
              <select className="form-select form-select-sm" value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>
                {[10, 25, 50, 100, 200].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>

            <div>
              <button className="btn btn-sm btn-outline-primary me-1" onClick={() => goToPage(1)} disabled={!canPrev}>First</button>
              <button className="btn btn-sm btn-outline-primary me-1" onClick={() => goToPage(page - 1)} disabled={!canPrev}>Prev</button>

              {pageNumbers.map((p) => (
                <button key={p} className={`btn btn-sm me-1 ${p === page ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => goToPage(p)}>
                  {p}
                </button>
              ))}

              <button className="btn btn-sm btn-outline-primary me-1" onClick={() => goToPage(page + 1)} disabled={!canNext}>Next</button>
              <button className="btn btn-sm btn-outline-primary" onClick={() => goToPage(totalPages)} disabled={!canNext}>Last</button>
            </div>
          </div>

          <table className="table table-bordered table-striped mt-3">
            <thead className="table-dark">
              <tr>
                <th>ID</th>
                <th>Product</th>
                <th>Quantity</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center">Loading...</td></tr>
              ) : error ? (
                <tr><td colSpan={4} className="text-center text-danger">{error}</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={4} className="text-center text-muted">No orders</td></tr>
              ) : (
                orders.map((order) => (
                  <tr key={order._id ?? order.id ?? Math.random()}>
                    <td>{order._id ?? order.id ?? "-"}</td>
                    <td>{order.productid?.productname || order.productname || "-"}</td>
                    <td>{order.quantity ?? "-"}</td>
                    <td>{order.createdAt ? new Date(order.createdAt).toLocaleString() : "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="col-md-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="m-0">Monthly Sum (All months)</h5>
          </div>

          <table className="table table-sm table-bordered">
            <thead className="table-light">
              <tr>
                <th>Month</th>
                <th>Product</th>
                <th className="text-end">Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {monthlySums.length === 0 ? (
                <tr><td colSpan={3} className="text-center text-muted">No data</td></tr>
              ) : (
                monthlySums.map((r: any, i: number) => (
                  <tr key={`${r.product}-${r.month ?? "all"}-${i}`}>
                    <td>{r.month ?? "all"}</td>
                    <td>{r.product}</td>
                    <td className="text-end">{Number(r.totalAmount || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
