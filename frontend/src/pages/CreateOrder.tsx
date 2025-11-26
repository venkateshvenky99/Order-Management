import { useEffect, useState } from "react";
import { getJSON, postJSON } from "../api/client";
import { useNavigate } from "react-router-dom";
import { getSocket } from "../sockets/socket";

type Org = { orgid: string; orgname: string };
type Product = { _id: string; productname: string };

export default function CreateOrder() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<string>("");
  const [productId, setProductId] = useState<string>("");
  const storedOrgId = localStorage.getItem("orgid");
  const [qty, setQty] = useState<number>(1);

  const [msg, setMsg] = useState<string>("");
  const [msgType, setMsgType] = useState<"success" | "error" | "info">("info");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const orgList: Org[] = await getJSON("/api/orgs");
        setOrgs(orgList);

        // If localStorage had an orgid and it's present in the fetched list, use it
        // if (storedOrgId && orgList.some((o) => o.orgid === storedOrgId)) {
        //   setSelectedOrg(storedOrgId);
        // } else {
        //   // leave selectedOrg empty to force explicit user selection
        //   setSelectedOrg("");
        // }

        const productList: Product[] = await getJSON("/api/products");
        setProducts(productList);

        if (productList.length) setProductId(productList[0]._id);
      } catch (err: any) {
        console.error("Failed loading initial data", err);
        setMsg(
          "Failed to load organizations or products. Please refresh the page."
        );
        setMsgType("error");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // useEffect(() => {
  //   if (selectedOrg) {
  //     localStorage.setItem("orgid", selectedOrg);
  //   }
  // }, [selectedOrg]);

  async function submit() {
    if (!selectedOrg) {
      setMsg("Please select an organization");
      setMsgType("error");
      return;
    }
    if (!productId) {
      setMsg("Please select a product");
      setMsgType("error");
      return;
    }
    if (!qty || qty < 1) {
      setMsg("Please enter a valid quantity (at least 1)");
      setMsgType("error");
      return;
    }

    setLoading(true);
    setMsg("");
    try {
      await postJSON("/api/orders", {
        orgid: selectedOrg,
        productid: productId,
        quantity: qty,
      });

      setMsg("Order created successfully");
      setMsgType("success");

      setQty(1);
      // keep selectedOrg as-is (user likely wants same org); if you want to reset, uncomment next line:
      // if (orgs.length) setSelectedOrg(orgs[0].orgid);
      if (products.length) setProductId(products[0]._id);

      setTimeout(() => {
        setMsg("");
      }, 4000);
    } catch (err: any) {
      console.error("Create order error:", err);
      setMsg("Create order failed. Please check your inputs and try again.");
      setMsgType("error");
    } finally {
      setLoading(false);
    }
  }

  const displayedOrgName =
    orgs.find((o) => o.orgid === selectedOrg)?.orgname ||
    (selectedOrg ? selectedOrg : "No organization selected");

  useEffect(() => {
    const socket = getSocket();
    let handler: ((p: any) => void) | null = null;

    if (storedOrgId) {
      socket.emit("joinOrg", { orgid: storedOrgId });
    }

    handler = (payload: any) => {
      const note = `New order #${payload.orderId}`;
      setNotifications((prev) => (prev[0] === note ? prev : [note, ...prev]));
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n !== note));
      }, 4000);
    };

    socket.off("orderCreated");
    socket.on("orderCreated", handler);

    return () => {
      if (handler) socket.off("orderCreated", handler);
    };
  }, [storedOrgId]);

  return (
    <div className="container mt-4" style={{ position: "relative" }}>
      <div className="card shadow p-4">
        <h3 className="m-0">Orders for {displayedOrgName}</h3>
        <h3>Create Order</h3>

        <div className="mb-3">
          <label className="form-label" htmlFor="org-select">
            Organization
          </label>
          <select
            id="org-select"
            className="form-select"
            value={selectedOrg}
            onChange={(e) => setSelectedOrg(e.target.value)}
          >
            <option value="">-- select organization --</option>
            {orgs.map((o) => (
              <option key={o.orgid} value={o.orgid}>
                {o.orgname}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="product-select">
            Product
          </label>
          <select
            id="product-select"
            className="form-select"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
          >
            <option value="">-- select product --</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.productname}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="qty-input">
            Quantity
          </label>
          <input
            id="qty-input"
            type="text"
            className="form-control"
            value={qty}
            onChange={(e) => {
              const val = e.target.value;
              // Accept only digits 0–9
              if (/^\d*$/.test(val)) {
                setQty(Number(val || "0"));
              }
            }}
          />
        </div>

        <div className="d-flex gap-2 mt-3">
          <button
            className="btn btn-success"
            onClick={submit}
            disabled={loading}
            type="button"
          >
            {loading ? "Submitting..." : "Submit Order"}
          </button>

          {/* Show only if logged-in organization user */}
          {localStorage.getItem("orgToken") && (
            <button
              className="btn btn-secondary"
              onClick={() => nav("/orders")}
              type="button"
            >
              View Orders
            </button>
          )}
        </div>
      </div>

      {/* top-right alert popup (Bootstrap look) */}
      {msg && (
        <div
          role="alert"
          className={`alert ${
            msgType === "success" ? "alert-success" : "alert-danger"
          } alert-dismissible fade show`}
          style={{
            position: "fixed",
            top: 16,
            right: 16,
            minWidth: 260,
            zIndex: 1060,
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          }}
        >
          <div style={{ marginRight: 28 }}>{msg}</div>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setMsg("")}
            style={{ position: "absolute", top: 8, right: 8 }}
          />
        </div>
      )}
      {/* notifications container - keep it outside msg block */}
      <div
        style={{
          position: "fixed",
          top: 75,
          right: 16,
          zIndex: 1060,
          width: 320,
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
            />
          </div>
        ))}
      </div>
    </div>
  );
}
