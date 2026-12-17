<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kode Verifikasi BENTANG Lampung</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #F5F7FA; color: #1e293b; }
    .wrapper { max-width: 560px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #0B3E91 0%, #061B3F 100%); padding: 32px 40px; }
    .header h1 { margin: 0; color: #ffffff; font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
    .header p { margin: 4px 0 0; color: rgba(255,255,255,0.65); font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; }
    .body { padding: 40px; }
    .body p { margin: 0 0 16px; font-size: 15px; line-height: 1.65; color: #475569; }
    .otp-box { background: #F1F5F9; border-radius: 12px; padding: 24px; text-align: center; margin: 28px 0; border: 2px dashed #CBD5E1; }
    .otp-code { font-size: 42px; font-weight: 800; letter-spacing: 0.18em; color: #0B3E91; font-family: 'Courier New', monospace; }
    .otp-label { font-size: 12px; color: #94A3B8; margin-top: 8px; text-transform: uppercase; letter-spacing: 0.1em; }
    .expiry-badge { display: inline-block; background: #FEF3C7; color: #92400E; border-radius: 6px; padding: 4px 10px; font-size: 12px; font-weight: 600; margin-bottom: 8px; }
    .meta { background: #F8FAFC; border-radius: 8px; padding: 16px; margin-top: 24px; font-size: 12px; color: #94A3B8; line-height: 1.6; }
    .meta strong { color: #64748B; }
    .warning { background: #FFF7ED; border-left: 4px solid #F97316; border-radius: 0 8px 8px 0; padding: 12px 16px; margin-top: 20px; font-size: 13px; color: #9A3412; }
    .footer { padding: 20px 40px 28px; border-top: 1px solid #F1F5F9; font-size: 11px; color: #CBD5E1; text-align: center; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>BENTANG Lampung</h1>
      <p>WebGIS &amp; Spatial Intelligence</p>
    </div>

    <div class="body">
      <p>Halo <strong>{{ $userName }}</strong>,</p>
      <p>Kami menerima permintaan kode verifikasi untuk akun BENTANG Lampung Anda.</p>

      <div class="otp-box">
        <div class="otp-code">{{ $otp }}</div>
        <div class="otp-label">Kode Verifikasi</div>
      </div>

      <div style="text-align: center; margin-bottom: 16px;">
        <span class="expiry-badge">⏱ Berlaku selama 5 menit</span>
      </div>

      <p>Masukkan kode di atas pada halaman verifikasi BENTANG Lampung.</p>

      <div class="meta">
        <strong>Informasi permintaan:</strong><br />
        Waktu: {{ $requestedAt }}<br />
        Alamat IP: {{ $ipAddress }}<br />
      </div>

      <div class="warning">
        ⚠️ Jika Anda tidak melakukan permintaan ini, abaikan email ini dan segera periksa keamanan akun Anda.<br />
        <strong>Jangan pernah membagikan kode ini kepada siapa pun</strong>, termasuk tim BENTANG Lampung.
      </div>
    </div>

    <div class="footer">
      Dikirim oleh sistem BENTANG Lampung — Diskominfotik Provinsi Lampung<br />
      © {{ date('Y') }} All rights reserved. Jangan balas email ini.
    </div>
  </div>
</body>
</html>
