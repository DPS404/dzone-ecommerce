import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth";
import { login } from "./actions";
import "../admin.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Admin login", robots: { index: false, follow: false } };
export default async function LoginPage({ searchParams }: {searchParams: Promise<{error?: string}>}) {
  if (await currentAdmin()) redirect("/admin");
  const {error} = await searchParams;
  return <main className="dz-admin dz-login"><section className="dz-panel">
    <p className="dz-kicker">DZONE / ADMIN</p><h1>Welcome back</h1><p>Sign in to manage your store.</p>
    {error && <p role="alert" className="dz-error">{error === "limited" ? "Too many attempts. Try again in 15 minutes." : "Invalid email or password."}</p>}
    <form action={login} className="dz-form"><label>Email<input name="email" type="email" autoComplete="username" required maxLength={255}/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={256}/></label>
    <button type="submit">Sign in</button></form><a href="/">← Return to store</a>
  </section></main>;
}
