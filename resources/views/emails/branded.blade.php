<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subject ?? ($brandName ?? 'ApproveIt') }}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f3f5f4;padding:28px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 2px 8px rgba(0,89,57,0.06);">
                    <!-- Top Brand Accent -->
                    <tr>
                        <td style="height:5px;background:linear-gradient(90deg,#005939 0%,#005939 65%,#826f4f 100%);background-color:#005939;font-size:0;line-height:0;">&nbsp;</td>
                    </tr>

                    <!-- Header -->
                    <tr>
                        <td style="padding:22px 28px;background-color:#ffffff;border-bottom:1px solid #eef2f0;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td valign="middle" style="width:52px;padding-right:14px;">
                                        <div style="width:46px;height:46px;border-radius:10px;background-color:#f8faf9;border:1px solid #e2e8f0;text-align:center;line-height:46px;">
                                            <img src="{{ $logoUrl }}" alt="{{ $brandName }}" width="34" height="34" style="display:inline-block;vertical-align:middle;border:0;outline:none;text-decoration:none;">
                                        </div>
                                    </td>
                                    <td valign="middle">
                                        <div style="font-size:18px;font-weight:700;color:#005939;line-height:1.25;letter-spacing:-0.01em;">
                                            {{ $brandName }}
                                        </div>
                                        <div style="font-size:12px;color:#826f4f;font-weight:600;margin-top:2px;">
                                            {{ $brandSubtitle ?? 'Yayasan Pendidikan Islam Tunas Harapan Ilahi' }}
                                        </div>
                                    </td>
                                    @if(!empty($badgeText))
                                        <td valign="middle" align="right">
                                            <span style="display:inline-block;padding:5px 11px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.02em;background-color:{{ $badgeBg ?? '#ecfdf5' }};color:{{ $badgeColor ?? '#065f46' }};border:1px solid {{ $badgeBorder ?? '#a7f3d0' }};">
                                                {{ $badgeText }}
                                            </span>
                                        </td>
                                    @endif
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding:28px 28px 24px 28px;font-size:14px;line-height:1.65;color:#334155;">
                            <p style="margin:0 0 12px 0;font-size:15px;font-weight:700;color:#005939;">
                                Assalamu'alaikum warahmatullahi wabarakatuh,
                            </p>

                            @if(!empty($recipientName))
                                <p style="margin:0 0 14px 0;font-size:14px;color:#1e293b;">
                                    Yth. <strong>{{ $recipientName }}</strong>,
                                </p>
                            @endif

                            @foreach(($introLines ?? []) as $line)
                                <p style="margin:0 0 12px 0;">{!! $line !!}</p>
                            @endforeach

                            @if(!empty($highlightCode))
                                <div style="margin:18px 0;padding:16px;background-color:#f8faf9;border:1px dashed #005939;border-radius:8px;text-align:center;">
                                    <div style="font-size:28px;font-weight:700;letter-spacing:6px;color:#005939;font-family:monospace;">
                                        {{ $highlightCode }}
                                    </div>
                                </div>
                            @endif

                            @if(!empty($details))
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background-color:#f8faf9;border:1px solid #e2e8f0;border-left:3px solid #005939;border-radius:8px;">
                                    <tr>
                                        <td style="padding:14px 16px;">
                                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                                @foreach($details as $label => $val)
                                                    <tr>
                                                        <td valign="top" style="padding:4px 12px 4px 0;width:36%;font-size:12px;font-weight:600;color:#64748b;">
                                                            {{ $label }}
                                                        </td>
                                                        <td valign="top" style="padding:4px 0;font-size:13px;font-weight:600;color:#0f172a;">
                                                            {{ $val }}
                                                        </td>
                                                    </tr>
                                                @endforeach
                                            </table>
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            @foreach(($outroLines ?? []) as $line)
                                <p style="margin:0 0 12px 0;">{!! $line !!}</p>
                            @endforeach

                            @if(!empty($actionUrl) && !empty($actionText))
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 20px 0;">
                                    <tr>
                                        <td align="center">
                                            <a href="{{ $actionUrl }}" target="_blank" style="display:inline-block;padding:12px 26px;background-color:#005939;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;border-radius:8px;box-shadow:0 2px 4px rgba(0,89,57,0.18);">
                                                {{ $actionText }}
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            <p style="margin:18px 0 0 0;font-size:14px;color:#334155;">
                                Wassalamu'alaikum warahmatullahi wabarakatuh.
                            </p>
                            <p style="margin:6px 0 0 0;font-size:13px;font-weight:600;color:#005939;">
                                {{ $brandName }}
                            </p>

                            @if(!empty($actionUrl))
                                <div style="margin-top:22px;padding-top:14px;border-top:1px solid #eef2f0;font-size:11px;line-height:1.5;color:#64748b;word-break:break-all;">
                                    Jika tombol di atas tidak berfungsi, salin dan buka tautan berikut di browser Anda:<br>
                                    <a href="{{ $actionUrl }}" style="color:#005939;text-decoration:underline;">{{ $actionUrl }}</a>
                                </div>
                            @endif
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding:18px 28px;background-color:#f8faf9;border-top:1px solid #eef2f0;text-align:center;">
                            <div style="font-size:12px;font-weight:600;color:#475569;">
                                {{ $footerText }}
                            </div>
                            <div style="font-size:11px;color:#94a3b8;margin-top:4px;">
                                Email ini dikirim secara otomatis oleh sistem. Mohon tidak membalas ke alamat noreply jika tidak diperlukan.<br>
                                &copy; {{ date('Y') }} {{ $brandName }}. All rights reserved.
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
