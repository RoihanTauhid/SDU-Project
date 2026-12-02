import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  getProfilUser,
  ubahProfilUser,
  ubahPasswordUser,
  uploadProfilUser,
} from "../services/userService";
import { getUploadUrl } from "../config/api";
import "./style/ProfilComponent.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCamera,
  faUser,
  faPhone,
  faLocationDot,
  faFloppyDisk,
  faCheck,
  faShieldHalved,
  faIdCard,
  faAt,
  faLock,
  faEye,
  faEyeSlash,
  faKey,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";

function ProfilComponent({ redirecTo = "/dashboard", isEmbedded = false }) {
  const user = JSON.parse(localStorage.getItem("user")) || {};

  const [nama, setNama] = useState("");
  const [noHp, setNoHp] = useState("");
  const [alamat, setAlamat] = useState("");
  const [nik, setNik] = useState("");
  const [username, setUsername] = useState("");
  const [fotoProfil, setFotoProfil] = useState("");
  const [fotoFile, setFotoFile] = useState(null);
  const [previewFoto, setPreviewFoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // State Ubah Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");

  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      if (!user.id) return;
      try {
        const data = await getProfilUser(user.id);
        if (data) {
          setNama(data.nama || "");
          setNoHp(data.no_hp || "");
          setAlamat(data.alamat || "");
          setNik(data.nik || "");
          setUsername(data.username || "");
          setFotoProfil(data.foto_profil || "");
        }
      } catch (err) {
        console.error("Error loading profile:", err);
      }
    };

    loadData();
  }, [user.id]);

  const handleFotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFotoFile(file);
      setPreviewFoto(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let namaFileFoto = fotoProfil;

      if (fotoFile) {
        const formData = new FormData();
        formData.append("foto", fotoFile);

        const uploadData = await uploadProfilUser(formData);
        namaFileFoto = uploadData.filename;
      }

      const data = await ubahProfilUser(user.id, {
        nama,
        no_hp: noHp,
        alamat,
        foto_profil: namaFileFoto,
      });

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...user,
          nama,
          no_hp: noHp,
          alamat,
          foto_profil: namaFileFoto,
        }),
      );

      setSavedSuccess(true);
      setTimeout(() => {
        setSavedSuccess(false);
        navigate(redirecTo);
      }, 1200);
    } catch (error) {
      console.error(error);
      alert("Gagal menyimpan profil.");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError("Seluruh kolom password wajib diisi.");
      return;
    }

    if (newPassword.trim().length < 6) {
      setPwError("Password baru minimal 6 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwError("Konfirmasi password baru tidak cocok.");
      return;
    }

    if (newPassword === currentPassword) {
      setPwError("Password baru harus berbeda dari password saat ini.");
      return;
    }

    try {
      setPwLoading(true);
      const res = await ubahPasswordUser(user.id, {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setPwSuccess(res.message || "Password berhasil diperbarui.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrentPw(false);
      setShowNewPw(false);
      setShowConfirmPw(false);
    } catch (err) {
      setPwError(err.message || "Gagal memperbarui password.");
    } finally {
      setPwLoading(false);
    }
  };

  const fotoTampil = previewFoto
    ? previewFoto
    : fotoProfil
      ? getUploadUrl("profil", fotoProfil)
      : null;

  const content = (
    <div className="sdu-profile-stack">
    <div className="sdu-profile-card-container">
      {/* Cover Header */}
      <div className="sdu-profile-card-cover">
        <span className="sdu-profile-badge">
          <FontAwesomeIcon icon={faShieldHalved} />
          {user.role === "admin" ? "Akun Pengelola Depo" : "Warga Terverifikasi SDU"}
        </span>
      </div>

      {/* Floating Avatar & User Name */}
      <div className="sdu-profile-avatar-row">
        <div className="sdu-profile-avatar-wrap">
          {fotoTampil ? (
            <img src={fotoTampil} alt="Foto Profil" className="sdu-profile-avatar-img" />
          ) : (
            <div className="sdu-avatar-placeholder">
              <FontAwesomeIcon icon={faUser} />
            </div>
          )}

          <button
            type="button"
            className="sdu-btn-avatar-camera"
            title="Ubah Foto Profil"
            onClick={() => fileInputRef.current.click()}
          >
            <FontAwesomeIcon icon={faCamera} />
          </button>

          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            style={{ display: "none" }}
            onChange={handleFotoChange}
          />
        </div>

        <div className="sdu-profile-display-meta">
          <h2 className="sdu-profile-name-title">{nama || "Nama Pengguna"}</h2>
          <span className="sdu-profile-role-sub">
            {user.role === "admin" ? "Administrator Operasional Depo" : "Mitra Penjemputan Rumah Tangga"}
          </span>
        </div>
      </div>

      {/* Form Fields */}
      <form className="sdu-profile-edit-form" onSubmit={handleSave}>
        {(username || nik) && (
          <div className="sdu-profile-formal-grid">
            {username && (
              <div className="sdu-profile-field-group">
                <label className="sdu-profile-label">
                  <FontAwesomeIcon icon={faAt} /> Username
                </label>
                <input
                  type="text"
                  className="sdu-profile-input readonly"
                  value={username}
                  disabled
                />
              </div>
            )}
            {nik && (
              <div className="sdu-profile-field-group">
                <label className="sdu-profile-label">
                  <FontAwesomeIcon icon={faIdCard} /> NIK Terdaftar
                </label>
                <input
                  type="text"
                  className="sdu-profile-input readonly"
                  value={nik}
                  disabled
                />
              </div>
            )}
          </div>
        )}

        <div className="sdu-profile-field-group">
          <label className="sdu-profile-label">
            <FontAwesomeIcon icon={faUser} /> Nama Lengkap
          </label>
          <input
            type="text"
            className="sdu-profile-input"
            placeholder="Masukkan nama lengkap Anda"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
          />
        </div>

        <div className="sdu-profile-field-group">
          <label className="sdu-profile-label">
            <FontAwesomeIcon icon={faPhone} /> Nomor WhatsApp Aktif
          </label>
          <input
            type="tel"
            className="sdu-profile-input"
            placeholder="Contoh: 081234567890"
            value={noHp}
            onChange={(e) => setNoHp(e.target.value)}
            required
          />
          <span className="sdu-field-hint">
            Digunakan oleh kurir untuk konfirmasi jadwal & pengiriman bukti penimbangan.
          </span>
        </div>

        <div className="sdu-profile-field-group">
          <label className="sdu-profile-label">
            <FontAwesomeIcon icon={faLocationDot} /> Alamat Lengkap & Patokan
          </label>
          <textarea
            rows="3"
            className="sdu-profile-textarea"
            placeholder="Jl. Mawar No. 12, RT 03 / RW 05, Kel. Sukamaju (Pagar hitam samping pos)"
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            required
          />
        </div>

        {savedSuccess && (
          <div className="sdu-profile-alert-success">
            <FontAwesomeIcon icon={faCheck} />
            <span>Perubahan profil berhasil disimpan!</span>
          </div>
        )}

        <button
          type="submit"
          className="sdu-btn-save-profile"
          disabled={loading}
        >
          <FontAwesomeIcon icon={faFloppyDisk} />
          <span>{loading ? "Menyimpan Data..." : "Simpan Perubahan Profil"}</span>
        </button>
      </form>
    </div>

    {/* Card Keamanan & Ubah Password */}
    <div className="sdu-profile-card-container sdu-security-card">
      <div className="sdu-security-header">
        <div className="sdu-security-icon-box">
          <FontAwesomeIcon icon={faKey} />
        </div>
        <div>
          <h3 className="sdu-security-title">Keamanan Akun & Ubah Password</h3>
          <p className="sdu-security-sub">
            Gunakan kombinasi minimal 6 karakter agar akun Anda tetap aman.
          </p>
        </div>
      </div>

      <form className="sdu-profile-edit-form" onSubmit={handleChangePassword}>
        <div className="sdu-profile-field-group">
          <label className="sdu-profile-label">
            <FontAwesomeIcon icon={faLock} /> Password Saat Ini
          </label>
          <div className="sdu-password-input-wrap">
            <input
              type={showCurrentPw ? "text" : "password"}
              className="sdu-profile-input has-toggle"
              placeholder="Masukkan password Anda saat ini"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="sdu-pw-toggle-btn"
              onClick={() => setShowCurrentPw((prev) => !prev)}
              aria-label="Tampilkan password saat ini"
            >
              <FontAwesomeIcon icon={showCurrentPw ? faEyeSlash : faEye} />
            </button>
          </div>
        </div>

        <div className="sdu-profile-formal-grid">
          <div className="sdu-profile-field-group">
            <label className="sdu-profile-label">
              <FontAwesomeIcon icon={faLock} /> Password Baru
            </label>
            <div className="sdu-password-input-wrap">
              <input
                type={showNewPw ? "text" : "password"}
                className="sdu-profile-input has-toggle"
                placeholder="Minimal 6 karakter"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="sdu-pw-toggle-btn"
                onClick={() => setShowNewPw((prev) => !prev)}
                aria-label="Tampilkan password baru"
              >
                <FontAwesomeIcon icon={showNewPw ? faEyeSlash : faEye} />
              </button>
            </div>
          </div>

          <div className="sdu-profile-field-group">
            <label className="sdu-profile-label">
              <FontAwesomeIcon icon={faLock} /> Konfirmasi Password Baru
            </label>
            <div className="sdu-password-input-wrap">
              <input
                type={showConfirmPw ? "text" : "password"}
                className="sdu-profile-input has-toggle"
                placeholder="Ulangi password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="sdu-pw-toggle-btn"
                onClick={() => setShowConfirmPw((prev) => !prev)}
                aria-label="Tampilkan konfirmasi password baru"
              >
                <FontAwesomeIcon icon={showConfirmPw ? faEyeSlash : faEye} />
              </button>
            </div>
          </div>
        </div>

        {pwError && (
          <div className="sdu-profile-alert-error">
            <FontAwesomeIcon icon={faTriangleExclamation} />
            <span>{pwError}</span>
          </div>
        )}

        {pwSuccess && (
          <div className="sdu-profile-alert-success">
            <FontAwesomeIcon icon={faCheck} />
            <span>{pwSuccess}</span>
          </div>
        )}

        <button
          type="submit"
          className="sdu-btn-save-password"
          disabled={pwLoading}
        >
          <FontAwesomeIcon icon={faShieldHalved} />
          <span>{pwLoading ? "Memperbarui Password..." : "Perbarui Password"}</span>
        </button>
      </form>
    </div>
    </div>
  );

  if (isEmbedded) {
    return content;
  }

  return <div className="sdu-profile-page-wrapper">{content}</div>;
}

export default ProfilComponent;
