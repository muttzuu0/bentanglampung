<!doctype html>
<html lang="id">
<body style="font-family:Arial,sans-serif;color:#1e293b;line-height:1.6">
<h2 style="color:#003399">Balasan Admin BENTANG Lampung</h2>
<p>Halo {{ $contact->name }},</p>
<p>Terima kasih telah menghubungi BENTANG Lampung.</p>
<div style="padding:16px;background:#f1f5f9;border-left:4px solid #f59e0b;margin:16px 0">
<strong>Balasan admin:</strong><br>
{!! nl2br(e($contact->reply)) !!}
</div>
<p>Pesan awal Anda: {{ $contact->message }}</p>
<p>Salam,<br>Admin BENTANG Lampung</p>
</body>
</html>
