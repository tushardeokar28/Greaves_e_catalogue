import Portal from "./Portal";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
} from "@tanstack/react-query";
import { create } from "zustand";
import {
  User,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Check,
} from "lucide-react";
import { Button } from "./components/ui/button";
import { worker } from "./mock";
import "@fontsource-variable/roboto";
import "./style.css";
import "./cards.css";

const ready = worker.start().then(
  () => true,
  () => false,
);
const useVisibility = create<{
  show: boolean;
  toggle: (show: boolean) => void;
}>((set) => ({ show: false, toggle: (show) => set({ show }) }));
function ResetForm({ initial, back }: { initial: string; back: () => void }) {
  const [value, setValue] = useState(initial);
  const [checked, setChecked] = useState(false);
  const id = value.trim();
  const error = !id
    ? "Enter your dealer ID, user ID or email."
    : id.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)
      ? "Enter a valid email address."
      : "";
  const reset = useMutation({
    mutationFn: async () => {
      if (!(await ready)) throw Error();
      const response = await fetch("/api/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) throw Error();
    },
  });
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setChecked(true);
        if (error) {
          e.currentTarget.querySelector("input")?.focus();
          return;
        }
        if (!reset.isPending && !reset.isSuccess) reset.mutate();
      }}
    >
      <h1>Forgot Your Password?</h1>
      <p>
        Enter your registered Dealer ID or Email address. We'll send you
        verification instructions and a link to reset your password.
      </p>
      <label htmlFor="reset-id">Username</label>
      <div className="field">
        <User />
        <input
          autoFocus
          id="reset-id"
          required
          autoComplete="username"
          placeholder="e.g., DL-4209 or user@greavespartner.com"
          value={value}
          disabled={reset.isPending}
          aria-invalid={checked && !!error}
          aria-describedby={checked && error ? "reset-error" : undefined}
          onChange={(e) => {
            setValue(e.target.value);
            reset.reset();
          }}
        />
      </div>
      {checked && error && (
        <div id="reset-error" role="alert" className="field-error">
          {error}
        </div>
      )}
      {reset.isError && (
        <div role="alert" className="field-error">
          Unable to request a reset. Please try again.
        </div>
      )}
      <Button disabled={reset.isPending || reset.isSuccess}>
        {reset.isPending ? "Sending…" : "Send Reset Instructions"}{" "}
        <ArrowRight />
      </Button>
      {reset.isSuccess && (
        <div role="status" className="mt-3 text-green-800">
          Demo reset request received. No email was sent.
        </div>
      )}
      <Button
        type="button"
        variant="link"
        className="w-full mt-2"
        onClick={back}
      >
        <ArrowLeft /> Back to Sign In
      </Button>
    </form>
  );
}
function NewPasswordField({label,id,value,update}:{label:string;id:string;value:string;update:(v:string)=>void}) {
  const [visible, reveal] = useState(false);
  return <>
    <label htmlFor={id}>{label}</label>
    <div className="field">
      <LockKeyhole />
      <input id={id} autoComplete="new-password" required placeholder="••••••••"
        type={visible ? "text" : "password"} value={value} onChange={e=>update(e.target.value)} />
      <button type="button" aria-label={(visible?"Hide ":"Show ")+label} onClick={()=>reveal(!visible)}>
        {visible ? <Eye/> : <EyeOff/>}
      </button>
    </div>
  </>;
}

function NewPasswordForm({back}:{back:()=>void}) {
  const [password,setPassword] = useState("");
  const [confirmation,confirm] = useState("");
  const [submitted,submit] = useState(false);
  const rules = [
    {label:"Minimum 8 characters", ok:password.length>=8},
    {label:"At least one uppercase letter", ok:/[A-Z]/.test(password)},
    {label:"At least one number", ok:/[0-9]/.test(password)},
    {label:"At least one special character", ok:/[^a-zA-Z0-9\s]/.test(password)}
  ];
  const error = !rules.every(rule=>rule.ok) ? "Meet all four password requirements." :
    password!==confirmation ? "Passwords do not match." : "";
  return <form className="newPassword" onChange={()=>submit(false)}
    onSubmit={e=>{e.preventDefault();submit(true)}}>
    <h1>Reset Your Password</h1>
    <p>Create a secure new password for your partner account. Ensure it meets the security guidelines below.</p>
    <NewPasswordField label="New Password" id="new-password" value={password} update={setPassword}/>
    <NewPasswordField label="Confirm New Password" id="confirm-password" value={confirmation} update={confirm}/>
    <div className="passwordRules">
      <b>Password must contain:</b>
      <ul>{rules.map(rule=><li key={rule.label} data-met={rule.ok}>
        <Check aria-hidden="true"/><span className="sr-only">{rule.ok?"Met":"Required"} — </span>{rule.label}
      </li>)}</ul>
    </div>
    {submitted && (error ? <div className="field-error" role="alert">{error}</div> :
      <p role="status">This demo cannot change your password or sign you in.</p>)}
    <Button type="submit">Update Password &amp; Sign In <ArrowRight/></Button>
    <Button type="button" variant="link" className="w-full mt-2" onClick={back}><ArrowLeft/> Back to Sign In</Button>
  </form>;
}

function App() {
  const title = "Genuine Parts & Engine Catalog";
  const portal = "Authorized Dealer & Partner Portal";

  const { show, toggle } = useVisibility();
  const [id, setId] = useState(localStorage.dealer || "");
  const [remember, save] = useState(!!localStorage.dealer);
  const [password, setPassword] = useState("");

  const [submitted, setSubmitted] = useState(false);
  const username = id.trim();
  const dealerError = !username
    ? "Enter your username."
    : username.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)
      ? "Enter a valid email address."
      : "";
  const passwordError = password.trim() ? "" : "Enter your password.";
  const [screen, setScreen] = useState<"login"|"forgot"|"reset">("login");

  const login = useMutation({
    mutationFn: async () => {
      if (!(await ready)) throw Error();
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id.trim(), password }),
      });
      if (!res.ok) throw Error(String(res.status));
    },
    onSuccess: () => {
      if (remember) localStorage.dealer = id.trim();
      else localStorage.removeItem("dealer");
      setSubmitted(false);
      setPassword("");
      toggle(false);
    },
  });
  if (login.isSuccess) return <Portal logout={() => login.reset()} />;
  return (
    <>
      <aside>
        <header className="small">
          <img src="/wordmark.png" alt="Greaves • Empowering Lives" />
        </header>
        <picture>
          <source media="(max-width: 900px)" srcSet="/compact.png" />
          <img
            className="art"
            src="/hero.png"
            alt="Greaves Power generator, engine and spare parts"
          />
        </picture>
        <section>
          <h2>{title}</h2>
          <p>
            {portal}
            {" • Access 45,000+ OEM components"}
            <br />service manuals
          </p>
        </section>
      </aside>
      <main>
        <article>
          {screen === "reset" ? (
            <NewPasswordForm back={() => setScreen("login")} />
          ) : screen === "forgot" ? (
            <ResetForm initial={username} back={() => setScreen("login")} />
          ) : (
            <form
              noValidate
              onChange={() => {
                if (login.isError) login.reset();
              }}
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
                if (dealerError || passwordError) {
                  e.currentTarget
                    .querySelector<HTMLInputElement>(
                      dealerError ? "#dealer" : "#password",
                    )
                    ?.focus();
                  return;
                }
                login.mutate();
              }}
            >
              <h1>Spare Parts Catalogues</h1>
              <h2 className="signInHeading">Sign In</h2>
              <p>
                <span className="required-note">
                  (Note: * mark fields are required)
                </span>
              </p>
              <label htmlFor="dealer">
                {"Username"}{" "}
                <span aria-hidden="true" className="required-mark">
                  *
                </span>
              </label>
              <div className="field">
                <User />
                <input
                  id="dealer"
                  aria-invalid={submitted && !!dealerError}
                  aria-describedby={
                    submitted && dealerError ? "dealer-error" : undefined
                  }
                  autoComplete="username"
                  required
                  placeholder="Enter Username"
                  disabled={login.isPending}
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                />
              </div>
              {submitted && dealerError && (
                <div id="dealer-error" className="field-error" role="alert">
                  {dealerError}
                </div>
              )}
              <label htmlFor="password">
                {"Password"}{" "}
                <span aria-hidden="true" className="required-mark">
                  *
                </span>
              </label>
              <div className="field">
                <LockKeyhole />
                <input
                  id="password"
                  aria-invalid={submitted && !!passwordError}
                  aria-describedby={
                    submitted && passwordError ? "password-error" : undefined
                  }
                  autoComplete="current-password"
                  required
                  placeholder="Enter password"
                  type={show ? "text" : "password"}
                  disabled={login.isPending}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => toggle(!show)}
                >
                  {show ? <Eye /> : <EyeOff />}
                </button>
              </div>
              {submitted && passwordError && (
                <div id="password-error" className="field-error" role="alert">
                  {passwordError}
                </div>
              )}
              <div className="options">
                <label>
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => {
                      save(e.target.checked);
                      if (!e.target.checked) localStorage.removeItem("dealer");
                    }}
                  />
                  {"Remember me"}
                </label>
                <Button
                  type="button"
                  variant="link"
                  disabled={login.isPending}
                  onClick={() => {
                    toggle(false);
                    setScreen("forgot");
                  }}
                >
                  Forgot Password?
                </Button>
              </div>
              {login.isError && (
                <div className="text-red-700 mb-2" role="alert">
                  {login.error.message === "401"
                    ? "Incorrect ID or password."
                    : "Demo unavailable. Please reload."}
                </div>
              )}
              <Button disabled={login.isPending}>
                {login.isPending ? "…" : "Sign In"} <ArrowRight />
              </Button>
              <Button type="button" variant="link" className="w-full mt-2" disabled={login.isPending}
                onClick={() => {toggle(false);setPassword("");setSubmitted(false);login.reset();setScreen("reset")}}>
                Reset Password
              </Button>
            </form>
          )}
        </article>
        <footer>
          <div className="credit">
            {"Powered by"}{" "}
            <img
              src="/gold-squirrel.png"
              alt="Gold Squirrel"
              width="288"
              height="100"
            />
          </div>
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={new QueryClient()}>
    <App />
  </QueryClientProvider>,
);
