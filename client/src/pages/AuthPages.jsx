import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { Brand } from "../components/Common.jsx";
import Chronograph from "../components/Chronograph.jsx";
import { api, apiErrorMessage } from "../utils/api.js";
import { demo, useAuthStore } from "../stores/index.js";
import { enterDemo } from "../hooks/index.js";
function Auth({ register }) {
  const [error, warn] = useState(""),
    [busy, set] = useState(false),
    [visible, toggle] = useState(false);
  async function login(event) {
    event.preventDefault();
    set(true);
    warn("");
    try {
      const { data } = await api.post(
        register ? "/auth/register" : "/auth/login",
        Object.fromEntries(new FormData(event.currentTarget)),
      );
      useAuthStore.getState().setAuth(data.user, data.token);
    } catch (err) {
      warn(apiErrorMessage(err));
      set(false);
    }
  }
  return (
    <>
      <div className="auth">
        <div className="panel">
          <div className="poster">
            <Brand />
            <Chronograph />
            <h1>
              Practice the trade.
              <br />
              Replay the decision.
            </h1>
          </div>
          <form className="stack" onSubmit={login}>
            <h1>{register ? "Create account" : "Welcome back"}</h1>
            <p>
              {demo
                ? "Local simulator. Use made-up credentials only."
                : "Paper trading with virtual funds and simulated prices."}
            </p>
            {register && (
              <label>
                Name
                <input required minLength={2} maxLength={80} name="name" autoComplete="name" />
              </label>
            )}
            <label>
              Email
              <input type="email" required name="email" autoComplete="username" />
            </label>
            <label>
              Password
              <div className="pass">
                <input
                  required
                  type={visible ? "text" : "password"}
                  autoComplete={register ? "new-password" : "current-password"}
                  name="password"
                  minLength={register ? 8 : 1}
                  maxLength={72}
                />
                <button title="Toggle password" type="button" onClick={() => toggle(!visible)}>
                  {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {error && <div className="alert">{error}</div>}
            <button disabled={busy} className="btn primary">
              {register ? "Create account" : "Sign in"} <ArrowRight size={16} />
            </button>
            {demo && (
              <button
                type="button"
                className="btn"
                onClick={() => enterDemo().catch((e) => warn(apiErrorMessage(e)))}
              >
                Explore demo account
              </button>
            )}
            <Link className="accent" to={register ? "/login" : "/register"}>
              {register ? "Sign in instead" : "Create a practice account"}
            </Link>
          </form>
        </div>
      </div>
      <footer className="wrap">
        <strong className="credit">Made with ❤️ by Sourabh</strong>
      </footer>
    </>
  );
}
export const LoginPage = () => <Auth />;
export const RegisterPage = () => <Auth register />;
