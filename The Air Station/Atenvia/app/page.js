"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import users from "@/data/users.json";
import { signIn } from "@/lib/session";

export default function LoginPage() {
  const router = useRouter();
  const [demoId, setDemoId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function pickDemo(id) {
    setDemoId(id);
    const u = users.find((x) => x.id === id);
    setEmail(u ? u.email : "");
    setPassword(u ? "demo-password" : "");
    setError("");
  }

  function submit(e) {
    e.preventDefault();
    // Prototype: any password works for a known email.
    const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || !password) {
      setError("Check your email and password, or pick a demo account above.");
      return;
    }
    signIn(u.id);
    router.push("/dashboard");
  }

  return (
    <main className="login">
      <section className="login-left">
        <span className="logo"><span className="logo-mark" />Atenvia</span>

        <div className="login-form-wrap">
          <form className="login-form" onSubmit={submit}>
            <h1>Sign in</h1>

            <div className="demo-box">
              <label htmlFor="demo" className="small" style={{ fontWeight: 500 }}>Demo account</label>
              <select id="demo" className="select select-sm" value={demoId} onChange={(e) => pickDemo(e.target.value)}>
                <option value="">Choose a role to fill in the form</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.role} · {u.name}</option>
                ))}
              </select>
            </div>

            <div className="divider">or sign in with your account</div>

            <div className="field">
              <label htmlFor="email">Work email</label>
              <input id="email" className="input" type="email" autoComplete="username" placeholder="name@clinic.sg" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div className="field">
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <label htmlFor="password">Password</label>
                <a href="#" className="small muted">Forgot password?</a>
              </div>
              <input id="password" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            {error && <p className="error">{error}</p>}

            <button className="btn btn-block" type="submit">Sign in</button>
          </form>
        </div>

        <div className="login-foot">
          <span>© 2026 The Air Station</span>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
        </div>
      </section>

      <aside className="login-right" aria-label="Image placeholder">
        <svg className="x" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true">
          <line x1="0" y1="0" x2="100" y2="100" stroke="#d4d4d4" strokeWidth="0.15" vectorEffect="non-scaling-stroke" />
          <line x1="100" y1="0" x2="0" y2="100" stroke="#d4d4d4" strokeWidth="0.15" vectorEffect="non-scaling-stroke" />
        </svg>
      </aside>
    </main>
  );
}
