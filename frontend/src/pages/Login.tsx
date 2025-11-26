import React, { useState } from "react";
import { postJSON } from "../api/client";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  const [orgid, setOrgid] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      const res = await postJSON("/api/auth/login", { orgid, password });
      // localStorage.setItem("orgToken", res.token);
      // localStorage.setItem("orgid", res.org.orgid);
      // localStorage.setItem("orgname", res.org.orgname);
      // nav("/orders");
      console.log("login res", res);

      if (res.token && res.org) {
        localStorage.setItem("orgToken", res.token);
        localStorage.setItem("orgid", res.org.orgid);
        localStorage.setItem("orgname", res.org.orgname);
        nav("/orders");
        return;
      }

      if (res.user) {
        localStorage.setItem("userEmail", res.user.userEmail);
        localStorage.setItem("userName", res.user.userName);

        nav("/create");
        return;
      }

      setErr("Login failed");
    } catch (e: any) {
      setErr("Login failed");
    }
  }

  return (
    <div className="container mt-5">
      <div
        className="card shadow p-4"
        style={{ maxWidth: "420px", margin: "auto" }}
      >
        <h3 className="text-center mb-4">Organization Login</h3>

        <form onSubmit={submit}>
          <div className="mb-3">
            <label className="form-label">Org ID</label>
            <input
              className="form-control"
              value={orgid}
              onChange={(e) => setOrgid(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button className="btn btn-primary w-100" type="submit">
            Login
          </button>

          <div className="text-center my-3">
            <span className="text-muted">— or —</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary w-100"
            onClick={() => nav("/create")}
          >
            User
          </button>

          {err && <div className="alert alert-danger mt-3">{err}</div>}
        </form>

        <div className="mt-3 text-muted">
          Demo orgs: <b>org-amazon</b>, <b>org-flipkart</b>, <b>org-ajio</b>,
          password <b>12345</b>
        </div>
      </div>
    </div>
  );
}
