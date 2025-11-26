import { useEffect, useMemo, useState } from "react";
import { getJSON } from "../api/client";
import { useNavigate } from "react-router-dom";
import { getSocket } from "../sockets/socket";

export default function OrdersListWithSocketMonthly() {
  const [orders, setOrders] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [monthlySums, setMonthlySums] = useState<any[]>([]);
  const token = localStorage.getItem("orgToken");
  const orgid = localStorage.getItem("orgid");
  const nav = useNavigate();

  useEffect(() => {
    let socket: any;
    let onOrderCreated: ((payload: any) => void) | null = null;

    (async () => {
      try {
        if (token) {
          const result = await getJSON("/api/orders", token);
          setOrders(result);
        }
        socket = getSocket();

        socket.emit("joinOrg", { orgid });

        onOrderCreated = (payload: any) => {
          const note = `New order #${payload.orderId}`;

          setNotifications((prev) => (prev[0] === note ? prev : [note, ...prev]));
          setTimeout(() => {
            setNotifications((prev) => prev.filter((n) => n !== note));
          }, 4000);

          if (token) {
            getJSON("/api/orders", token).then(setOrders).catch(() => {});
          }
        };

        socket.off("orderCreated");
        socket.on("orderCreated", onOrderCreated);
        socket.on("connect", () => console.log("[OrdersList] socket connected id:", socket.id));
      } catch (err) {
        console.error("OrderList socket/init error", err);
      }
    })();

    return () => {
      if (socket) {
        socket.off("orderCreated", onOrderCreated);
      }
    };
  }, [token, orgid]);

  const fetchMonthlySums = async () => {
    try {
      let url = "/api/orders/monthly-sums";
      const params = new URLSearchParams();
      if (orgid) params.append("orgid", orgid);
      const fullUrl = `${url}?${params.toString()}`;
      const result = await getJSON(fullUrl, token || undefined);
      setMonthlySums(result);
    } catch (err) {
      console.error("Fetch monthly sums error:", err);
    }
  };

  useEffect(() => {
    fetchMonthlySums();
  }, [orders, orgid, token]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [monthlySums.length, pageSize]);

  const totalItems = monthlySums.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const pagedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return monthlySums.slice(start, start + pageSize);
  }, [monthlySums, currentPage, pageSize]);

  const gotoPage = (p: number) => {
    const page = Math.min(Math.max(1, p), totalPages);
    setCurrentPage(page);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const size = Number(e.target.value) || 10;
    setPageSize(size);
  };


  return (
    <div className="container mt-4">
      <div className="col-md-8">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="m-0">Monthly Product Summary (All months)</h5>
          <div className="d-flex align-items-center gap-2">
            <label className="mb-0 small text-muted">Rows:</label>
            <select
              className="form-select form-select-sm"
              value={pageSize}
              onChange={handlePageSizeChange}
              style={{ width: "90px" }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        <div
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            zIndex: 9999,
            width: "320px",
          }}
        >
          {notifications.map((n, i) => (
            <div
              key={i}
              className="alert alert-warning alert-dismissible fade show shadow-sm mb-2"
            >
              {n}
              <button
                type="button"
                className="btn-close"
                onClick={() => {
                  const arr = [...notifications];
                  arr.splice(i, 1);
                  setNotifications(arr);
                }}
              ></button>
            </div>
          ))}
        </div>

        <table className="table table-sm table-bordered">
          <thead className="table-light">
            <tr>
              <th>Month</th>
              <th>Product</th>
              <th className="text-end">Total Amount</th>
              {/* <th className="text-end">Orders</th> */}
            </tr>
          </thead>
          <tbody>
            {totalItems === 0 ? (
              <tr>
                <td colSpan={4} className="text-center text-muted">
                  Loading...
                </td>
              </tr>
            ) : (
              pagedData.map((r: any, idx: number) => (
                <tr key={`${r.product ?? "prod"}-${r.month ?? "all"}-${(currentPage - 1) * pageSize + idx}`}>
                  <td>{r.month ?? "all"}</td>
                  <td>{r.product}</td>
                  <td className="text-end">{Number(r.totalAmount || 0).toFixed(2)}</td>
                  {/* <td className="text-end">{r.count ?? 0}</td> */}
                </tr>
              ))
            )}
          </tbody>
        </table>

        {totalItems > 0 && (
          <div className="d-flex justify-content-between align-items-center">
            <div className="small text-muted">
              Showing {(currentPage - 1) * pageSize + 1} -{" "}
              {Math.min(currentPage * pageSize, totalItems)} of {totalItems}
            </div>

            <nav aria-label="Monthly sums pagination">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                  <button className="page-link" onClick={() => gotoPage(currentPage - 1)}>
                    Prev
                  </button>
                </li>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    if (totalPages <= 7) return true;
                    if (p === 1 || p === totalPages) return true;
                    if (Math.abs(p - currentPage) <= 1) return true;
                    if (currentPage <= 3 && p <= 4) return true;
                    if (currentPage >= totalPages - 2 && p >= totalPages - 3) return true;
                    return false;
                  })
                  .map((p, i, arr) => {
                    const prev = arr[i - 1];
                    const showEllipsis = i > 0 && p - prev > 1;
                    return (
                      <span key={`wrap-${p}`} className="d-inline-flex align-items-center">
                        {showEllipsis && <li className="page-item disabled"><span className="page-link">…</span></li>}
                        <li className={`page-item ${p === currentPage ? "active" : ""}`}>
                          <button className="page-link" onClick={() => gotoPage(p)}>
                            {p}
                          </button>
                        </li>
                      </span>
                    );
                  })}

                <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                  <button className="page-link" onClick={() => gotoPage(currentPage + 1)}>
                    Next
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
