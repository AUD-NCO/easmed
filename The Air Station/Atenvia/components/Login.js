"use client";

// Login. One page, a few steps, so a doctor never leaves it:
//   login   → email and password together (works with password managers)
//   mobile  → "Log in with a code instead": mobile number, then
//   otp     → 6-digit code, logs in as soon as the last digit is typed
//   forgot → sent → reset → straight into the app
// Prototype: any well-formed email or number works; unknown ones sign in as the first demo user.

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Form,
  InlineNotification,
  Link,
  PasswordInput,
  Select,
  SelectItem,
  Stack,
  TextInput,
} from "@carbon/react";
import { ArrowRight, ArrowLeft } from "@carbon/icons-react";
import users from "@/data/users.json";
import { signIn } from "@/lib/session";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const digits = (s) => s.replace(/\D/g, "");

// Returns "+<digits>" or null. 8 digits on their own are a local Singapore number.
function parsePhone(raw) {
  if (!/^\+?[\d\s\-()]+$/.test(raw.trim())) return null;
  let d = digits(raw);
  if (d.length === 8) d = "65" + d;
  return d.length >= 10 && d.length <= 15 ? "+" + d : null;
}

function maskPhone(phone) {
  const d = digits(phone);
  return `+${d.slice(0, d.length - 8)} •••• ${d.slice(-4)}`;
}

const RESEND_SECONDS = 30;
const TEAM_OFF = ["internal"]; // personas that can't log in to V2 yet

// simple: V1's login. Log in works with empty fields, no mobile code option, no demo account picker.
export default function Login({ home = "/v2/dashboard", simple = false }) {
  const router = useRouter();
  const [step, setStep] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mobile, setMobile] = useState("");
  const [phone, setPhone] = useState(""); // parsed mobile number
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [resendIn, setResendIn] = useState(0);
  const [codeResent, setCodeResent] = useState(false);
  const focusRef = useRef(null);

  // Move focus to the first field of each step.
  useEffect(() => {
    setErrors({});
    const t = setTimeout(() => focusRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [step]);

  // Countdown for "Resend code".
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  function go(next) {
    if (next === "otp") {
      setCode("");
      setCodeResent(false);
      setResendIn(RESEND_SECONDS);
    }
    setStep(next);
  }

  function finish(by) {
    // The Air Station team login is switched off in V2 for now (22 Dec): it stays in the list,
    // disabled, and its email or number logs in as the first demo doctor instead.
    const allowed = simple ? users : users.filter((x) => !TEAM_OFF.includes(x.persona));
    const u =
      (by === "phone"
        ? allowed.find((x) => x.phone && digits(x.phone) === digits(phone))
        : allowed.find((x) => x.email === email.trim().toLowerCase())) || users[0];
    signIn(u.id);
    router.push(home);
  }

  const clear = (key) => setErrors((e) => ({ ...e, [key]: undefined }));

  function submitLogin(e) {
    e.preventDefault();
    if (simple) return finish("email");
    const next = {};
    if (!EMAIL.test(email.trim())) next.email = "Enter your work email, like name@clinic.sg.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length === 0) finish("email");
  }

  function submitMobile(e) {
    e.preventDefault();
    const p = parsePhone(mobile);
    if (!p) return setErrors({ mobile: "Enter a mobile number with country code, like +65 9123 4567." });
    setPhone(p);
    go("otp");
  }

  function submitCode(e) {
    e?.preventDefault();
    if (code.length !== 6) return setErrors({ code: "Enter the 6-digit code." });
    finish("phone");
  }

  function onCodeChange(v) {
    const d = digits(v).slice(0, 6);
    setCode(d);
    clear("code");
    if (d.length === 6) setTimeout(() => finish("phone"), 150); // no extra click
  }

  function submitForgot(e) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) return setErrors({ email: "Enter the email you use for Atenvia." });
    go("sent");
  }

  function submitReset(e) {
    e.preventDefault();
    if (newPassword.length < 8) return setErrors({ reset: "Use at least 8 characters." });
    if (newPassword !== confirmPassword) return setErrors({ reset: "The two passwords don't match." });
    finish("email");
  }

  function pickDemo(id) {
    const u = users.find((x) => x.id === id);
    if (!u || TEAM_OFF.includes(u.persona)) return;
    setEmail(u.email);
    setPassword("demo-password");
    setStep("login");
  }

  const back = (to, label = "Back to log in") => (
    <p>
      <Link href="#" size="lg" renderIcon={ArrowLeft} onClick={(e) => { e.preventDefault(); go(to); }}>{label}</Link>
    </p>
  );

  return (
    <main className="at-login">
      <section className="at-login-left">
        <img className="at-login-logo" src="/atenvia-logo.svg" alt="Atenvia" width={137} height={32} />

        <div className="at-login-form-wrap">
          {step === "login" && (
            <Form className="at-login-form" onSubmit={submitLogin} noValidate>
              <Stack gap={6}>
                <h1 className="at-page-title">Log in to Atenvia</h1>
                <TextInput
                  id="email"
                  ref={focusRef}
                  type="email"
                  labelText="Work email"
                  placeholder="name@clinic.sg"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clear("email"); }}
                  invalid={!!errors.email}
                  invalidText={errors.email}
                  size="lg"
                />
                <div className="at-stack-03">
                  <PasswordInput
                    id="password"
                    labelText="Password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); clear("password"); }}
                    invalid={!!errors.password}
                    invalidText={errors.password}
                    size="lg"
                  />
                  <div>
                    <Link href="#" onClick={(e) => { e.preventDefault(); go("forgot"); }}>Forgot password?</Link>
                  </div>
                </div>
                <Button type="submit" renderIcon={ArrowRight}>Log in</Button>
                {!simple && (
                  <p>
                    <Link href="#" size="lg" onClick={(e) => { e.preventDefault(); go("mobile"); }}>
                      Log in with a code sent to your mobile instead
                    </Link>
                  </p>
                )}
              </Stack>
            </Form>
          )}

          {step === "mobile" && (
            <Form className="at-login-form" onSubmit={submitMobile} noValidate>
              <Stack gap={6}>
                <div>
                  <h1 className="at-page-title">Log in with a code</h1>
                  <p className="at-body">We&apos;ll text a 6-digit code to the mobile number on your account.</p>
                </div>
                <TextInput
                  id="mobile"
                  ref={focusRef}
                  type="tel"
                  labelText="Mobile number"
                  placeholder="+65 9123 4567"
                  autoComplete="tel"
                  value={mobile}
                  onChange={(e) => { setMobile(e.target.value); clear("mobile"); }}
                  invalid={!!errors.mobile}
                  invalidText={errors.mobile}
                  size="lg"
                />
                <Button type="submit" renderIcon={ArrowRight}>Send code</Button>
                {back("login", "Log in with email and password")}
              </Stack>
            </Form>
          )}

          {step === "otp" && (
            <Form className="at-login-form" onSubmit={submitCode} noValidate>
              <Stack gap={6}>
                <div>
                  <h1 className="at-page-title">Enter the code we texted you</h1>
                  <p className="at-cluster at-body">
                    <span>Sent to {maskPhone(phone)}. It expires in 5 minutes.</span>
                    <Link href="#" onClick={(e) => { e.preventDefault(); go("mobile"); }}>Change number</Link>
                  </p>
                </div>
                <div className="at-stack-03">
                  <TextInput
                    id="code"
                    ref={focusRef}
                    labelText="6-digit code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => onCodeChange(e.target.value)}
                    invalid={!!errors.code}
                    invalidText={errors.code}
                    size="lg"
                  />
                  <p>
                    {resendIn > 0 ? (
                      <span className="at-helper">{codeResent ? "Code sent again. " : ""}Resend code in 0:{String(resendIn).padStart(2, "0")}</span>
                    ) : (
                      <Link href="#" onClick={(e) => { e.preventDefault(); setCodeResent(true); setResendIn(RESEND_SECONDS); }}>
                        Resend code
                      </Link>
                    )}
                  </p>
                </div>
                <Button type="submit" renderIcon={ArrowRight}>Log in</Button>
                {back("login", "Log in with email and password")}
              </Stack>
            </Form>
          )}

          {step === "forgot" && (
            <Form className="at-login-form" onSubmit={submitForgot} noValidate>
              <Stack gap={6}>
                <div>
                  <h1 className="at-page-title">Reset your password</h1>
                  <p className="at-body">We&apos;ll email you a link to set a new one.</p>
                </div>
                <TextInput
                  id="forgot-email"
                  ref={focusRef}
                  type="email"
                  labelText="Work email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clear("email"); }}
                  invalid={!!errors.email}
                  invalidText={errors.email}
                  size="lg"
                />
                <Button type="submit" renderIcon={ArrowRight}>Send reset link</Button>
                {back("login")}
              </Stack>
            </Form>
          )}

          {step === "sent" && (
            <div className="at-login-form">
              <Stack gap={6}>
                <div>
                  <h1 className="at-page-title">Check your email</h1>
                  <p className="at-body">
                    We sent a reset link to <strong>{email.trim()}</strong>. It works for 30 minutes. If it isn&apos;t there, check your spam folder.
                  </p>
                </div>
                <Button kind="tertiary" ref={focusRef} onClick={() => go("reset")}>
                  Open the reset link (prototype only)
                </Button>
                {back("login")}
              </Stack>
            </div>
          )}

          {step === "reset" && (
            <Form className="at-login-form" onSubmit={submitReset} noValidate>
              <Stack gap={6}>
                <div>
                  <h1 className="at-page-title">Set a new password</h1>
                  <p className="at-body">For {email.trim()}</p>
                </div>
                <PasswordInput
                  id="new-password"
                  ref={focusRef}
                  labelText="New password"
                  helperText="At least 8 characters"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); clear("reset"); }}
                  size="lg"
                />
                <PasswordInput
                  id="confirm-password"
                  labelText="Type it again"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); clear("reset"); }}
                  size="lg"
                />
                {errors.reset && (
                  <InlineNotification kind="error" lowContrast hideCloseButton title={errors.reset} />
                )}
                <Button type="submit" renderIcon={ArrowRight}>Save and log in</Button>
              </Stack>
            </Form>
          )}
        </div>

        <div className="at-login-foot">
          <div className="at-cluster at-helper">
            <span>© 2026 The Air Station</span>
            <Link href="#" size="sm">Privacy</Link>
            <Link href="#" size="sm">Terms</Link>
          </div>
          {!simple && <div className="at-login-demo">
            <Select
              id="demo"
              size="sm"
              labelText="Prototype only: log in as"
              defaultValue=""
              onChange={(e) => pickDemo(e.target.value)}
            >
              <SelectItem value="" text="Choose a demo account" />
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id} text={`${u.role} · ${u.name}`} disabled={TEAM_OFF.includes(u.persona)} />
              ))}
            </Select>
          </div>}
        </div>
      </section>

      <aside className="at-login-right" aria-hidden="true" />
    </main>
  );
}
