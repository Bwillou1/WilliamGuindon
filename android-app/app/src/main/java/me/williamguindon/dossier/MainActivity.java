package me.williamguindon.dossier;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends AppCompatActivity {

    private static final String REMOTE_ORIGIN = "https://williamguindon.me";
    private static final String FALLBACK_ORIGIN = "https://raw.githubusercontent.com/Bwillou1/WilliamGuindon/main";
    private static final Set<String> ALLOWED_HTML = new HashSet<>(Arrays.asList(
            "/dossier-journalistes.html",
            "/en/dossier-journalistes.html",
            "/es/dossier-journalistes.html",
            "/viewer.html",
            "/en/viewer.html",
            "/es/viewer.html",
            "/lecteur.html",
            "/en/lecteur.html",
            "/es/lecteur.html",
            "/offline.html"
    ));

    private WebView webView;
    private ServerSocket serverSocket;
    private int localPort = 0;
    private File cacheRoot;
    private final ExecutorService executor = Executors.newCachedThreadPool();

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        cacheRoot = new File(getFilesDir(), "site-cache");
        if (!cacheRoot.exists()) cacheRoot.mkdirs();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);

        startLocalServer();

        final String baseUrl = "http://127.0.0.1:" + localPort;
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() != null ? uri.getScheme() : "";
                String path = uri.getPath() != null ? uri.getPath() : "/";
                if (("http".equals(scheme)) && "127.0.0.1".equals(uri.getHost()) && isAllowedRoute(path)) {
                    return false;
                }
                String external = ("127.0.0.1".equals(uri.getHost()))
                        ? REMOTE_ORIGIN + path + (uri.getEncodedQuery() != null ? "?" + uri.getEncodedQuery() : "")
                        : uri.toString();
                if (external.startsWith("https://") || external.startsWith("http://")) {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(external)));
                }
                return true;
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    finish();
                }
            }
        });

        webView.loadUrl(baseUrl + "/dossier-journalistes.html");
        executor.submit(this::syncNewDocuments);
    }

    private boolean isAllowedRoute(String path) {
        return ALLOWED_HTML.contains(path) || path.startsWith("/assets/docs/");
    }

    private void startLocalServer() {
        try {
            serverSocket = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
            localPort = serverSocket.getLocalPort();
            executor.submit(() -> {
                while (!serverSocket.isClosed()) {
                    try {
                        Socket client = serverSocket.accept();
                        executor.submit(() -> handleClient(client));
                    } catch (IOException ignored) {
                        break;
                    }
                }
            });
        } catch (IOException ignored) {}
    }

    private void handleClient(Socket client) {
        try (Socket s = client;
             BufferedReader reader = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
             OutputStream out = s.getOutputStream()) {
            String requestLine = reader.readLine();
            if (requestLine == null) return;
            String[] parts = requestLine.split(" ");
            String rawPath = parts.length > 1 ? parts[1] : "/";
            String cleanPath = URLDecoder.decode(rawPath.split("\\?")[0], "UTF-8").replaceAll("^/+", "");
            if (cleanPath.isEmpty()) cleanPath = "dossier-journalistes.html";
            if (cleanPath.contains("..")) {
                out.write("HTTP/1.1 403 Forbidden\r\n\r\n".getBytes(StandardCharsets.UTF_8));
                return;
            }

            byte[] body = readCachedOrAsset(cleanPath);
            if (body == null) {
                out.write("HTTP/1.1 404 Not Found\r\n\r\nNot Found".getBytes(StandardCharsets.UTF_8));
                return;
            }

            String mime = guessMime(cleanPath);
            String headers = "HTTP/1.1 200 OK\r\nContent-Type: " + mime + "\r\nContent-Length: " + body.length + "\r\nCache-Control: no-cache\r\n\r\n";
            out.write(headers.getBytes(StandardCharsets.UTF_8));
            out.write(body);
        } catch (Exception ignored) {}
    }

    private byte[] readCachedOrAsset(String rel) {
        if (rel == null || rel.isEmpty() || rel.contains("..") || rel.startsWith("/") || rel.startsWith("\\")) {
            return null;
        }
        try {
            File canonicalRoot = cacheRoot.getCanonicalFile();
            File cached = new File(canonicalRoot, rel).getCanonicalFile();
            if (cached.getPath().startsWith(canonicalRoot.getPath() + File.separator) && cached.exists() && cached.isFile()) {
                try (InputStream in = new FileInputStream(cached)) {
                    return readAllBytes(in);
                }
            }
        } catch (IOException ignored) {}
        try (InputStream in = getAssets().open("site/" + rel)) {
            return readAllBytes(in);
        } catch (IOException ignored) {
            return null;
        }
    }

    private static byte[] readAllBytes(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        byte[] tmp = new byte[8192];
        int n;
        while ((n = in.read(tmp)) != -1) buf.write(tmp, 0, n);
        return buf.toByteArray();
    }

    private static String guessMime(String p) {
        String lower = p.toLowerCase();
        if (lower.endsWith(".html")) return "text/html; charset=utf-8";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript; charset=utf-8";
        if (lower.endsWith(".css")) return "text/css; charset=utf-8";
        if (lower.endsWith(".json")) return "application/json; charset=utf-8";
        if (lower.endsWith(".txt")) return "text/plain; charset=utf-8";
        if (lower.endsWith(".pdf")) return "application/pdf";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".avif")) return "image/avif";
        if (lower.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }

    private void syncNewDocuments() {
        try {
            String[] core = {
                    "data/docs-sha256.txt",
                    "dossier-journalistes.html",
                    "en/dossier-journalistes.html",
                    "es/dossier-journalistes.html",
                    "api/v1/documents.json",
                    "status.json"
            };
            boolean changed = false;
            for (String rel : core) {
                byte[] data = fetchWithFallback(rel);
                if (data != null) {
                    File dest = new File(cacheRoot, rel);
                    if (dest.getParentFile() != null) dest.getParentFile().mkdirs();
                    String nextHash = sha256(data);
                    String prevHash = dest.exists() ? sha256(readCachedOrAsset(rel)) : "";
                    if (!nextHash.equals(prevHash)) {
                        try (FileOutputStream fos = new FileOutputStream(dest)) { fos.write(data); }
                        changed = true;
                    }
                }
            }

            byte[] manifestBytes = readCachedOrAsset("data/docs-sha256.txt");
            if (manifestBytes != null) {
                String manifest = new String(manifestBytes, StandardCharsets.UTF_8);
                for (String line : manifest.split("\\r?\\n")) {
                    String trimmed = line.trim();
                    if (trimmed.length() < 66) continue;
                    String expectedHash = trimmed.substring(0, 64).toLowerCase();
                    String name = trimmed.substring(64).trim();
                    if (name.isEmpty()) continue;
                    String rel = "assets/docs/" + name;
                    byte[] existing = readCachedOrAsset(rel);
                    if (existing != null && expectedHash.equals(sha256(existing))) continue;

                    String encoded = URLEncoder.encode(name, "UTF-8").replace("+", "%20").replace("%2F", "/");
                    byte[] docBytes = fetchWithFallback("assets/docs/" + encoded);
                    if (docBytes != null && expectedHash.equals(sha256(docBytes))) {
                        File dest = new File(cacheRoot, rel);
                        if (dest.getParentFile() != null) dest.getParentFile().mkdirs();
                        try (FileOutputStream fos = new FileOutputStream(dest)) { fos.write(docBytes); }
                        changed = true;
                    }
                }
            }

            if (changed) {
                runOnUiThread(() -> webView.reload());
            }
        } catch (Exception ignored) {}
    }

    private byte[] fetchWithFallback(String rel) {
        for (String origin : new String[]{REMOTE_ORIGIN, FALLBACK_ORIGIN}) {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(origin + "/" + rel);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(12000);
                conn.setReadTimeout(15000);
                conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) DossierJournalistes/1.0");
                if (conn.getResponseCode() == 200) {
                    try (InputStream in = new BufferedInputStream(conn.getInputStream())) {
                        return readAllBytes(in);
                    }
                }
            } catch (Exception ignored) {
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return null;
    }

    private static String sha256(byte[] data) {
        if (data == null) return "";
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(data);
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        executor.shutdownNow();
        try { if (serverSocket != null) serverSocket.close(); } catch (IOException ignored) {}
    }
}
