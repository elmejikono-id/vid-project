import { signIn, signUp } from "../auth/actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const errorMessages: Record<string, string> = {
    configuration: "Konfigurasi Supabase belum lengkap. Periksa Environment Variables di Vercel.",
    missing: "Email dan password wajib diisi.",
    invalid: "Email atau password salah.",
    signup: "Pendaftaran gagal. Pastikan email valid dan password minimal 6 karakter.",
    callback: "Verifikasi email gagal atau tautan sudah kedaluwarsa.",
  };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "#f6f7fb", fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "100%", maxWidth: 420, background: "#fff", border: "1px solid #eaecf2", borderRadius: 18, padding: 30, boxShadow: "0 16px 50px #25213f0d" }}>
        <div style={{ width: 44, height: 44, borderRadius: 13, background: "#25213f", color: "#fff", display: "grid", placeItems: "center", fontSize: 20, marginBottom: 18 }}>▶</div>
        <h1 style={{ margin: 0, fontSize: 25, color: "#202437" }}>Welcome to vid.project</h1>
        <p style={{ color: "#8990a1", fontSize: 13, lineHeight: 1.6, marginBottom: 22 }}>Login atau buat akun untuk mengelola video dan akun sosialmu.</p>
        {params.error && <p role="alert" style={{ background: "#fff0f0", color: "#b42318", padding: 11, borderRadius: 8, fontSize: 12 }}>{errorMessages[params.error] || "Terjadi kesalahan."}</p>}
        {params.message === "check-email" && <p style={{ background: "#eefaf3", color: "#18794e", padding: 11, borderRadius: 8, fontSize: 12 }}>Pendaftaran berhasil. Cek email untuk konfirmasi sebelum login.</p>}
        <form action={signIn} style={{ display: "grid", gap: 11 }}>
          <label style={{ fontSize: 12, color: "#555d70" }}>Email<input name="email" type="email" required autoComplete="email" placeholder="nama@email.com" style={inputStyle} /></label>
          <label style={{ fontSize: 12, color: "#555d70" }}>Password<input name="password" type="password" required autoComplete="current-password" placeholder="Minimal 6 karakter" style={inputStyle} /></label>
          <button type="submit" style={buttonStyle}>Login</button>
        </form>
        <div style={{ borderTop: "1px solid #eaecf2", margin: "22px 0 16px" }} />
        <form action={signUp} style={{ display: "grid", gap: 10 }}>
          <p style={{ margin: 0, fontSize: 12, color: "#8990a1" }}>Belum punya akun? Daftar menggunakan email dan password di atas.</p>
          <button type="submit" style={{ ...buttonStyle, background: "#f0edff", color: "#6d5ce7" }}>Buat akun baru</button>
        </form>
      </section>
    </main>
  );
}

const inputStyle = { display: "block", width: "100%", marginTop: 7, padding: "12px 13px", border: "1px solid #e2e5ed", borderRadius: 9, fontSize: 13, outlineColor: "#6d5ce7", boxSizing: "border-box" as const };
const buttonStyle = { border: 0, borderRadius: 9, padding: 13, background: "#6d5ce7", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" };
